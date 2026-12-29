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

export const hasPaceeOrganizerPermission = (role) =>
  role === "admin" || role === "organizer";

export const getEventCreationPermissions = async (userId) => {
  const [caller] = await sql`SELECT role FROM users WHERE id = ${userId}::uuid LIMIT 1`;
  return { canCreatePaceeOrganisedMatch: hasPaceeOrganizerPermission(caller?.role) };
};

export const resolveEventOrganizerName = ({ type, callerRole, displayName }) => {
  if (type === "pacee-organised-match") {
    if (!hasPaceeOrganizerPermission(callerRole)) {
      const err = new Error("FORBIDDEN");
      err.code = "FORBIDDEN";
      throw err;
    }
    return "PACEE";
  }
  const trustedName = typeof displayName === "string" ? displayName.trim() : "";
  if (/^pacee(?:\b|\s)/i.test(trustedName)) return "Event organiser";
  return trustedName ? trustedName.slice(0, 120) : "Event organiser";
};

export const isValidEventDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
};

export const isValidEventTime = (time) =>
  typeof time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);

export const isFutureEventStart = (date, time, now = Date.now()) => {
  if (!isValidEventDate(date) || !isValidEventTime(time)) return false;
  return new Date(`${date}T${time}:00+05:30`).getTime() > now;
};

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
  if (viewer?.userId && String(row.organizer_id) === String(viewer.userId)) return true;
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
    isOrganizer: Boolean(row.is_organizer),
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
    myPaymentStatus: row.my_payment_status || null,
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
 * Status priority: open → closed → full.
 * Existing nearest/soonest ordering is preserved within each status group.
 */
