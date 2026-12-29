import dotenv from "dotenv";
import fetch from "node-fetch";
import { sql } from "../src/config/db.js";

dotenv.config();

const DEFAULT_CITIES = [
  "Pune",
  "Mumbai",
  "Thane",
  "Bengaluru",
  "Delhi",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
];
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

const SPORT_KEYWORDS = [
  { pattern: /badminton|shuttle/i, name: "Badminton", maxPlayers: 4, start: "18:00", end: "19:00" },
  { pattern: /football|soccer|futsal|turf/i, name: "Football", maxPlayers: 10, start: "19:00", end: "20:00" },
  { pattern: /cricket/i, name: "Cricket", maxPlayers: 12, start: "07:00", end: "08:30" },
  { pattern: /tennis(?!.*table)/i, name: "Tennis", maxPlayers: 4, start: "17:00", end: "18:00" },
  { pattern: /table[\s_-]*tennis|ping[\s_-]*pong/i, name: "Table Tennis", maxPlayers: 4, start: "18:30", end: "19:30" },
  { pattern: /basketball/i, name: "Basketball", maxPlayers: 10, start: "18:00", end: "19:00" },
  { pattern: /pickleball/i, name: "Pickleball", maxPlayers: 4, start: "17:30", end: "18:30" },
  { pattern: /volleyball/i, name: "Volleyball", maxPlayers: 12, start: "17:00", end: "18:00" },
  { pattern: /swim/i, name: "Swimming", maxPlayers: 6, start: "06:30", end: "07:30" },
];

