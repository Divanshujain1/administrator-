import { sql } from "../config/db.js";

const BUSINESS_TZ = "Asia/Kolkata";

const EVENT_TYPES = new Set([
  "pacee-organised-match",
  "community-tournament",
  "turf-open-day",
  "city-challenge",
  "corporate-league",
  "coaching-session",
]);

/** Free-mail domains that must never be used as company_domain (create path). */
export const FREE_MAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "mail.com",
  "gmx.com",
  "yandex.com",
  "rediffmail.com",
]);

function formatTime(value) {
  if (value == null) return null;
  const raw = String(value);
  const match = raw.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return raw;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function formatDate(value) {
  if (value == null) return null;
  // Prefer the calendar string Postgres already has — never route DATE through
  // Date#toISOString (UTC) which can shift the day for IST-local Date objects.
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : value.slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

function parseHighlights(raw) {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function emailDomain(email) {
  if (!email || typeof email !== "string") return null;
  const at = email.lastIndexOf("@");
  if (at < 0) return null;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return domain || null;
}

export function isFreeMailDomain(domain) {
  if (!domain) return false;
  return FREE_MAIL_DOMAINS.has(String(domain).trim().toLowerCase());
}

/**
 * Viewer context for company-only visibility.
 * Requires verified email + matching domain (never free-mail as company_domain).
 */
export const getViewerContext = async (userId) => {
  if (!userId) {
    return { userId: null, emailDomain: null, emailVerified: false };
  }
  const [row] = await sql`
    SELECT email, email_verified FROM users WHERE id = ${userId}::uuid LIMIT 1
  `;
  return {
    userId,
    emailDomain: emailDomain(row?.email),
    emailVerified: !!row?.email_verified,
  };
};

export function canViewEvent(row, viewer) {
  if (!row) return false;
  if (row.visibility === "public") return true;
  if (row.visibility !== "company_only") return false;
  const domain = row.company_domain
    ? String(row.company_domain).trim().toLowerCase()
    : null;
  if (!domain || isFreeMailDomain(domain)) return false;
  return (
    !!viewer?.emailVerified &&
    !!viewer?.emailDomain &&
    viewer.emailDomain === domain
  );
}

/** Effective status: past IST calendar day → closed (unless cancelled). */
export function effectiveStatus(storedStatus, eventDate) {
  if (storedStatus === "cancelled") return "cancelled";
  const dateStr = formatDate(eventDate);
  if (!dateStr) return storedStatus || "open";
  const todayIst = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (dateStr < todayIst) return "closed";
  if (storedStatus === "full") return "full";
  return "open";
}

function presentEvent(row, { includeDistance = true } = {}) {
  const registeredCount = Number(row.registered_count) || 0;
  const capacity = Number(row.capacity) || 0;
  const status = effectiveStatus(row.status, row.event_date);
  const fee = Number(row.fee_inr) || 0;
  const distanceKm =
    includeDistance && row.distance_km != null && Number.isFinite(Number(row.distance_km))
      ? Math.round(Number(row.distance_km) * 10) / 10
      : null;

  return {
    id: row.id,
    title: row.title,
    type: row.type,
    sport: row.sport_name,
    city: row.city,
    venue: row.venue,
    date: formatDate(row.event_date),
    startTime: formatTime(row.start_time),
    endTime: formatTime(row.end_time),
    capacity,
    registeredCount,
    fee,
    description: row.description || "",
    status,
    storedStatus: row.status,
    visibility: row.visibility,
    companyDomain: row.company_domain || null,
    organizer: row.organizer_name || null,
    skillLevel: row.skill_level || null,
    highlights: parseHighlights(row.highlights),
    rules: row.rules || null,
    lat: row.latitude != null ? Number(row.latitude) : null,
    lng: row.longitude != null ? Number(row.longitude) : null,
    distanceKm,
    myRole: row.my_role || null,
  };
}

function distanceExpr(callerLat, callerLng) {
  return sql`
    CASE
      WHEN ${callerLat}::float8 IS NOT NULL
       AND ${callerLng}::float8 IS NOT NULL
       AND e.latitude IS NOT NULL
       AND e.longitude IS NOT NULL
      THEN 6371 * 2 * asin(sqrt(
        power(sin(radians(e.latitude - ${callerLat}::float8) / 2), 2) +
        cos(radians(${callerLat}::float8)) * cos(radians(e.latitude)) *
        power(sin(radians(e.longitude - ${callerLng}::float8) / 2), 2)
      ))
      ELSE NULL
    END
  `;
}

function visibilityClause(viewer) {
  if (
    viewer?.emailVerified &&
    viewer?.emailDomain &&
    !isFreeMailDomain(viewer.emailDomain)
  ) {
    return sql`(
      e.visibility = 'public'
      OR (
        e.visibility = 'company_only'
        AND lower(e.company_domain) = ${viewer.emailDomain}
      )
    )`;
  }
  return sql`e.visibility = 'public'`;
}

/**
 * List discoverable events with filters, distance, and sort.
 */
export const listEvents = async (filters = {}, viewer = null) => {
  const type =
    typeof filters.type === "string" && EVENT_TYPES.has(filters.type)
      ? filters.type
      : null;
  const city =
    typeof filters.city === "string" && filters.city.trim()
      ? filters.city.trim()
      : null;
  const sport =
    typeof filters.sport === "string" && filters.sport.trim()
      ? filters.sport.trim()
      : null;

  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 20));
  const offset = (page - 1) * limit;

  const lat = Number(filters.lat);
  const lng = Number(filters.lng);
  const hasCoords =
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180;

  let sort = filters.sort === "nearest" || filters.sort === "soonest"
    ? filters.sort
    : null;
  if (!sort) sort = hasCoords ? "nearest" : "soonest";
  if (sort === "nearest" && !hasCoords) sort = "soonest";

  const vis = visibilityClause(viewer);
  const callerLat = hasCoords ? lat : null;
  const callerLng = hasCoords ? lng : null;
  const dist = distanceExpr(callerLat, callerLng);

  const filterSql = sql`
    e.status <> 'cancelled'
    AND ${vis}
    AND (${type}::text IS NULL OR e.type = ${type})
    AND (${city}::text IS NULL OR lower(e.city) = lower(${city}))
    AND (${sport}::text IS NULL OR lower(s.name) = lower(${sport}))
  `;

  const rows =
    sort === "nearest"
      ? await sql`
          SELECT
            e.id, e.title, e.type, e.city, e.venue, e.event_date::text AS event_date, e.start_time, e.end_time,
            e.capacity, e.fee_inr, e.description, e.status, e.visibility, e.company_domain,
            e.organizer_name, e.skill_level, e.highlights, e.rules, e.latitude, e.longitude,
            s.name AS sport_name,
            (
              SELECT COUNT(*)::int
              FROM event_registrations er
              WHERE er.event_id = e.id
                AND er.cancelled_at IS NULL
                AND er.role = 'player'
            ) AS registered_count,
            ${dist} AS distance_km
          FROM events e
          JOIN sports s ON s.id = e.sport_id
          WHERE ${filterSql}
          ORDER BY distance_km ASC NULLS LAST, e.event_date ASC, e.start_time ASC
          LIMIT ${limit}
          OFFSET ${offset}
        `
      : await sql`
          SELECT
            e.id, e.title, e.type, e.city, e.venue, e.event_date::text AS event_date, e.start_time, e.end_time,
            e.capacity, e.fee_inr, e.description, e.status, e.visibility, e.company_domain,
            e.organizer_name, e.skill_level, e.highlights, e.rules, e.latitude, e.longitude,
            s.name AS sport_name,
            (
              SELECT COUNT(*)::int
              FROM event_registrations er
              WHERE er.event_id = e.id
                AND er.cancelled_at IS NULL
                AND er.role = 'player'
            ) AS registered_count,
            ${dist} AS distance_km
          FROM events e
          JOIN sports s ON s.id = e.sport_id
          WHERE ${filterSql}
          ORDER BY e.event_date ASC, e.start_time ASC
          LIMIT ${limit}
          OFFSET ${offset}
        `;

  const [countRow] = await sql`
    SELECT COUNT(*)::int AS total
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE ${filterSql}
  `;

  const total = countRow?.total ?? 0;
  const events = rows.map((row) => presentEvent(row));

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      hasMore: offset + events.length < total,
    },
  };
};