export const listEvents = async (filters = {}, viewer = null) => {
  const userId = viewer?.userId || null;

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

  let sort =
    filters.sort === "nearest" || filters.sort === "soonest"
      ? filters.sort
      : null;

  if (!sort) sort = hasCoords ? "nearest" : "soonest";
  if (sort === "nearest" && !hasCoords) sort = "soonest";

  const vis = visibilityClause(viewer);
  const callerLat = hasCoords ? lat : null;
  const callerLng = hasCoords ? lng : null;
  const dist = distanceExpr(callerLat, callerLng);

  // Authenticated event creation always records an organizer. The old migration's
  // anonymous showcase rows are not real scheduled events and must stay private.
  const filterSql = sql`
    e.status <> 'cancelled'
    AND e.organizer_id IS NOT NULL
    AND COALESCE(e.description, '') NOT LIKE '[PACEE DEMO%'
    AND ${vis}
    AND (${type}::text IS NULL OR e.type = ${type})
    AND (${city}::text IS NULL OR lower(e.city) = lower(${city}))
    AND (${sport}::text IS NULL OR lower(s.name) = lower(${sport}))
  `;

  // Status order: Open → Closed → Full.
  // Past IST dates are treated as closed.
  const statusPriority = sql`
    CASE
      WHEN e.event_date < (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date
        THEN 1
      WHEN e.status = 'full'
        THEN 2
      ELSE 0
    END
  `;

  const rows =
    sort === "nearest"
      ? await sql`
          SELECT
            e.id,
            e.title,
            e.type,
            e.city,
            e.venue,
            e.event_date::text AS event_date,
            e.start_time,
            e.end_time,
            e.capacity,
            e.fee_inr,
            e.description,
            e.status,
            e.visibility,
            e.company_domain,
            e.organizer_name,
            e.skill_level,
            e.highlights,
            e.rules,
            e.latitude,
            e.longitude,
            s.name AS sport_name,

            (
              SELECT er.role
              FROM event_registrations er
              WHERE er.event_id = e.id
                AND er.user_id = ${userId}::uuid
                AND er.cancelled_at IS NULL
              LIMIT 1
            ) AS my_role,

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

          ORDER BY
            ${statusPriority} ASC,
            distance_km ASC NULLS LAST,
            e.event_date ASC,
            e.start_time ASC

          LIMIT ${limit}
          OFFSET ${offset}
        `
      : await sql`
          SELECT
            e.id,
            e.title,
            e.type,
            e.city,
            e.venue,
            e.event_date::text AS event_date,
            e.start_time,
            e.end_time,
            e.capacity,
            e.fee_inr,
            e.description,
            e.status,
            e.visibility,
            e.company_domain,
            e.organizer_name,
            e.skill_level,
            e.highlights,
            e.rules,
            e.latitude,
            e.longitude,
            s.name AS sport_name,

            (
              SELECT er.role
              FROM event_registrations er
              WHERE er.event_id = e.id
                AND er.user_id = ${userId}::uuid
                AND er.cancelled_at IS NULL
              LIMIT 1
            ) AS my_role,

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

          ORDER BY
            ${statusPriority} ASC,
            e.event_date ASC,
            e.start_time ASC

          LIMIT ${limit}
          OFFSET ${offset}
        `;

  const [countRow] = await sql`
    SELECT COUNT(*)::int AS total
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE ${filterSql}
  `;

  const [openCountRow] = await sql`
    SELECT COUNT(*)::int AS total
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE ${filterSql}
      AND e.status = 'open'
      AND e.event_date >= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date
  `;

  const total = countRow?.total ?? 0;
  const openTotal = openCountRow?.total ?? 0;
  const events = rows.map((row) => presentEvent(row));

  return {
    events,
    openTotal,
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
export const listRegisteredEvents = async (userId, viewer) => {
  const vis = visibilityClause(viewer);
  const rows = await sql`
    SELECT
      e.id, e.organizer_id, e.title, e.type, e.city, e.venue, e.event_date::text AS event_date, e.start_time, e.end_time,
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
 * Events the authenticated user hosts (organizer_id).
 * No registration visibility filter — hosts always see their own events.
 */
export const listHostedEvents = async (userId) => {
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
      (
        SELECT er.role
        FROM event_registrations er
        WHERE er.event_id = e.id
          AND er.user_id = ${userId}::uuid
          AND er.cancelled_at IS NULL
        LIMIT 1
      ) AS my_role,
      NULL::float8 AS distance_km
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE e.organizer_id = ${userId}::uuid
    ORDER BY e.event_date ASC, e.start_time ASC
  `;
  return rows.map((row) => presentEvent(row, { includeDistance: false }));
};

/**
 * Combined /mine payload: registered (`events`) + hosted (`hostedEvents`).
 */
export const listMyEvents = async (userId, viewer) => {
  const [events, hostedEvents] = await Promise.all([
    listRegisteredEvents(userId, viewer),
    listHostedEvents(userId),
  ]);
  return { events, hostedEvents };
};

/** Registration details are visible only to the event's persisted organizer. */
export const listEventRegistrations = async (userId, eventId) => {
  const [event] = await sql`
    SELECT organizer_id FROM events WHERE id = ${eventId}::uuid LIMIT 1
  `;
  if (!event) {
    const err = new Error("EVENT_NOT_FOUND");
    err.code = "EVENT_NOT_FOUND";
    throw err;
  }
  if (String(event.organizer_id) !== String(userId)) {
    const err = new Error("FORBIDDEN");
    err.code = "FORBIDDEN";
    throw err;
  }
  const registrations = await sql`
    SELECT id, full_name, role, email, phone, payment_status, created_at
    FROM event_registrations
    WHERE event_id = ${eventId}::uuid AND cancelled_at IS NULL
    ORDER BY created_at ASC
  `;
  return registrations.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    role: row.role,
    email: row.email,
    phone: row.phone,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
  }));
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
  const userId = viewer?.userId || null;
  const myRoleExpr = userId
    ? sql`(
        SELECT er.role
        FROM event_registrations er
        WHERE er.event_id = e.id
          AND er.user_id = ${userId}::uuid
          AND er.cancelled_at IS NULL
        LIMIT 1
      )`
    : sql`NULL::text`;
  const myPaymentStatusExpr = userId
    ? sql`(
        SELECT er.payment_status
        FROM event_registrations er
        WHERE er.event_id = e.id
          AND er.user_id = ${userId}::uuid
          AND er.cancelled_at IS NULL
        LIMIT 1
      )`
    : sql`NULL::text`;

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
      ${myRoleExpr} AS my_role,
      ${myPaymentStatusExpr} AS my_payment_status,
      (${userId}::uuid IS NOT NULL AND e.organizer_id = ${userId}::uuid) AS is_organizer,
      ${dist} AS distance_km
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE e.id = ${eventId}::uuid
      AND e.organizer_id IS NOT NULL
      AND COALESCE(e.description, '') NOT LIKE '[PACEE DEMO%'
    LIMIT 1
  `;

  if (!row) return null;
  if (!canViewEvent(row, viewer)) return null;
  return presentEvent(row);
};

async function resolveSportId(sportName) {
  const name = typeof sportName === "string" ? sportName.trim() : "";
  if (!name) return null;
  const [row] = await sql`
    SELECT id FROM sports WHERE lower(name) = lower(${name}) LIMIT 1
  `;
  return row?.id ?? null;
}

function normalizeCompanyDomain(raw) {
  if (raw == null || raw === "") return null;
  let domain = String(raw).trim().toLowerCase();
  domain = domain.replace(/^@+/, "");
  if (domain.startsWith("www.")) domain = domain.slice(4);
  return domain || null;
}

function validateEventInput(body, { partial = false } = {}) {
  const errors = [];
  const out = {};

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || title.length > 200) errors.push("title is required (max 200 chars)");
    else out.title = title;
  }

  if (!partial || body.type !== undefined) {
    if (!EVENT_TYPES.has(body.type)) errors.push("type is invalid");
    else out.type = body.type;
  }

  if (!partial || body.sport !== undefined) {
    const sport = typeof body.sport === "string" ? body.sport.trim() : "";
    if (!sport) errors.push("sport is required");
    else out.sport = sport;
  }

  if (!partial || body.city !== undefined) {
    const city = typeof body.city === "string" ? body.city.trim() : "";
    if (!city || city.length > 100) errors.push("city is required");
    else out.city = city;
  }

  if (!partial || body.venue !== undefined) {
    const venue = typeof body.venue === "string" ? body.venue.trim() : "";
    if (!venue || venue.length > 200) errors.push("venue is required");
    else out.venue = venue;
  }

  if (!partial || body.date !== undefined) {
    const date = typeof body.date === "string" ? body.date.trim() : "";
    if (!isValidEventDate(date)) errors.push("date must be a valid YYYY-MM-DD date");
    else out.date = date;
  }

  const timeRe = /^\d{2}:\d{2}$/;
  if (!partial || body.startTime !== undefined) {
    const t = typeof body.startTime === "string" ? body.startTime.trim() : "";
    if (!timeRe.test(t) || !isValidEventTime(t)) errors.push("startTime must be a valid HH:mm time");
    else out.startTime = t;
  }
  if (!partial || body.endTime !== undefined) {
    const t = typeof body.endTime === "string" ? body.endTime.trim() : "";
    if (!timeRe.test(t) || !isValidEventTime(t)) errors.push("endTime must be a valid HH:mm time");
    else out.endTime = t;
  }

  if (!partial || body.capacity !== undefined) {
    const capacity = Number(body.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000) {
      errors.push("capacity must be an integer from 1 to 10000");
    } else out.capacity = capacity;
  }

  if (!partial || body.fee !== undefined) {
    const fee = Number(body.fee ?? 0);
    if (!Number.isFinite(fee) || fee < 0 || !/^\d+(?:\.\d{1,2})?$/.test(String(body.fee ?? 0)) || !Number.isSafeInteger(Math.round(fee * 100))) errors.push("fee must be a non-negative INR amount with at most two decimal places");
    else out.fee = fee;
  }

  if (!partial || body.description !== undefined) {
    out.description =
      typeof body.description === "string" ? body.description.trim() : "";
  }

  if (!partial || body.visibility !== undefined) {
    const visibility = body.visibility || "public";
    if (visibility !== "public" && visibility !== "company_only") {
      errors.push("visibility must be public or company_only");
    } else out.visibility = visibility;
  }

  if (!partial || body.companyDomain !== undefined || body.visibility !== undefined) {
    // resolved later with visibility
  }

  if (body.organizer !== undefined || body.organizerName !== undefined) {
    const name = body.organizerName ?? body.organizer;
    out.organizerName =
      typeof name === "string" && name.trim() ? name.trim().slice(0, 120) : null;
  }

  if (body.skillLevel !== undefined) {
    out.skillLevel =
      typeof body.skillLevel === "string" && body.skillLevel.trim()
        ? body.skillLevel.trim().slice(0, 60)
        : null;
  }

  if (body.highlights !== undefined) {
    if (body.highlights == null) out.highlights = [];
    else if (!Array.isArray(body.highlights)) errors.push("highlights must be an array");
    else out.highlights = body.highlights.map(String).slice(0, 20);
  }

  if (body.rules !== undefined) {
    out.rules =
      typeof body.rules === "string" && body.rules.trim() ? body.rules.trim() : null;
  }

  if (body.lat !== undefined || body.lng !== undefined) {
    const lat = body.lat == null || body.lat === "" ? null : Number(body.lat);
    const lng = body.lng == null || body.lng === "" ? null : Number(body.lng);
    if (lat != null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) {
      errors.push("lat is invalid");
    } else if (lng != null && (!Number.isFinite(lng) || lng < -180 || lng > 180)) {
      errors.push("lng is invalid");
    } else {
      out.lat = lat;
      out.lng = lng;
    }
  }

  if (errors.length) {
    const err = new Error(errors[0]);
    err.code = "VALIDATION";
    err.details = errors;
    throw err;
  }
  return out;
}

function resolveVisibilityFields(body, existing = null) {
  const visibility = body.visibility ?? existing?.visibility ?? "public";
  let companyDomain = normalizeCompanyDomain(
    body.companyDomain !== undefined ? body.companyDomain : existing?.company_domain,
  );

  if (visibility === "public") {
    companyDomain = null;
  } else if (visibility === "company_only") {
    if (!companyDomain) {
      const err = new Error("companyDomain is required for company_only events");
      err.code = "VALIDATION";
      throw err;
    }
    if (isFreeMailDomain(companyDomain)) {
      const err = new Error(
        "companyDomain cannot be a free-mail provider (e.g. gmail.com)",
      );
      err.code = "VALIDATION";
      throw err;
    }
  }

  return { visibility, companyDomain };
}

/**
 * Create an event. Organizer is the authenticated user.
 */
export const createEvent = async (userId, body) => {
  const input = validateEventInput(body, { partial: false });
  if (!isFutureEventStart(input.date, input.startTime)) {
    const err = new Error("EVENT_START_IN_PAST");
    err.code = "EVENT_START_IN_PAST";
    throw err;
  }
  const { visibility, companyDomain } = resolveVisibilityFields({
    visibility: input.visibility || body.visibility || "public",
    companyDomain: body.companyDomain,
  });

  const sportId = await resolveSportId(input.sport);
  if (!sportId) {
    const err = new Error("Unknown sport");
    err.code = "VALIDATION";
    throw err;
  }

  if (input.startTime >= input.endTime) {
    const err = new Error("endTime must be after startTime");
    err.code = "VALIDATION";
    throw err;
  }

  const [user] = await sql`
    SELECT display_name, role FROM users WHERE id = ${userId}::uuid LIMIT 1
  `;
  const organizerName = resolveEventOrganizerName({
    type: input.type,
    callerRole: user?.role,
    displayName: user?.display_name,
  });
  const highlights = JSON.stringify(input.highlights || []);

  const [row] = await sql`
    INSERT INTO events (
      organizer_id, title, type, sport_id, city, venue, event_date, start_time, end_time,
      capacity, fee_inr, description, status, visibility, company_domain, organizer_name,
      skill_level, highlights, rules, latitude, longitude
    ) VALUES (
      ${userId}::uuid,
      ${input.title},
      ${input.type},
      ${sportId},
      ${input.city},
      ${input.venue},
      ${input.date}::date,
      ${input.startTime}::time,
      ${input.endTime}::time,
      ${input.capacity},
      ${input.fee ?? 0},
      ${input.description || ""},
      'open',
      ${visibility},
      ${companyDomain},
      ${organizerName},
      ${input.skillLevel ?? null},
      ${highlights}::jsonb,
      ${input.rules ?? null},
      ${input.lat ?? null},
      ${input.lng ?? null}
    )
    RETURNING id
  `;

  const viewer = await getViewerContext(userId);
  return getEventById(row.id, viewer);
};

/**
 * Patch an event. Only the organizer can edit.
 */
export const patchEvent = async (userId, eventId, body) => {
  const [existing] = await sql`
    SELECT * FROM events WHERE id = ${eventId}::uuid LIMIT 1
  `;
  if (!existing) {
    const err = new Error("EVENT_NOT_FOUND");
    err.code = "EVENT_NOT_FOUND";
    throw err;
  }
  if (existing.organizer_id !== userId) {
    const err = new Error("FORBIDDEN");
    err.code = "FORBIDDEN";
    throw err;
  }
  if (existing.status === "cancelled") {
    const err = new Error("EVENT_CANCELLED");
    err.code = "EVENT_CANCELLED";
    throw err;
  }

  if (effectiveStatus(existing.status, existing.event_date) === "closed") {
    const err = new Error("EVENT_CLOSED");
    err.code = "EVENT_CLOSED";
    throw err;
  }
  if (!isFutureEventStart(formatDate(existing.event_date), formatTime(existing.start_time))) {
    const err = new Error("EVENT_CLOSED");
    err.code = "EVENT_CLOSED";
    throw err;
  }

  const input = validateEventInput(body, { partial: true });
  const effectiveType = input.type ?? existing.type;
  const [caller] = await sql`
    SELECT role, display_name FROM users WHERE id = ${userId}::uuid LIMIT 1
  `;
  const trustedOrganizerName = resolveEventOrganizerName({
    type: effectiveType,
    callerRole: caller?.role,
    displayName: caller?.display_name,
  });
  const effectiveDate = input.date ?? formatDate(existing.event_date);
  const effectiveStartTime = input.startTime ?? formatTime(existing.start_time);
  if (!isFutureEventStart(effectiveDate, effectiveStartTime)) {
    const err = new Error("EVENT_START_IN_PAST");
    err.code = "EVENT_START_IN_PAST";
    throw err;
  }
  if (input.capacity !== undefined) {
    const [playerCount] = await sql`
      SELECT COUNT(*)::int AS count FROM event_registrations
      WHERE event_id = ${eventId}::uuid AND role = 'player' AND cancelled_at IS NULL
    `;
    if (input.capacity < Number(playerCount?.count || 0)) {
      const err = new Error("CAPACITY_BELOW_REGISTRATIONS");
      err.code = "CAPACITY_BELOW_REGISTRATIONS";
      throw err;
    }
  }
  if (input.fee !== undefined && input.fee !== Number(existing.fee_inr)) {
    const [active] = await sql`
      SELECT EXISTS (
        SELECT 1 FROM event_registrations
        WHERE event_id = ${eventId}::uuid AND cancelled_at IS NULL
      ) OR EXISTS (
        SELECT 1 FROM event_payments payment
        JOIN event_registrations registration ON registration.id = payment.registration_id
        WHERE registration.event_id = ${eventId}::uuid AND payment.status IN ('creating', 'created', 'paid')
      ) AS has_active
    `;
    if (active?.has_active) {
      const err = new Error("EVENT_FEE_LOCKED");
      err.code = "EVENT_FEE_LOCKED";
      throw err;
    }
  }
  const { visibility, companyDomain } = resolveVisibilityFields(
    {
      visibility: input.visibility,
      companyDomain:
        body.companyDomain !== undefined ? body.companyDomain : undefined,
    },
    existing,
  );

  let sportId = existing.sport_id;
  if (input.sport) {
    sportId = await resolveSportId(input.sport);
    if (!sportId) {
      const err = new Error("Unknown sport");
      err.code = "VALIDATION";
      throw err;
    }
  }

  const startTime = input.startTime || formatTime(existing.start_time);
  const endTime = input.endTime || formatTime(existing.end_time);
  if (startTime >= endTime) {
    const err = new Error("endTime must be after startTime");
    err.code = "VALIDATION";
    throw err;
  }

  const highlights =
    input.highlights !== undefined
      ? JSON.stringify(input.highlights)
      : JSON.stringify(parseHighlights(existing.highlights));

  await sql`
    UPDATE events SET
      title = ${input.title ?? existing.title},
      type = ${effectiveType},
      sport_id = ${sportId},
      city = ${input.city ?? existing.city},
      venue = ${input.venue ?? existing.venue},
      event_date = ${input.date ?? formatDate(existing.event_date)}::date,
      start_time = ${startTime}::time,
      end_time = ${endTime}::time,
      capacity = ${input.capacity ?? existing.capacity},
      fee_inr = ${input.fee ?? existing.fee_inr},
      description = ${input.description !== undefined ? input.description : existing.description},
      visibility = ${visibility},
      company_domain = ${companyDomain},
      organizer_name = ${trustedOrganizerName},
      skill_level = ${
        input.skillLevel !== undefined ? input.skillLevel : existing.skill_level
      },
      highlights = ${highlights}::jsonb,
      rules = ${input.rules !== undefined ? input.rules : existing.rules},
      latitude = ${input.lat !== undefined ? input.lat : existing.latitude},
      longitude = ${input.lng !== undefined ? input.lng : existing.longitude},
      updated_at = NOW()
    WHERE id = ${eventId}::uuid
  `;

  // If capacity increased and we were full, reopen when under capacity.
  await sql`
    UPDATE events e
    SET status = 'open', updated_at = NOW()
    WHERE e.id = ${eventId}::uuid
      AND e.status = 'full'
      AND (
        SELECT COUNT(*)::int FROM event_registrations er
        WHERE er.event_id = e.id AND er.cancelled_at IS NULL AND er.role = 'player'
      ) < e.capacity
  `;

  const changed = Object.entries({
    title: input.title,
    type: input.type,
    sportId,
    city: input.city,
    venue: input.venue,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    capacity: input.capacity,
    fee: input.fee,
    description: input.description,
    visibility,
    skillLevel: input.skillLevel,
    rules: input.rules,
  }).some(([key, value]) => {
    if (value === undefined) return false;
    const existingValue = key === "sportId" ? existing.sport_id
      : key === "date" ? formatDate(existing.event_date)
        : key === "startTime" ? formatTime(existing.start_time)
          : key === "endTime" ? formatTime(existing.end_time)
            : key === "fee" ? Number(existing.fee_inr)
              : key === "description" ? existing.description
                : key === "skillLevel" ? existing.skill_level
                  : key === "visibility" ? existing.visibility
                    : key === "rules" ? existing.rules
                      : existing[key];
    return String(value ?? "") !== String(existingValue ?? "");
  });
  const viewer = await getViewerContext(userId);
  const event = await getEventById(eventId, viewer);
  const affectedUserIds = changed
    ? (await sql`
        SELECT user_id FROM event_registrations
        WHERE event_id = ${eventId}::uuid AND cancelled_at IS NULL
      `).map((row) => row.user_id)
    : [];
  return { event, changed, affectedUserIds };
};

/**
 * Organiser cancels an event (status → cancelled).
 */
export const cancelEvent = async (userId, eventId) => {
  const [existing] = await sql`
    SELECT organizer_id, status FROM events WHERE id = ${eventId}::uuid LIMIT 1
  `;
  if (!existing) {
    const err = new Error("EVENT_NOT_FOUND");
    err.code = "EVENT_NOT_FOUND";
    throw err;
  }
  if (String(existing.organizer_id) !== String(userId)) {
    const [caller] = await sql`SELECT role FROM users WHERE id = ${userId}::uuid LIMIT 1`;
    if (caller?.role !== "admin") {
      const err = new Error("FORBIDDEN");
      err.code = "FORBIDDEN";
      throw err;
    }
  }
  if (existing.status === "cancelled") {
    const viewer = await getViewerContext(userId);
    return { event: await getEventById(eventId, viewer), cancelledNow: false, affectedUserIds: [] };
  }

  const [updated] = await sql`
    UPDATE events SET status = 'cancelled', updated_at = NOW()
    WHERE id = ${eventId}::uuid AND status <> 'cancelled'
    RETURNING id
  `;
  if (!updated) {
    const viewer = await getViewerContext(userId);
    return { event: await getEventById(eventId, viewer), cancelledNow: false, affectedUserIds: [] };
  }

  const viewer = await getViewerContext(userId);
  const [event, registrants] = await Promise.all([
    getEventById(eventId, viewer),
    sql`SELECT user_id FROM event_registrations WHERE event_id = ${eventId}::uuid AND cancelled_at IS NULL`,
  ]);
  return { event, cancelledNow: true, affectedUserIds: registrants.map((row) => row.user_id) };
};

/**
 * Register as player or viewer.
 * Capacity race: lock event row (FOR UPDATE) + guarded insert/upgrade in one statement.
 * Viewer → player: upgrade in place when a player spot is free.
 * Player → viewer: rejected (CANNOT_DOWNGRADE).
 */
export const registerForEvent = async (userId, eventId, role = "player", details = {}) => {
  if (role !== "player" && role !== "viewer") {
    const err = new Error("role must be player or viewer");
    err.code = "VALIDATION";
    throw err;
  }
  const fullName = typeof details.fullName === "string" ? details.fullName.trim() : "";
  const phone = typeof details.phone === "string" ? details.phone.trim() : "";
  const email = typeof details.email === "string" && details.email.trim() ? details.email.trim().toLowerCase() : null;
  const emergencyContact = typeof details.emergencyContact === "string" && details.emergencyContact.trim() ? details.emergencyContact.trim() : null;
  const notes = typeof details.notes === "string" && details.notes.trim() ? details.notes.trim() : null;
  if (fullName.length < 2 || fullName.length > 120 || !/^[+()\d\s.-]{8,24}$/.test(phone) || details.consentAccepted !== true || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) || (emergencyContact && emergencyContact.length > 120) || (notes && notes.length > 1000)) {
    const err = new Error("Registration details are invalid or consent is missing");
    err.code = "VALIDATION";
    throw err;
  }

  const viewer = await getViewerContext(userId);
  const [raw] = await sql`
    SELECT e.*, s.name AS sport_name
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE e.id = ${eventId}::uuid
    LIMIT 1
  `;
  if (!raw || !raw.organizer_id || String(raw.description || "").startsWith("[PACEE DEMO") || !canViewEvent(raw, viewer)) {
    const err = new Error("EVENT_NOT_FOUND");
    err.code = "EVENT_NOT_FOUND";
    throw err;
  }

  const status = effectiveStatus(raw.status, raw.event_date);
  if (!isFutureEventStart(formatDate(raw.event_date), formatTime(raw.start_time))) {
    const err = new Error("EVENT_CLOSED");
    err.code = "EVENT_CLOSED";
    throw err;
  }
  if (status === "cancelled") {
    const err = new Error("EVENT_CANCELLED");
    err.code = "EVENT_CANCELLED";
    throw err;
  }
  if (status === "closed") {
    const err = new Error("EVENT_CLOSED");
    err.code = "EVENT_CLOSED";
    throw err;
  }

  const [existing] = await sql`
    SELECT id, role FROM event_registrations
    WHERE event_id = ${eventId}::uuid
      AND user_id = ${userId}::uuid
      AND cancelled_at IS NULL
    LIMIT 1
  `;

  if (existing) {
    if (existing.role === role) {
      const err = new Error("ALREADY_REGISTERED");
      err.code = "ALREADY_REGISTERED";
      throw err;
    }
    if (existing.role === "player" && role === "viewer") {
      const err = new Error("CANNOT_DOWNGRADE");
      err.code = "CANNOT_DOWNGRADE";
      throw err;
    }
    // viewer → player upgrade
    const upgraded = await sql`
      WITH locked AS (
        SELECT id, capacity, status, event_date, fee_inr
        FROM events
        WHERE id = ${eventId}::uuid
        FOR UPDATE
      ),
      player_count AS (
        SELECT COUNT(*)::int AS n
        FROM event_registrations er
        JOIN locked l ON l.id = er.event_id
        WHERE er.cancelled_at IS NULL AND er.role = 'player'
      ),
      upgraded AS (
        UPDATE event_registrations er
        SET role = 'player', full_name = ${fullName}, phone = ${phone}, email = ${email},
            emergency_contact = ${emergencyContact}, notes = ${notes}, consent_accepted = TRUE,
            payment_status = CASE WHEN l.fee_inr <= 0 THEN 'not_required' ELSE 'pending' END,
            updated_at = NOW()
        FROM locked l, player_count pc
        WHERE er.id = ${existing.id}::uuid
          AND er.cancelled_at IS NULL
          AND er.role = 'viewer'
          AND l.status <> 'cancelled'
          AND l.event_date >= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date
          AND pc.n < l.capacity
        RETURNING er.id, er.role
      ),
      status_flip AS (
        -- Sibling CTEs cannot see each other's row changes via COUNT(*);
        -- use player_count + 1 from the locked snapshot instead.
        UPDATE events e
        SET
          status = CASE
            WHEN pc.n + 1 >= e.capacity THEN 'full'
            ELSE e.status
          END,
          updated_at = NOW()
        FROM player_count pc
        WHERE e.id = ${eventId}::uuid
          AND EXISTS (SELECT 1 FROM upgraded)
        RETURNING e.status
      )
      SELECT u.role, s.status AS event_status
      FROM upgraded u
      LEFT JOIN status_flip s ON TRUE
    `;

    if (!upgraded.length) {
      const err = new Error("EVENT_FULL");
      err.code = "EVENT_FULL";
      throw err;
    }

    const event = await getEventById(eventId, viewer);
    return { event, role: "player", upgraded: true, notificationRecipientId: raw.organizer_id };
  }

  // Fresh registration
  const inserted = await sql`
    WITH locked AS (
      SELECT id, capacity, status, event_date, fee_inr
      FROM events
      WHERE id = ${eventId}::uuid
      FOR UPDATE
    ),
    player_count AS (
      SELECT COUNT(*)::int AS n
      FROM event_registrations er
      JOIN locked l ON l.id = er.event_id
      WHERE er.cancelled_at IS NULL AND er.role = 'player'
    ),
    inserted AS (
    INSERT INTO event_registrations (
      event_id, user_id, role, full_name, phone, email, emergency_contact, notes, consent_accepted,
      payment_status
    )
    SELECT l.id, ${userId}::uuid, ${role}, ${fullName}, ${phone}, ${email},
           ${emergencyContact}, ${notes}, TRUE,
           CASE WHEN ${role} = 'viewer' OR l.fee_inr <= 0 THEN 'not_required' ELSE 'pending' END
      FROM locked l, player_count pc
      WHERE l.status <> 'cancelled'
        AND l.event_date >= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date
        AND (${role} = 'viewer' OR pc.n < l.capacity)
        AND NOT EXISTS (
          SELECT 1 FROM event_registrations er
          WHERE er.event_id = l.id
            AND er.user_id = ${userId}::uuid
            AND er.cancelled_at IS NULL
        )
      RETURNING id, role
    ),
    status_flip AS (
      UPDATE events e
      SET
        status = CASE
          WHEN ${role} = 'player' AND pc.n + 1 >= e.capacity THEN 'full'
          ELSE e.status
        END,
        updated_at = NOW()
      FROM player_count pc
      WHERE e.id = ${eventId}::uuid
        AND EXISTS (SELECT 1 FROM inserted)
        AND ${role} = 'player'
      RETURNING e.status
    )
    SELECT i.role, s.status AS event_status
    FROM inserted i
    LEFT JOIN status_flip s ON TRUE
  `;

  if (!inserted.length) {
    // Distinguish full vs closed vs race on unique
    const again = effectiveStatus(raw.status, raw.event_date);
    if (again === "full" || role === "player") {
      const err = new Error("EVENT_FULL");
      err.code = "EVENT_FULL";
      throw err;
    }
    const err = new Error("EVENT_CLOSED");
    err.code = "EVENT_CLOSED";
    throw err;
  }

  const event = await getEventById(eventId, viewer);
  return { event, role: inserted[0].role, upgraded: false, notificationRecipientId: raw.organizer_id };
};

/**
 * Soft-cancel the caller's active registration. Reopens event if a player slot frees.
 */
export const cancelRegistration = async (userId, eventId) => {
  const viewer = await getViewerContext(userId);
  const [raw] = await sql`
    SELECT e.* FROM events e WHERE e.id = ${eventId}::uuid LIMIT 1
  `;
  if (!raw || !canViewEvent(raw, viewer)) {
    const err = new Error("EVENT_NOT_FOUND");
    err.code = "EVENT_NOT_FOUND";
    throw err;
  }

  const cancelled = await sql`
    WITH locked AS (
      SELECT id FROM events WHERE id = ${eventId}::uuid FOR UPDATE
    ),
    cancelled AS (
      UPDATE event_registrations er
      SET cancelled_at = NOW(), updated_at = NOW()
      FROM locked l
      WHERE er.event_id = l.id
        AND er.user_id = ${userId}::uuid
        AND er.cancelled_at IS NULL
      RETURNING er.id, er.role
    ),
    reopen AS (
      UPDATE events e
      SET status = 'open', updated_at = NOW()
      WHERE e.id = ${eventId}::uuid
        AND e.status = 'full'
        AND EXISTS (SELECT 1 FROM cancelled c WHERE c.role = 'player')
      RETURNING e.id
    )
    SELECT c.role FROM cancelled c
  `;

  if (!cancelled.length) {
    const err = new Error("NOT_REGISTERED");
    err.code = "NOT_REGISTERED";
    throw err;
  }

  const event = await getEventById(eventId, viewer);
  return { event, cancelledRole: cancelled[0].role };
};
