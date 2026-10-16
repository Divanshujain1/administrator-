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
export const listRegisteredEvents = async (userId, viewer) => {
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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push("date must be YYYY-MM-DD");
    else out.date = date;
  }

  const timeRe = /^\d{2}:\d{2}$/;
  if (!partial || body.startTime !== undefined) {
    const t = typeof body.startTime === "string" ? body.startTime.trim() : "";
    if (!timeRe.test(t)) errors.push("startTime must be HH:mm");
    else out.startTime = t;
  }
  if (!partial || body.endTime !== undefined) {
    const t = typeof body.endTime === "string" ? body.endTime.trim() : "";
    if (!timeRe.test(t)) errors.push("endTime must be HH:mm");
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
    if (!Number.isFinite(fee) || fee < 0) errors.push("fee must be a non-negative number");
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
    SELECT display_name FROM users WHERE id = ${userId}::uuid LIMIT 1
  `;
  const organizerName =
    input.organizerName || user?.display_name || "PACEE Organiser";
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

  const input = validateEventInput(body, { partial: true });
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
      type = ${input.type ?? existing.type},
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
      organizer_name = ${
        input.organizerName !== undefined
          ? input.organizerName
          : existing.organizer_name
      },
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

  const viewer = await getViewerContext(userId);
  return getEventById(eventId, viewer);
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
  if (existing.organizer_id !== userId) {
    const err = new Error("FORBIDDEN");
    err.code = "FORBIDDEN";
    throw err;
  }
  if (existing.status === "cancelled") {
    const viewer = await getViewerContext(userId);
    return getEventById(eventId, viewer);
  }

  await sql`
    UPDATE events SET status = 'cancelled', updated_at = NOW()
    WHERE id = ${eventId}::uuid
  `;

  const viewer = await getViewerContext(userId);
  return getEventById(eventId, viewer);
};

function normalizeRegistrationPayload(roleOrDetails = "player") {
  const raw =
    roleOrDetails && typeof roleOrDetails === "object" && !Array.isArray(roleOrDetails)
      ? roleOrDetails
      : { role: roleOrDetails };

  const role =
    typeof raw.role === "string" ? raw.role.trim().toLowerCase() : "player";
  if (role !== "player" && role !== "viewer") {
    const err = new Error("role must be player or viewer");
    err.code = "VALIDATION";
    throw err;
  }

  const fullName =
    typeof raw.fullName === "string" ? raw.fullName.trim() : "";
  const phone = typeof raw.phone === "string" ? raw.phone.trim() : "";
  const email =
    typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  const emergencyContact =
    typeof raw.emergencyContact === "string"
      ? raw.emergencyContact.trim()
      : "";
  const notes = typeof raw.notes === "string" ? raw.notes.trim() : "";
  const consentAccepted = Boolean(raw.consentAccepted);

  if (!fullName || fullName.length < 2) {
    const err = new Error("Full name is required");
    err.code = "VALIDATION";
    throw err;
  }
  if (!phone || phone.length < 8) {
    const err = new Error("A valid phone number is required");
    err.code = "VALIDATION";
    throw err;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const err = new Error("Email looks invalid");
    err.code = "VALIDATION";
    throw err;
  }
  if (!consentAccepted) {
    const err = new Error("Please accept the event terms to continue");
    err.code = "VALIDATION";
    throw err;
  }

  return {
    role,
    fullName: fullName.slice(0, 120),
    phone: phone.slice(0, 20),
    email: email ? email.slice(0, 254) : null,
    emergencyContact: emergencyContact
      ? emergencyContact.slice(0, 120)
      : null,
    notes: notes ? notes.slice(0, 500) : null,
    consentAccepted: true,
  };
}

/**
 * Register as player or viewer.
 * Capacity race: lock event row (FOR UPDATE) + guarded insert/upgrade in one statement.
 * Viewer → player: upgrade in place when a player spot is free.
 * Player → viewer: rejected (CANNOT_DOWNGRADE).
 *
 * @param {string} userId
 * @param {string} eventId
 * @param {string|object} roleOrDetails
 */
export const registerForEvent = async (userId, eventId, roleOrDetails = "player") => {
  const details = normalizeRegistrationPayload(roleOrDetails);
  const { role } = details;

  const viewer = await getViewerContext(userId);
  const [raw] = await sql`
    SELECT e.*, s.name AS sport_name
    FROM events e
    JOIN sports s ON s.id = e.sport_id
    WHERE e.id = ${eventId}::uuid
    LIMIT 1
  `;
  if (!raw || !canViewEvent(raw, viewer)) {
    const err = new Error("EVENT_NOT_FOUND");
    err.code = "EVENT_NOT_FOUND";
    throw err;
  }

  const status = effectiveStatus(raw.status, raw.event_date);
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
        SET
          role = 'player',
          full_name = ${details.fullName},
          phone = ${details.phone},
          email = ${details.email},
          emergency_contact = ${details.emergencyContact},
          notes = ${details.notes},
          consent_accepted = ${details.consentAccepted},
          payment_status = CASE
            WHEN er.payment_status = 'paid' THEN 'paid'
            WHEN l.fee_inr > 0 THEN 'pending'
            ELSE 'not_required'
          END,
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
    return {
      event,
      role: "player",
      upgraded: true,
      registrationId: upgraded[0].id,
    };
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
        event_id, user_id, role,
        full_name, phone, email, emergency_contact, notes, consent_accepted,
        payment_status
      )
      SELECT
        l.id,
        ${userId}::uuid,
        ${role},
        ${details.fullName},
        ${details.phone},
        ${details.email},
        ${details.emergencyContact},
        ${details.notes},
        ${details.consentAccepted},
        CASE
          WHEN ${role} = 'viewer' OR l.fee_inr <= 0 THEN 'not_required'
          ELSE 'pending'
        END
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
  return {
    event,
    role: inserted[0].role,
    upgraded: false,
    registrationId: inserted[0].id,
  };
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
