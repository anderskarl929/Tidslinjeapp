export type DatePrecision = "exact" | "day" | "month" | "year" | "decade" | "century";

export interface Media {
  type: "image" | "video";
  url: string;
}

export interface TimelineEvent {
  id: string;
  title: string;
  startDate: string;
  endDate?: string;
  datePrecision: DatePrecision;
  category: string;
  description: string;
  media?: Media;
  tags: string[];
  importance: number;
  relatedEvents: string[];
}

export interface CreateEventInput {
  title: string;
  startDate: string;
  endDate?: string;
  datePrecision?: DatePrecision;
  category: string;
  description: string;
  media?: Media;
  tags?: string[];
  importance?: number;
  relatedEvents?: string[];
}

export interface UpdateEventInput extends Partial<CreateEventInput> {}

export interface PaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface AggregateEntry {
  period: string;
  count: number;
  categories: Record<string, number>;
}
