/**
 * Seed script: populates the timeline database with 15+ historical events (1900–2020).
 * Usage: npx tsx src/seed.ts
 *
 * Talks to the running backend at http://localhost:3000
 */

const API = "http://localhost:3000/api/events";

interface SeedEvent {
  title: string;
  startDate: string;
  endDate?: string;
  datePrecision: string;
  category: string;
  description: string;
  media?: { type: "image"; url: string };
  tags: string[];
  importance: number;
}

const events: SeedEvent[] = [
  {
    title: "Rysk-japanska kriget",
    startDate: "1904-02-08",
    endDate: "1905-09-05",
    datePrecision: "day",
    category: "Krig",
    description: "Krig mellan Ryska imperiet och Japan om inflytande i Manchuriet och Korea.",
    tags: ["Ryssland", "Japan", "1900-talet"],
    importance: 3,
  },
  {
    title: "Einsteins relativitetsteori publiceras",
    startDate: "1905-06-30",
    datePrecision: "month",
    category: "Vetenskap",
    description: "Albert Einstein publicerar sin speciella relativitetsteori i Annalen der Physik.",
    tags: ["fysik", "Einstein"],
    importance: 5,
    media: {
      type: "image",
      url: "https://upload.wikimedia.org/wikipedia/commons/d/d3/Albert_Einstein_Head.jpg",
    },
  },
  {
    title: "Första världskriget börjar",
    startDate: "1914-07-28",
    endDate: "1918-11-11",
    datePrecision: "day",
    category: "Krig",
    description: "Global militär konflikt med centrum i Europa som drog in stormakterna.",
    tags: ["stormakter", "Europa", "1910-talet"],
    importance: 5,
  },
  {
    title: "Ryska revolutionen",
    startDate: "1917-11-07",
    datePrecision: "day",
    category: "Politik",
    description: "Bolsjevikerna griper makten i Petrograd och inleder Sovjetunionens era.",
    tags: ["Ryssland", "kommunism"],
    importance: 5,
  },
  {
    title: "Kvinnlig rösträtt i Sverige",
    startDate: "1921-01-01",
    datePrecision: "year",
    category: "Politik",
    description: "Svenska kvinnor får för första gången rösta i riksdagsvalet.",
    tags: ["Sverige", "demokrati", "feminism"],
    importance: 4,
  },
  {
    title: "Penicillinets upptäckt",
    startDate: "1928-09-28",
    datePrecision: "month",
    category: "Hälsa",
    description: "Alexander Fleming upptäcker penicillin, vilket revolutionerar medicinsk behandling.",
    tags: ["medicin", "antibiotika"],
    importance: 5,
  },
  {
    title: "Andra världskriget börjar",
    startDate: "1939-09-01",
    endDate: "1945-09-02",
    datePrecision: "day",
    category: "Krig",
    description: "Den dödligaste konflikten i mänsklighetens historia, med över 70 miljoner döda.",
    tags: ["Europa", "Asien", "1940-talet"],
    importance: 5,
    media: {
      type: "image",
      url: "https://upload.wikimedia.org/wikipedia/commons/1/10/Allied_leaders_at_the_1943_Tehran_conference.jpg",
    },
  },
  {
    title: "FN grundas",
    startDate: "1945-10-24",
    datePrecision: "day",
    category: "Politik",
    description: "Förenta Nationerna bildas i San Francisco för att främja internationellt samarbete och fred.",
    tags: ["internationellt", "fred"],
    importance: 4,
  },
  {
    title: "DNA-strukturen upptäcks",
    startDate: "1953-04-25",
    datePrecision: "month",
    category: "Vetenskap",
    description: "Watson och Crick publicerar dubbelhelixmodellen för DNA i Nature.",
    tags: ["biologi", "genetik"],
    importance: 5,
  },
  {
    title: "Sputnik 1 skjuts upp",
    startDate: "1957-10-04",
    datePrecision: "day",
    category: "Teknik",
    description: "Sovjetunionen skjuter upp världens första artificiella satellit och inleder rymdåldern.",
    tags: ["rymd", "Sovjetunionen", "kalla kriget"],
    importance: 4,
  },
  {
    title: "Månlandningen – Apollo 11",
    startDate: "1969-07-20",
    datePrecision: "day",
    category: "Teknik",
    description: "Neil Armstrong och Buzz Aldrin blir de första människorna på månen.",
    tags: ["rymd", "USA", "NASA"],
    importance: 5,
  },
  {
    title: "Woodstock-festivalen",
    startDate: "1969-08-15",
    endDate: "1969-08-18",
    datePrecision: "day",
    category: "Kultur",
    description: "Legendarisk musikfestival i Bethel, New York med över 400 000 besökare.",
    tags: ["musik", "hippie", "USA"],
    importance: 3,
  },
  {
    title: "Tjernobylkatastrofen",
    startDate: "1986-04-26",
    datePrecision: "day",
    category: "Teknik",
    description: "Världens värsta kärnkraftsolycka inträffar vid Tjernobyl i Ukraina.",
    tags: ["kärnkraft", "Sovjetunionen", "katastrof"],
    importance: 4,
  },
  {
    title: "Berlinmurens fall",
    startDate: "1989-11-09",
    datePrecision: "day",
    category: "Politik",
    description: "Berlinmuren faller och symboliserar slutet på kalla kriget.",
    tags: ["Tyskland", "kalla kriget", "frihet"],
    importance: 5,
  },
  {
    title: "World Wide Web offentliggörs",
    startDate: "1991-08-06",
    datePrecision: "day",
    category: "Teknik",
    description: "Tim Berners-Lee publicerar den första webbsidan och gör internet tillgängligt för världen.",
    tags: ["internet", "www", "CERN"],
    importance: 5,
  },
  {
    title: "Apartheid avskaffas i Sydafrika",
    startDate: "1994-04-27",
    datePrecision: "day",
    category: "Politik",
    description: "Sydafrikas första demokratiska val hålls, Nelson Mandela väljs till president.",
    tags: ["Sydafrika", "demokrati", "Mandela"],
    importance: 4,
  },
  {
    title: "COVID-19-pandemin deklareras",
    startDate: "2020-03-11",
    datePrecision: "day",
    category: "Hälsa",
    description: "WHO deklarerar COVID-19 som en pandemi, vilket förändrar hela världen.",
    tags: ["pandemi", "WHO", "global"],
    importance: 5,
  },
];

