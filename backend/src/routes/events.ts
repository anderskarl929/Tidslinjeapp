import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDb } from "../db";
import {
  TimelineEvent,
  CreateEventInput,
  UpdateEventInput,
  PaginatedResponse,
  AggregateEntry,
  DatePrecision,
} from "../types";

const router = Router();

const VALID_DATE_PRECISIONS: DatePrecision[] = [
  "exact", "day", "month", "year", "decade", "century",
];

// ISO 8601 date validation (loose — accepts partial dates for varying precision)
function isValidDateString(s: string): boolean {
  return /^\d{4}(-\d{2}(-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?)?)?$/.test(s);
}

function isValidUrl(s: string): boolean {
  try {
    const url = new URL(s);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// Batch-load tags for a list of event IDs (fixes N+1)
function batchLoadTags(eventIds: string[]): Map<string, string[]> {
  if (eventIds.length === 0) return new Map();
  const db = getDb();
  const placeholders = eventIds.map(() => "?").join(",");
  const rows = db
    .prepare(`SELECT event_id, tag FROM event_tags WHERE event_id IN (${placeholders})`)
    .all(...eventIds) as { event_id: string; tag: string }[];

  const map = new Map<string, string[]>();
  for (const row of rows) {
    const arr = map.get(row.event_id) || [];
    arr.push(row.tag);
    map.set(row.event_id, arr);
  }
  return map;
}

// Batch-load relations (bidirectional) for a list of event IDs (fixes N+1)
function batchLoadRelations(eventIds: string[]): Map<string, string[]> {
  if (eventIds.length === 0) return new Map();
  const db = getDb();
  const placeholders = eventIds.map(() => "?").join(",");
  const rows = db
    .prepare(
      `SELECT event_id, related_event_id FROM event_relations WHERE event_id IN (${placeholders})
       UNION
       SELECT related_event_id AS event_id, event_id AS related_event_id FROM event_relations WHERE related_event_id IN (${placeholders})`
    )
    .all(...eventIds, ...eventIds) as { event_id: string; related_event_id: string }[];

  const map = new Map<string, string[]>();
  for (const row of rows) {
    const arr = map.get(row.event_id) || [];
    arr.push(row.related_event_id);
    map.set(row.event_id, arr);
  }
  return map;
}

// Convert DB rows to TimelineEvent array with batch-loaded tags/relations
function rowsToEvents(rows: any[]): TimelineEvent[] {
  const ids = rows.map((r) => r.id);
  const tagsMap = batchLoadTags(ids);
  const relationsMap = batchLoadRelations(ids);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    startDate: row.start_date,
    endDate: row.end_date || undefined,
    datePrecision: row.date_precision || "exact",
    category: row.category,
    description: row.description,
    media:
      row.media_type && row.media_url
        ? { type: row.media_type, url: row.media_url }
        : undefined,
    tags: tagsMap.get(row.id) || [],
    importance: row.importance,
    relatedEvents: relationsMap.get(row.id) || [],
  }));
}

// Single event helper (for POST/PUT responses)
function rowToEvent(row: any): TimelineEvent {
  return rowsToEvents([row])[0];
}

// GET /api/events — list with filtering and cursor pagination
router.get("/", (req: Request, res: Response) => {
  const db = getDb();
  const { start, end, category, tag, importance, limit: limitStr, cursor } = req.query;

  const conditions: string[] = [];
  const params: any[] = [];

  if (start) {
    conditions.push("e.start_date >= ?");
    params.push(start);
  }
  if (end) {
    conditions.push("e.start_date <= ?");
    params.push(end);
  }
  if (category) {
    conditions.push("e.category = ?");
    params.push(category);
  }
  if (importance) {
    conditions.push("e.importance >= ?");
    params.push(Number(importance));
  }
  if (tag) {
    conditions.push(
      "EXISTS (SELECT 1 FROM event_tags et WHERE et.event_id = e.id AND et.tag = ?)"
    );
    params.push(tag);
  }
  if (cursor) {
    const [cursorDate, cursorId] = (cursor as string).split("|");
    conditions.push("(e.start_date > ? OR (e.start_date = ? AND e.id > ?))");
    params.push(cursorDate, cursorDate, cursorId);
  }

  const limit = Math.min(Math.max(parseInt(limitStr as string) || 50, 1), 200);
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `SELECT e.* FROM events e ${where} ORDER BY e.start_date ASC, e.id ASC LIMIT ?`
    )
    .all(...params, limit + 1);

  const hasMore = rows.length > limit;
  const trimmedRows = rows.slice(0, limit);
  const data = rowsToEvents(trimmedRows);

  let nextCursor: string | null = null;
  if (hasMore && data.length > 0) {
    const last = data[data.length - 1];
    nextCursor = `${last.startDate}|${last.id}`;
  }

  const response: PaginatedResponse<TimelineEvent> = { data, nextCursor, hasMore };
  res.json(response);
});

