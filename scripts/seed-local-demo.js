// Creates repeatable sample accounts, venues, events, and matches in a development DB.
// Local: ALLOW_LOCAL_DEMO_SEED=1. Approved PACEE Neon dev DB: ALLOW_NEON_DEMO_SEED=1.
import "dotenv/config";
import pg from "pg";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const databaseUrl = new URL(process.env.DATABASE_URL);
const isLocal = ["localhost", "127.0.0.1", "::1"].includes(databaseUrl.hostname);
const isApprovedDevNeon =
  databaseUrl.hostname === "ep-lively-pine-bdvdyte2-pooler.c-8.us-east-2.aws.neon.tech" &&
  databaseUrl.pathname === "/neondb";
if (isLocal && process.env.ALLOW_LOCAL_DEMO_SEED !== "1") {
  throw new Error("Set ALLOW_LOCAL_DEMO_SEED=1 to explicitly seed local demo data.");
}
if (!isLocal && (!isApprovedDevNeon || process.env.ALLOW_NEON_DEMO_SEED !== "1")) {
  throw new Error(
    "Refusing to seed this database. Only localhost with ALLOW_LOCAL_DEMO_SEED=1 or the approved PACEE dev Neon database with ALLOW_NEON_DEMO_SEED=1 is allowed.",
  );
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const marker = "PACEE_LOCAL_DEMO";
const users = [
  {
    id: "d0000000-0000-4000-8000-000000000001",
    name: "Alex Demo",
    email: "alex.demo@example.test",
    sports: ["Football", "Cricket"],
    age: 27,
    skill: "intermediate",
    lat: 18.559,
    lng: 73.7868,
    matches: 14,
    bio: "PACEE demo player. Usually up for evening football or weekend cricket around Baner.",
  },
  {
    id: "d0000000-0000-4000-8000-000000000002",
    name: "Sam Demo",
    email: "sam.demo@example.test",
    sports: ["Badminton"],
    age: 24,
    skill: "intermediate",
    lat: 18.5074,
    lng: 73.8077,
    matches: 9,
    bio: "PACEE demo player. Looking for friendly badminton games around Kothrud.",
  },
  {
    id: "d0000000-0000-4000-8000-000000000003",
    name: "Riley Demo",
    email: "riley.demo@example.test",
    sports: ["Cricket", "Football"],
    age: 30,
    skill: "advanced",
    lat: 18.5679,
    lng: 73.9143,
    matches: 22,
    bio: "PACEE demo player. Enjoys box cricket and small-sided football in east Pune.",
  },
  {
    id: "d0000000-0000-4000-8000-000000000004",
    name: "Jordan Demo",
    email: "jordan.demo@example.test",
    sports: ["Football"],
    age: 26,
    skill: "beginner",
    lat: 18.5604,
    lng: 73.8077,
    matches: 5,
    bio: "PACEE demo player. New to football and happy to join relaxed games in Aundh.",
  },
  {
    id: "d0000000-0000-4000-8000-000000000005",
    name: "Taylor Demo",
    email: "taylor.demo@example.test",
    sports: ["Badminton", "Pickleball"],
    age: 29,
    skill: "advanced",
    lat: 18.559,
    lng: 73.7868,
    matches: 31,
    bio: "PACEE demo player. Plays badminton and pickleball; prefers early weekend sessions.",
  },
  {
    id: "d0000000-0000-4000-8000-000000000006",
    name: "Morgan Demo",
    email: "morgan.demo@example.test",
    sports: ["Basketball"],
    age: 23,
    skill: "intermediate",
    lat: 18.5761,
    lng: 73.7797,
    matches: 12,
    bio: "PACEE demo player. Looking for casual basketball runs around Balewadi.",
  },
  {
    id: "d0000000-0000-4000-8000-000000000007",
    name: "Casey Demo",
    email: "casey.demo@example.test",
    sports: ["Football", "Badminton"],
    age: 28,
    skill: "intermediate",
    lat: 18.5089,
    lng: 73.926,
    matches: 18,
    bio: "PACEE demo player. Plays football and badminton after work in east Pune.",
  },
  {
    id: "d0000000-0000-4000-8000-000000000008",
    name: "Jamie Demo",
    email: "jamie.demo@example.test",
    sports: ["Cricket"],
    age: 25,
    skill: "beginner",
    lat: 18.5074,
    lng: 73.8077,
    matches: 4,
    bio: "PACEE demo player. Learning cricket and keen to join friendly net sessions.",
  },
];
const venues = [
  {
    name: "PACEE Demo Turf - Baner",
    address: "Demo location, Baner, Pune",
    sports: ["Football", "Cricket"],
    lng: 73.7868,
    lat: 18.559,
    type: "outdoor",
    prices: [700, 1100],
  },
  {
    name: "PACEE Demo Court - Kothrud",
    address: "Demo location, Kothrud, Pune",
    sports: ["Badminton"],
    lng: 73.8077,
    lat: 18.5074,
    type: "indoor",
    prices: [300, 450],
  },
  {
    name: "PACEE Demo Ground - Viman Nagar",
    address: "Demo location, Viman Nagar, Pune",
    sports: ["Cricket", "Football"],
    lng: 73.9143,
    lat: 18.5679,
    type: "outdoor",
    prices: [800, 1200],
  },
  {
    name: "PACEE Demo Arena - Aundh",
    address: "Demo location, Aundh, Pune",
    sports: ["Football"],
    lng: 73.8077,
    lat: 18.5604,
    type: "outdoor",
    prices: [650, 1000],
  },
  {
    name: "PACEE Demo Sports Hub - Balewadi",
    address: "Demo location, Balewadi, Pune",
    sports: ["Football", "Cricket", "Basketball"],
    lng: 73.7797,
    lat: 18.5761,
    type: "both",
    prices: [900, 1400],
  },
  {
    name: "PACEE Demo Turf - Hadapsar",
    address: "Demo location, Hadapsar, Pune",
    sports: ["Football", "Cricket"],
    lng: 73.926,
    lat: 18.5089,
    type: "outdoor",
    prices: [600, 950],
  },
];
const matches = [
  [
    "d1000000-0000-4000-8000-000000000001",
    users[0].id,
    "Football",
    "Demo football pickup - Baner",
    "08:00",
    "09:30",
    16,
    73.7868,
    18.559,
  ],
  [
    "d1000000-0000-4000-8000-000000000002",
    users[1].id,
    "Badminton",
    "Demo badminton meetup - Kothrud",
    "18:00",
    "19:30",
    12,
    73.8077,
    18.5074,
  ],
  [
    "d1000000-0000-4000-8000-000000000003",
    users[2].id,
    "Cricket",
    "Demo cricket net session - Viman Nagar",
    "07:00",
    "09:00",
    22,
    73.9143,
    18.5679,
  ],
];
const events = [
  [
    "d2000000-0000-4000-8000-000000000001",
    users[0].id,
    "PACEE Demo Football Social - Baner",
    "turf-open-day",
    "Football",
    venues[0],
    7,
    "08:00",
    "09:30",
    16,
  ],
  [
    "d2000000-0000-4000-8000-000000000002",
    users[1].id,
    "PACEE Demo Badminton Mixer - Kothrud",
    "turf-open-day",
    "Badminton",
    venues[1],
    14,
    "18:00",
    "19:30",
    12,
  ],
  [
    "d2000000-0000-4000-8000-000000000003",
    users[2].id,
    "PACEE Demo Cricket Meetup - Viman Nagar",
    "turf-open-day",
    "Cricket",
    venues[2],
    21,
    "07:00",
    "09:00",
    22,
  ],
];

await client.connect();
try {
  await client.query("BEGIN");
  const sportResult = await client.query("SELECT id, name FROM sports");
  const sportIds = new Map(sportResult.rows.map((s) => [s.name.toLowerCase(), s.id]));
  for (const user of users) {
    await client.query(
      `INSERT INTO users (id, firebase_uid, email, display_name, provider)
       VALUES ($1, $2, $3, $4, 'demo')
       ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, display_name = EXCLUDED.display_name
       WHERE users.firebase_uid LIKE $5`,
      [user.id, `${marker}:${user.id}`, user.email, user.name, `${marker}:%`],
    );
    const existingUser = await client.query("SELECT firebase_uid FROM users WHERE id = $1", [
      user.id,
    ]);
    if (existingUser.rows[0]?.firebase_uid !== `${marker}:${user.id}`)
      throw new Error(`Refusing to alter non-demo user ${user.id}`);
    const [firstName, ...lastNameParts] = user.name.split(" ");
    await client.query(
      `INSERT INTO profiles (user_id, first_name, last_name, age, city, bio, skill_level, latitude, longitude, matches_played, reliability_score, respect_score)
       VALUES ($1, $2, $3, $4, 'Pune', $5, $6, $7, $8, $9, 95, 4.8)
       ON CONFLICT (user_id) DO UPDATE SET first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name,
         age = EXCLUDED.age, city = EXCLUDED.city, bio = EXCLUDED.bio, skill_level = EXCLUDED.skill_level,
         latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, matches_played = EXCLUDED.matches_played,
         reliability_score = EXCLUDED.reliability_score, respect_score = EXCLUDED.respect_score
       WHERE profiles.bio LIKE $10`,
      [
        user.id,
        firstName,
        lastNameParts.join(" "),
        user.age,
        `${marker}: ${user.bio}`,
        user.skill,
        user.lat,
        user.lng,
        user.matches,
        `${marker}:%`,
      ],
    );
    const profile = await client.query("SELECT bio FROM profiles WHERE user_id = $1", [user.id]);
    if (!profile.rows[0]?.bio?.startsWith(`${marker}:`))
      throw new Error(`Refusing to alter non-demo profile for ${user.name}`);
    await client.query("DELETE FROM user_sports WHERE user_id = $1", [user.id]);
    for (const sport of user.sports) {
      const sportId = sportIds.get(sport.toLowerCase());
      if (!sportId) throw new Error(`Required sport missing: ${sport}. Run migrations first.`);
      await client.query(
        "INSERT INTO user_sports (user_id, sport_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [user.id, sportId],
      );
    }
  }
  for (const venue of venues) {
    const existing = await client.query(
      "SELECT id, description FROM venues WHERE name = $1 ORDER BY id",
      [venue.name],
    );
    if (existing.rows.some((row) => !row.description?.includes(marker))) {
      throw new Error(`Refusing to alter a non-demo venue named ${venue.name}`);
    }
    const venueId =
      existing.rows[0]?.id ??
      (
        await client.query(
          `INSERT INTO venues (name, address, city, location, open_time, close_time, description, venue_type)
       VALUES ($1, $2, 'Pune', point($3, $4), '06:00', '22:00', $5, $6) RETURNING id`,
          [
            venue.name,
            venue.address,
            venue.lng,
            venue.lat,
            `${marker}: fictional test inventory; location, hours, facilities, and prices are illustrative.`,
            venue.type,
          ],
        )
      ).rows[0].id;
    // Earlier development runs may have created duplicate fixture rows. Soft-delete only
    // marked demo duplicates so dependencies stay intact and the public API shows one row.
    await client.query(
      "UPDATE venues SET deleted_at = now() WHERE name = $1 AND id <> $2 AND description LIKE $3 AND deleted_at IS NULL",
      [venue.name, venueId, `%${marker}%`],
    );
    if (!venueId) throw new Error(`Could not resolve demo venue: ${venue.name}`);
    for (const sport of venue.sports) {
      const sportId = sportIds.get(sport.toLowerCase());
      if (!sportId) throw new Error(`Required sport missing: ${sport}. Run migrations first.`);
      await client.query(
        "INSERT INTO venue_sports (venue_id, sport_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [venueId, sportId],
      );
    }
    await client.query("DELETE FROM venue_pricing WHERE venue_id = $1", [venueId]);
    await client.query(
      `INSERT INTO venue_pricing (venue_id, start_time, end_time, price)
       VALUES ($1, '06:00', '17:00', $2), ($1, '17:00', '22:00', $3)`,
      [venueId, venue.prices[0], venue.prices[1]],
    );
  }
  await client.query(
    `UPDATE venues SET deleted_at = now()
     WHERE LEFT(description, char_length($1)) = $1
       AND NOT (name = ANY($2::text[])) AND deleted_at IS NULL`,
    [`${marker}:`, venues.map((venue) => venue.name)],
  );
  for (const [id, creatorId, sport, title, start, end, capacity, lng, lat] of matches) {
    const sportId = sportIds.get(sport.toLowerCase());
    const venue = venues.find((candidate) =>
      candidate.sports.some((available) => available.toLowerCase() === sport.toLowerCase()),
    );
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
      [
        id,
        creatorId,
        sportId,
        venueId,
        title,
        start,
        end,
        capacity,
        `${marker}: illustrative Pune location; no real event is scheduled.`,
        lat,
        lng,
      ],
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
      [
        id,
        organizerId,
        title,
        type,
        sportId,
        venue.name,
        days,
        start,
        end,
        capacity,
        `${marker}: fictional sample listing for exploring the app. No real event is scheduled; do not travel to this location.`,
        venue.lat,
        venue.lng,
      ],
    );
  }
  await client.query("COMMIT");
  console.log(
    `Seeded/verified ${users.length} fictional demo players, ${venues.length} bookable test venues with sample hourly pricing, ${events.length} demo events, and ${matches.length} demo matches.`,
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