async function clearExistingData(): Promise<void> {
  console.log("Rensar befintlig data...");
  const res = await fetch(`${API}?limit=200`);
  const body = (await res.json()) as { data: Array<{ id: string }> };
  for (const event of body.data) {
    await fetch(`${API}/${event.id}`, { method: "DELETE" });
  }
  console.log(`Raderade ${body.data.length} befintliga händelser.`);
}

async function seedEvents(): Promise<void> {
  console.log("Skapar seed-data...");
  let created = 0;
  for (const event of events) {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    });
    if (res.ok) {
      created++;
      const data = (await res.json()) as { title: string; startDate: string };
      console.log(`  ✓ ${data.title} (${data.startDate})`);
    } else {
      const err = await res.text();
      console.error(`  ✗ ${event.title}: ${err}`);
    }
  }
  console.log(`\nKlart! ${created}/${events.length} händelser skapade.`);
}

async function verify(): Promise<void> {
  const res = await fetch(`${API}?limit=20`);
  const body = (await res.json()) as { data: Array<{ category: string; media?: unknown }> };
  console.log(`\nVerifiering: ${body.data.length} händelser i databasen.`);
  console.log("Kategorier:", [...new Set(body.data.map((e) => e.category))].join(", "));
  const withMedia = body.data.filter((e) => e.media).length;
  console.log(`Händelser med media: ${withMedia}`);
}

async function main() {
  try {
    await clearExistingData();
    await seedEvents();
    await verify();
  } catch (err) {
    console.error("Fel:", err);
    process.exit(1);
  }
}

main();
