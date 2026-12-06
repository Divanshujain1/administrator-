// Creates repeatable sample accounts, venues, events, and matches in a development DB.
// Local: ALLOW_LOCAL_DEMO_SEED=1. Approved PACEE Neon dev DB: ALLOW_NEON_DEMO_SEED=1.
import "dotenv/config";
import pg from "pg";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const databaseUrl = new URL(process.env.DATABASE_URL);
const isLocal = ["localhost", "127.0.0.1", "::1"].includes(databaseUrl.hostname);
const isApprovedDevNeon = databaseUrl.hostname === "ep-lively-pine-bdvdyte2-pooler.c-8.us-east-2.aws.neon.tech" && databaseUrl.pathname === "/neondb";
if (isLocal && process.env.ALLOW_LOCAL_DEMO_SEED !== "1") {
  throw new Error("Set ALLOW_LOCAL_DEMO_SEED=1 to explicitly seed local demo data.");
}
if (!isLocal && (!isApprovedDevNeon || process.env.ALLOW_NEON_DEMO_SEED !== "1")) {
  throw new Error("Refusing to seed this database. Only localhost with ALLOW_LOCAL_DEMO_SEED=1 or the approved PACEE dev Neon database with ALLOW_NEON_DEMO_SEED=1 is allowed.");
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const marker = "PACEE_LOCAL_DEMO";
const users = [
  ["d0000000-0000-4000-8000-000000000001", "Alex Demo", "alex.demo@example.test", "Football"],
  ["d0000000-0000-4000-8000-000000000002", "Sam Demo", "sam.demo@example.test", "Badminton"],
  ["d0000000-0000-4000-8000-000000000003", "Riley Demo", "riley.demo@example.test", "Cricket"],
];
const venues = [
  { name: "PACEE Demo Turf — Baner", address: "Illustrative location, Baner", sport: "Football", lng: 73.7868, lat: 18.559 },
  { name: "PACEE Demo Court — Kothrud", address: "Illustrative location, Kothrud", sport: "Badminton", lng: 73.8077, lat: 18.5074 },
  { name: "PACEE Demo Ground — Viman Nagar", address: "Illustrative location, Viman Nagar", sport: "Cricket", lng: 73.9143, lat: 18.5679 },
];
const matches = [
  ["d1000000-0000-4000-8000-000000000001", users[0][0], "Football", "Demo football pickup — Baner", "08:00", "09:30", 16, 73.7868, 18.559],
  ["d1000000-0000-4000-8000-000000000002", users[1][0], "Badminton", "Demo badminton meetup — Kothrud", "18:00", "19:30", 12, 73.8077, 18.5074],
  ["d1000000-0000-4000-8000-000000000003", users[2][0], "Cricket", "Demo cricket net session — Viman Nagar", "07:00", "09:00", 22, 73.9143, 18.5679],
];
const events = [
  ["d2000000-0000-4000-8000-000000000001", users[0][0], "PACEE Demo Football Social — Baner", "turf-open-day", "Football", venues[0], 7, "08:00", "09:30", 16],
  ["d2000000-0000-4000-8000-000000000002", users[1][0], "PACEE Demo Badminton Mixer — Kothrud", "turf-open-day", "Badminton", venues[1], 14, "18:00", "19:30", 12],
  ["d2000000-0000-4000-8000-000000000003", users[2][0], "PACEE Demo Cricket Meetup — Viman Nagar", "turf-open-day", "Cricket", venues[2], 21, "07:00", "09:00", 22],
];

await client.connect();
try {
  await client.query("BEGIN");
  const sportResult = await client.query("SELECT id, name FROM sports");
  const sportIds = new Map(sportResult.rows.map((s) => [s.name.toLowerCase(), s.id]));
  for (const user of users) {
    await client.query(
      `INSERT INTO users (id, firebase_uid, email, display_name, provider)
       VALUES ($1, $2, $3, $4, 'demo') ON CONFLICT (id) DO NOTHING`,
      [user[0], `${marker}:${user[0]}`, user[2], user[1]],
    );
    await client.query("INSERT INTO profiles (user_id, first_name, city, bio) VALUES ($1, $2, 'Pune', $3) ON CONFLICT (user_id) DO NOTHING", [user[0], user[1].split(" ")[0], `${marker}: sample profile; not a real person.`]);
    const sportId = sportIds.get(user[3].toLowerCase());
    if (!sportId) throw new Error(`Required sport missing: ${user[3]}. Run migrations first.`);
    await client.query("INSERT INTO user_sports (user_id, sport_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [user[0], sportId]);
  }
  for (const venue of venues) {
    const existing = await client.query("SELECT id, description FROM venues WHERE name = $1 ORDER BY id", [venue.name]);
    if (existing.rows.some((row) => !row.description?.includes(marker))) {
      throw new Error(`Refusing to alter a non-demo venue named ${venue.name}`);
    }
    const venueId = existing.rows[0]?.id ?? (await client.query(
      `INSERT INTO venues (name, address, city, location, open_time, close_time, description, venue_type)
       VALUES ($1, $2, 'Pune', point($3, $4), '06:00', '22:00', $5, 'outdoor') RETURNING id`,
      [venue.name, venue.address, venue.lng, venue.lat, `${marker}: illustrative, not a real venue or bookable location.`],
    )).rows[0].id;
    // Earlier development runs may have created duplicate fixture rows. Soft-delete only
    // marked demo duplicates so dependencies stay intact and the public API shows one row.
    await client.query(
      "UPDATE venues SET deleted_at = now() WHERE name = $1 AND id <> $2 AND description LIKE $3 AND deleted_at IS NULL",
      [venue.name, venueId, `%${marker}%`],
    );
    const sportId = sportIds.get(venue.sport.toLowerCase());
    if (!venueId || !sportId) throw new Error(`Could not resolve demo venue or sport: ${venue.name}`);
    await client.query("INSERT INTO venue_sports (venue_id, sport_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [venueId, sportId]);
  }
  for (const [id, creatorId, sport, title, start, end, capacity, lng, lat] of matches) {
    const sportId = sportIds.get(sport.toLowerCase());
    const venue = venues.find((candidate) => candidate.sport.toLowerCase() === sport.toLowerCase());
    if (!venue) throw new Error(`Missing demo venue for sport: ${sport}`);
    const venueRows = await client.query(
      "SELECT id FROM venues WHERE name = $1 AND deleted_at IS NULL ORDER BY id LIMIT 1",
      [venue.name],
    );
    const venueId = venueRows.rows[0]?.id;
    if (!venueId) throw new Error(`Missing active demo venue: ${venue.name}`);
    await client.query(
      `INSERT INTO matches (id, creator_id, sport_id, venue_id, city, title, match_type, match_date, start_time, end_time,
        max_players, current_players, skill_level, visibility, location_text, latitude, longitude, status)
       VALUES ($1, $2, $3, $4, 'Pune', $5, 'casual', CURRENT_DATE + 7, $6, $7, $8, 1, 'intermediate', 'public', $9, $10, $11, 'open')
       ON CONFLICT (id) DO UPDATE SET venue_id = EXCLUDED.venue_id, city = EXCLUDED.city,
         match_date = EXCLUDED.match_date, updated_at = now()`,
      [id, creatorId, sportId, venueId, title, start, end, capacity, `${marker}: illustrative Pune location; no real event is scheduled.`, lat, lng],
    );
  }
  for (const [id, organizerId, title, type, sport, venue, days, start, end, capacity] of events) {
    const sportId = sportIds.get(sport.toLowerCase());
    await client.query(
      `INSERT INTO events (id, organizer_id, title, type, sport_id, city, venue, event_date, start_time, end_time,
        capacity, fee_inr, description, status, visibility, organizer_name, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5, 'Pune', $6,
         ((now() AT TIME ZONE 'Asia/Kolkata')::date + $7::integer), $8, $9,
         $10, 0, $11, 'open', 'public', 'PACEE Demo', $12, $13)
       ON CONFLICT (id) DO UPDATE SET organizer_id = EXCLUDED.organizer_id, event_date = EXCLUDED.event_date,
         description = EXCLUDED.description, updated_at = now()`,
      [id, organizerId, title, type, sportId, venue.name, days, start, end, capacity,
        `${marker}: fictional sample listing for exploring the app. No real event is scheduled; do not travel to this location.`, venue.lat, venue.lng],
    );
  }
  await client.query("COMMIT");
  console.log(`Seeded/verified ${users.length} demo users, ${venues.length} venues, ${events.length} public events, ${matches.length} matches.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