/**
 * Events the user has an active registration for (player or viewer).
 * Visibility still enforced — company-only leaks are blocked even via /mine.
 */
export const listMyEvents = async (userId, viewer) => {
  const vis = visibilityClause(viewer);
  const rows = await sql`
    SELECT
      e.id, e.title, e.type, e.city, e.venue, e.event_date::text AS event_date, e.start_time, e.end_time,
      e.capacity, e.fee_inr, e.description, e.status, e.visibility, e.company_domain,
      e.organizer_name, e.skill_level, e.highlights, e.rules, e.latitude, e.longitude,
      s.name AS sport_name,
      (
        SELECT COUNT(*)::int
        FROM event_registrations er2
        WHERE er2.event_id = e.id
          AND er2.cancelled_at IS NULL
          AND er2.role = 'player'
      ) AS registered_count,
      er.role AS my_role,
      NULL::float8 AS distance_km
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    JOIN sports s ON s.id = e.sport_id
    WHERE er.user_id = ${userId}::uuid
      AND er.cancelled_at IS NULL
      AND ${vis}
    ORDER BY e.event_date ASC, e.start_time ASC
  `;
  return rows.map((row) => presentEvent(row, { includeDistance: false }));
};

/**
 * Single event by id. Returns null if missing or not visible (caller → 404).
 */
export const getEventById = async (eventId, viewer, { lat, lng } = {}) => {
  const latN = Number(lat);
  const lngN = Number(lng);
  const hasCoords =
    Number.isFinite(latN) &&
    latN >= -90 &&
    latN <= 90 &&
    Number.isFinite(lngN) &&
    lngN >= -180 &&
    lngN <= 180;
  const callerLat = hasCoords ? latN : null;
  const callerLng = hasCoords ? lngN : null;
  const dist = distanceExpr(callerLat, callerLng);

  const [row] = await sql`
    SELECT
      e.id, e.title, e.type, e.city, e.venue, e.event_date::text AS event_date, e.start_time, e.end_time,
      e.capacity, e.fee_inr, e.description, e.status, e.visibility, e.company_domain,
      e.organizer_name, e.skill_level, e.highlights, e.rules, e.latitude, e.longitude,
      s.name AS sport_name,
      (
        SELECT COUNT(*)::int
        FROM event_registrations er
        WHERE er.event_id = e.id
          AND er.cancelled_at IS NULL
          AND er.role = 'player'
      ) AS registered_count,
      ${dist} AS distance_km
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE e.id = ${eventId}::uuid
    LIMIT 1
  `;

  if (!row) return null;
  if (!canViewEvent(row, viewer)) return null;
  return presentEvent(row);
};