const SKILL_LEVELS = ["beginner", "intermediate", "advanced", "all"];

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function futureDate(daysAhead) {
  const d = new Date(Date.now() + daysAhead * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

async function fetchCityBoundingBox(city) {
  const url = `${NOMINATIM_URL}?city=${encodeURIComponent(city)}&country=India&format=json&limit=1`;
  const res = await fetch(url, {
    headers: { "User-Agent": "PACEE-LocalDev/1.0 (contact@pacee.app)" },
  });
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status} for ${city}`);
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0 || !Array.isArray(data[0].boundingbox)) {
    throw new Error(`No bounding box found for ${city}`);
  }
  // Use a focused ~25km box around the city center so Overpass responds in <2s.
  const lat = Number(data[0].lat);
  const lon = Number(data[0].lon);
  return {
    south: lat - 0.12,
    north: lat + 0.12,
    west: lon - 0.12,
    east: lon + 0.12,
  };
}

async function scrapeSportsVenuesInCity(city, bbox) {
  const query = `
    [out:json][timeout:15];
    (
      node["leisure"~"sports_centre|stadium"]["name"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
      way["leisure"="sports_centre"]["name"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
    );
    out center 30;
  `;

  let data = null;
  for (const endpoint of OVERPASS_URLS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) {
        continue;
      }
      data = await res.json();
      break;
    } catch {
      // Try next Overpass mirror or Nominatim fallback.
    }
  }
  if (!data) {
    console.warn(`Overpass unavailable for ${city}, falling back to Nominatim live search...`);
    const queries = [`sports complex ${city}`, `badminton ${city}`, `turf ${city}`, `stadium ${city}`];
    const elements = [];
    for (const q of queries) {
      const nUrl = `${NOMINATIM_URL}?q=${encodeURIComponent(q)}&countrycodes=in&format=json&limit=10&addressdetails=1`;
      const nRes = await fetch(nUrl, {
        headers: { "User-Agent": "PACEE-LocalDev/1.0 (contact@pacee.app)" },
      });
      if (!nRes.ok) continue;
      const nRows = await nRes.json();
      for (const row of nRows) {
        elements.push({
          type: row.osm_type || "node",
          id: row.osm_id,
          lat: Number(row.lat),
          lon: Number(row.lon),
          tags: {
            name: row.name || (row.display_name ? row.display_name.split(",")[0] : ""),
            "addr:street": row.address?.road,
            "addr:suburb": row.address?.suburb || row.address?.neighbourhood,
            "addr:city": row.address?.city || row.address?.town || city,
            "addr:postcode": row.address?.postcode,
          },
        });
      }
    }
    data = { elements };
  }

  const seenNames = new Set();
  const venues = [];

  for (const el of data.elements || []) {
    const tags = el.tags || {};
    const name = typeof tags.name === "string" ? tags.name.trim() : "";
    if (!name || name.length < 3) continue;

    const key = name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);

    const lat = el.lat ?? el.center?.lat ?? null;
    const lng = el.lon ?? el.center?.lon ?? null;
    if (lat == null || lng == null) continue;

    const addrParts = [
      tags["addr:housenumber"],
      tags["addr:street"],
      tags["addr:suburb"] || tags["addr:neighbourhood"],
      tags["addr:city"] || city,
      tags["addr:postcode"],
    ].filter(Boolean);

    const address = addrParts.length ? addrParts.join(", ") : `${name}, ${city}`;
    const sportRaw = `${tags.sport || ""} ${name}`;

    const matchedSports = SPORT_KEYWORDS.filter((s) => s.pattern.test(sportRaw));
    const primarySport = matchedSports[0] || SPORT_KEYWORDS[0];
    const sportNames = matchedSports.length ? matchedSports.map((s) => s.name) : [primarySport.name];

    venues.push({
      osmType: el.type,
      osmId: el.id,
      slug: `${slugify(city)}-${slugify(name)}-${el.id}`,
      name,
      city,
      address,
      sports: sportNames,
      primarySport,
      sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
      lat: Number(lat),
      lng: Number(lng),
    });
  }

  return venues;
}

async function run() {
  const citiesArg = process.argv.find((a) => a.startsWith("--cities="));
  const cities = citiesArg
    ? citiesArg
        .replace("--cities=", "")
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
    : DEFAULT_CITIES;

  const sportsRows = await sql`SELECT id, name FROM sports`;
  const sportByName = new Map(sportsRows.map((s) => [s.name.toLowerCase(), s]));

  const organizerRows = await sql`
    SELECT id, display_name
    FROM users
    WHERE id::text LIKE 'd0000000-0000-4000-8000-%'
    ORDER BY id ASC
  `;
  if (organizerRows.length === 0) {
    throw new Error("No demo organizer accounts found in users table.");
  }

  const today = futureDate(0);
  let totalVenuesUpserted = 0;
  let totalMatchesInserted = 0;

  for (const city of cities) {
    console.log(`\nScraping live venues for ${city}...`);
    const bbox = await fetchCityBoundingBox(city);
    const scrapedVenues = await scrapeSportsVenuesInCity(city, bbox);
    console.log(`Found ${scrapedVenues.length} live OSM sports venues in ${city}.`);

    const topVenues = scrapedVenues.slice(0, 10);
    for (let i = 0; i < topVenues.length; i++) {
      const v = topVenues[i];

      await sql`
        INSERT INTO public_venue_directory
          (slug, name, city, address, sports, source_url, verified_on, latitude, longitude)
        VALUES
          (${v.slug}, ${v.name}, ${v.city}, ${v.address}, ${v.sports}, ${v.sourceUrl}, ${today}::date, ${v.lat}, ${v.lng})
        ON CONFLICT (slug) DO UPDATE SET
          name = EXCLUDED.name,
          city = EXCLUDED.city,
          address = EXCLUDED.address,
          sports = EXCLUDED.sports,
          source_url = EXCLUDED.source_url,
          verified_on = EXCLUDED.verified_on,
          latitude = EXCLUDED.latitude,
          longitude = EXCLUDED.longitude
      `;
      totalVenuesUpserted += 1;

      const sportRow = sportByName.get(v.primarySport.name.toLowerCase()) || sportsRows[0];
      const organizer = organizerRows[i % organizerRows.length];
      const matchDate = futureDate(2 + (i % 5));
      const skillLevel = SKILL_LEVELS[i % SKILL_LEVELS.length];
      const title = `${sportRow.name} game at ${v.name}`;

      const existing = await sql`
        SELECT id FROM matches
        WHERE city = ${city}
          AND title = ${title}
          AND match_date = ${matchDate}::date
        LIMIT 1
      `;

      if (existing.length === 0) {
        await sql`
          INSERT INTO matches (
            creator_id,
            sport_id,
            title,
            match_type,
            match_date,
            start_time,
            end_time,
            max_players,
            current_players,
            skill_level,
            visibility,
            location_text,
            city,
            latitude,
            longitude,
            status
          ) VALUES (
            ${organizer.id}::uuid,
            ${sportRow.id},
            ${title},
            'casual',
            ${matchDate}::date,
            ${v.primarySport.start}::time,
            ${v.primarySport.end}::time,
            ${v.primarySport.maxPlayers},
            1,
            ${skillLevel},
            'public',
            ${v.address},
            ${city},
            ${v.lat},
            ${v.lng},
            'open'
          )
        `;
        totalMatchesInserted += 1;
      }
    }
  }

  console.log(
    `\nDone! Upserted ${totalVenuesUpserted} real venues into public_venue_directory and inserted ${totalMatchesInserted} upcoming matches across [${cities.join(", ")}].`,
  );
  process.exit(0);
}

run().catch((err) => {
  console.error("Scrape & seed failed:", err);
  process.exit(1);
});
