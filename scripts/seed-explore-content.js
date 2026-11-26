// Repeatable, explicitly opt-in sample content for a fresh test launch.
// Usage: ALLOW_DEMO_SEED=1 node scripts/seed-explore-content.js
import "dotenv/config";
import pg from "pg";

if (process.env.ALLOW_DEMO_SEED !== "1") {
  throw new Error("Set ALLOW_DEMO_SEED=1 to seed the test database explicitly.");
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
if (new URL(process.env.DATABASE_URL).hostname !== "ep-lively-pine-bdvdyte2-pooler.c-8.us-east-2.aws.neon.tech") {
  throw new Error("This seed is restricted to the PACEE fresh-test Neon database.");
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const marker = "[PACEE DEMO — sample content for testing; not a real venue or scheduled event]";
const venues = [
  { name: "PACEE Demo Football Turf — Baner", address: "Illustrative location, Baner, Pune", city: "Pune", lng: 73.7868, lat: 18.559, type: "outdoor", sports: ["Football"], amenities: ["parking", "washroom", "lighting"] },
  { name: "PACEE Demo Badminton Court — Kothrud", address: "Illustrative location, Kothrud, Pune", city: "Pune", lng: 73.8077, lat: 18.5074, type: "indoor", sports: ["Badminton"], amenities: ["washroom", "drinking_water", "seating"] },
  { name: "PACEE Demo Multi-Sport Arena — Viman Nagar", address: "Illustrative location, Viman Nagar, Pune", city: "Pune", lng: 73.9143, lat: 18.5679, type: "both", sports: ["Cricket", "Football"], amenities: ["parking", "washroom", "drinking_water", "lighting"] },
];
const events = [
  { id: "de000000-0000-4000-8000-000000000001", title: "PACEE Demo Football Social — Baner", type: "turf-open-day", sport: "Football", venue: venues[0], days: 7, start: "08:00", end: "09:30", capacity: 16 },
  { id: "de000000-0000-4000-8000-000000000002", title: "PACEE Demo Badminton Mixer — Kothrud", type: "turf-open-day", sport: "Badminton", venue: venues[1], days: 14, start: "18:00", end: "19:30", capacity: 12 },
  { id: "de000000-0000-4000-8000-000000000003", title: "PACEE Demo Cricket Meetup — Viman Nagar", type: "turf-open-day", sport: "Cricket", venue: venues[2], days: 21, start: "07:00", end: "09:00", capacity: 22 },
];

await client.connect();
try {
  await client.query("BEGIN");
  const { rows: guard } = await client.query(`
    SELECT (SELECT count(*)::int FROM bookings) AS bookings,
           (SELECT count(*)::int FROM event_registrations) AS registrations
  `);
  if (guard[0].bookings || guard[0].registrations) {
    throw new Error("Seed only a test database with no bookings or event registrations.");
  }
  const sportRows = await client.query("SELECT id, name FROM sports");
  const sportIds = new Map(sportRows.rows.map((row) => [row.name.toLowerCase(), row.id]));
  for (const venue of venues) {
    const existing = await client.query("SELECT id, description FROM venues WHERE name = $1", [venue.name]);
    if (existing.rows.some((row) => !row.description?.includes(marker))) {
      throw new Error(`Refusing to alter a non-demo venue named ${venue.name}`);
    }
    const id = existing.rows[0]?.id ?? (await client.query(
      `INSERT INTO venues (name, address, city, location, open_time, close_time, description, venue_type)
       VALUES ($1, $2, $3, point($4, $5), '06:00', '22:00', $6, $7) RETURNING id`,
      [venue.name, venue.address, venue.city, venue.lng, venue.lat, `${marker} Venue details and map point are illustrative. Booking is unavailable.`, venue.type],
    )).rows[0].id;
    for (const sport of venue.sports) {
      const sportId = sportIds.get(sport.toLowerCase());
      if (!sportId) throw new Error(`Missing sport: ${sport}`);
      await client.query("INSERT INTO venue_sports (venue_id, sport_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [id, sportId]);
    }
    for (const key of venue.amenities) {
      await client.query(
        `INSERT INTO venue_amenities (venue_id, amenity_id)
         SELECT $1, id FROM amenities WHERE key = $2 ON CONFLICT DO NOTHING`, [id, key],
      );
    }
  }
  for (const event of events) {
    const sportId = sportIds.get(event.sport.toLowerCase());
    if (!sportId) throw new Error(`Missing sport: ${event.sport}`);
    const existing = await client.query("SELECT description FROM events WHERE id = $1", [event.id]);
    if (existing.rows.length && !existing.rows[0].description.includes(marker)) {
      throw new Error(`Refusing to alter a non-demo event: ${event.id}`);
    }
    await client.query(
      `INSERT INTO events (id, title, type, sport_id, city, venue, event_date, start_time,
        end_time, capacity, fee_inr, description, status, visibility, organizer_name, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5, $6,
         ((now() AT TIME ZONE 'Asia/Kolkata')::date + $7::integer), $8, $9,
         $10, 0, $11, 'open', 'public', 'PACEE Demo', $12, $13)
       ON CONFLICT (id) DO UPDATE SET event_date = EXCLUDED.event_date, updated_at = now()
       RETURNING id`,
      [event.id, event.title, event.type, sportId, event.venue.city, event.venue.name,
        event.days, event.start, event.end, event.capacity,
        `${marker} This free sample is for exploring the app. No real event is scheduled; do not travel to this location.`,
        event.venue.lat, event.venue.lng],
    );
  }
  await client.query("COMMIT");
  console.log(`Seeded or verified ${venues.length} demo venues and ${events.length} demo events.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