// GET /api/events/aggregate — aggregated view for zoom-out
router.get("/aggregate", (req: Request, res: Response) => {
  const db = getDb();
  const { start, end, groupBy } = req.query;
  const group = groupBy === "year" ? "year" : "month";

  const conditions: string[] = [];
  const params: any[] = [];

  if (start) {
    conditions.push("start_date >= ?");
    params.push(start);
  }
  if (end) {
    conditions.push("start_date <= ?");
    params.push(end);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const dateExpr =
    group === "year"
      ? "strftime('%Y', start_date)"
      : "strftime('%Y-%m', start_date)";

  const rows = db
    .prepare(
      `SELECT ${dateExpr} as period, category, COUNT(*) as cnt
       FROM events ${where}
       GROUP BY period, category
       ORDER BY period ASC
       LIMIT 1200`
    )
    .all(...params) as { period: string; category: string; cnt: number }[];

  const map = new Map<string, AggregateEntry>();
  for (const row of rows) {
    let entry = map.get(row.period);
    if (!entry) {
      entry = { period: row.period, count: 0, categories: {} };
      map.set(row.period, entry);
    }
    entry.count += row.cnt;
    entry.categories[row.category || "uncategorized"] = row.cnt;
  }

  res.json(Array.from(map.values()));
});

// GET /api/events/:id — single event
router.get("/:id", (req: Request, res: Response) => {
  const db = getDb();
  const row = db.prepare("SELECT * FROM events WHERE id = ?").get(req.params.id);
  if (!row) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.json(rowToEvent(row));
});

// POST /api/events — create event
router.post("/", (req: Request, res: Response) => {
  const db = getDb();
  const input: CreateEventInput = req.body;

  // Validate required fields
  if (!input.title || !input.startDate) {
    res.status(400).json({ error: "title and startDate are required" });
    return;
  }

  // Validate date formats
  if (!isValidDateString(input.startDate)) {
    res.status(400).json({ error: "startDate must be a valid ISO 8601 date string" });
    return;
  }
  if (input.endDate && !isValidDateString(input.endDate)) {
    res.status(400).json({ error: "endDate must be a valid ISO 8601 date string" });
    return;
  }

  // Validate datePrecision
  if (input.datePrecision && !VALID_DATE_PRECISIONS.includes(input.datePrecision)) {
    res.status(400).json({ error: `datePrecision must be one of: ${VALID_DATE_PRECISIONS.join(", ")}` });
    return;
  }

  // Validate media URL
  if (input.media?.url && !isValidUrl(input.media.url)) {
    res.status(400).json({ error: "media.url must be a valid http/https URL" });
    return;
  }

  const id = uuidv4();
  const importance = Math.min(Math.max(input.importance ?? 3, 1), 5);
  const datePrecision = input.datePrecision || "exact";

  const insertEvent = db.prepare(`
    INSERT INTO events (id, title, start_date, end_date, date_precision, category, description, media_type, media_url, importance)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertTag = db.prepare(
    "INSERT INTO event_tags (event_id, tag) VALUES (?, ?)"
  );
  const insertRelation = db.prepare(
    "INSERT OR IGNORE INTO event_relations (event_id, related_event_id) VALUES (?, ?)"
  );

  const transaction = db.transaction(() => {
    insertEvent.run(
      id,
      input.title,
      input.startDate,
      input.endDate || null,
      datePrecision,
      input.category || "",
      input.description || "",
      input.media?.type || null,
      input.media?.url || null,
      importance
    );

    if (input.tags) {
      for (const tag of input.tags) {
        insertTag.run(id, tag);
      }
    }

    if (input.relatedEvents) {
      for (const relId of input.relatedEvents) {
        // Verify related event exists
        const exists = db.prepare("SELECT 1 FROM events WHERE id = ?").get(relId);
        if (!exists) {
          throw new Error(`Related event '${relId}' does not exist`);
        }
        insertRelation.run(id, relId);
        // Bidirectional: also create reverse relation
        insertRelation.run(relId, id);
      }
    }
  });

  try {
    transaction();
  } catch (err: any) {
    if (err.message?.startsWith("Related event")) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw err;
  }

  const row = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
  res.status(201).json(rowToEvent(row));
});

// PUT /api/events/:id — update event
router.put("/:id", (req: Request, res: Response) => {
  const db = getDb();
  const { id } = req.params;
  const input: UpdateEventInput = req.body;

  const existing = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
  if (!existing) {
    res.status(404).json({ error: "Event not found" });
    return;
  }

  // Validate date formats
  if (input.startDate !== undefined && !isValidDateString(input.startDate)) {
    res.status(400).json({ error: "startDate must be a valid ISO 8601 date string" });
    return;
  }
  if (input.endDate !== undefined && input.endDate && !isValidDateString(input.endDate)) {
    res.status(400).json({ error: "endDate must be a valid ISO 8601 date string" });
    return;
  }
  if (input.datePrecision && !VALID_DATE_PRECISIONS.includes(input.datePrecision)) {
    res.status(400).json({ error: `datePrecision must be one of: ${VALID_DATE_PRECISIONS.join(", ")}` });
    return;
  }
  if (input.media?.url && !isValidUrl(input.media.url)) {
    res.status(400).json({ error: "media.url must be a valid http/https URL" });
    return;
  }

  const transaction = db.transaction(() => {
    const fields: string[] = [];
    const values: any[] = [];

    if (input.title !== undefined) {
      fields.push("title = ?");
      values.push(input.title);
    }
    if (input.startDate !== undefined) {
      fields.push("start_date = ?");
      values.push(input.startDate);
    }
    if (input.endDate !== undefined) {
      fields.push("end_date = ?");
      values.push(input.endDate || null);
    }
    if (input.datePrecision !== undefined) {
      fields.push("date_precision = ?");
      values.push(input.datePrecision);
    }
    if (input.category !== undefined) {
      fields.push("category = ?");
      values.push(input.category);
    }
    if (input.description !== undefined) {
      fields.push("description = ?");
      values.push(input.description);
    }
    if (input.media !== undefined) {
      fields.push("media_type = ?, media_url = ?");
      values.push(input.media?.type || null, input.media?.url || null);
    }
    if (input.importance !== undefined) {
      fields.push("importance = ?");
      values.push(Math.min(Math.max(input.importance, 1), 5));
    }

    if (fields.length > 0) {
      fields.push("updated_at = datetime('now')");
      values.push(id);
      db.prepare(`UPDATE events SET ${fields.join(", ")} WHERE id = ?`).run(
        ...values
      );
    }

    if (input.tags !== undefined) {
      db.prepare("DELETE FROM event_tags WHERE event_id = ?").run(id);
      const insertTag = db.prepare(
        "INSERT INTO event_tags (event_id, tag) VALUES (?, ?)"
      );
      for (const tag of input.tags) {
        insertTag.run(id, tag);
      }
    }

    if (input.relatedEvents !== undefined) {
      // Remove old relations in both directions
      db.prepare("DELETE FROM event_relations WHERE event_id = ?").run(id);
      db.prepare("DELETE FROM event_relations WHERE related_event_id = ?").run(id);

      const insertRelation = db.prepare(
        "INSERT OR IGNORE INTO event_relations (event_id, related_event_id) VALUES (?, ?)"
      );
      for (const relId of input.relatedEvents) {
        const exists = db.prepare("SELECT 1 FROM events WHERE id = ?").get(relId);
        if (!exists) {
          throw new Error(`Related event '${relId}' does not exist`);
        }
        insertRelation.run(id, relId);
        insertRelation.run(relId, id);
      }
    }
  });

  try {
    transaction();
  } catch (err: any) {
    if (err.message?.startsWith("Related event")) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw err;
  }

  const row = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
  res.json(rowToEvent(row));
});

// DELETE /api/events/:id — delete event
router.delete("/:id", (req: Request, res: Response) => {
  const db = getDb();
  const result = db.prepare("DELETE FROM events WHERE id = ?").run(req.params.id);
  if (result.changes === 0) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.status(204).send();
});

export default router;
