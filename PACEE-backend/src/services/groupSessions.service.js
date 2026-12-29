import { sql } from "../config/db.js";

const BUSINESS_TZ = "Asia/Kolkata";
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
const RSVP_STATES = new Set(["yes", "maybe", "no"]);
export const serializeSessionDate = (value) => {
  if (!(value instanceof Date)) return String(value).slice(0, 10);
  // PostgreSQL DATE parsers create a Date at local midnight. Converting that
  // instant to UTC can change the date (for example, midnight in India is the
  // previous UTC day), even though the database occurrence date is correct.
  const pad = (part) => String(part).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
};

export const normalizeGroupSessionSchedule = ({ dayOfWeek, startTime, endTime, locationText, startsOn, endsOn = null }) => ({
  dayOfWeek,
  startTime: startTime?.length === 5 ? `${startTime}:00` : startTime,
  endTime: endTime?.length === 5 ? `${endTime}:00` : endTime,
  locationText: locationText?.trim() || null,
  startsOn,
  endsOn,
});

export const sameGroupSessionSchedule = (left, right) => {
  const a = normalizeGroupSessionSchedule(left);
  const b = normalizeGroupSessionSchedule(right);
  return a.dayOfWeek === b.dayOfWeek
    && a.startTime === b.startTime
    && a.endTime === b.endTime
    && a.locationText === b.locationText
    && a.startsOn === b.startsOn
    && a.endsOn === b.endsOn;
};

const assertNoDuplicateSchedule = async (groupId, schedule, excludedSessionId = null) => {
  const rows = await sql`
    SELECT id FROM group_recurring_sessions
    WHERE group_id = ${groupId}::uuid AND is_active
      AND (${excludedSessionId}::uuid IS NULL OR id <> ${excludedSessionId}::uuid)
      AND day_of_week = ${schedule.dayOfWeek}
      AND start_time = ${schedule.startTime}::time
      AND end_time = ${schedule.endTime}::time
      AND NULLIF(BTRIM(location_text), '') IS NOT DISTINCT FROM ${schedule.locationText}
      AND starts_on = ${schedule.startsOn}::date
      AND ends_on IS NOT DISTINCT FROM ${schedule.endsOn}::date
    LIMIT 1
  `;
  if (rows.length) throw new Error("DUPLICATE_SESSION_SCHEDULE");
};

export const isValidSessionDate = (value) => {
  if (typeof value !== "string" || !DAY_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
};

const requireMembership = async (groupId, userId, adminOnly = false) => {
  const rows = await sql`
    SELECT gm.role FROM group_members gm JOIN groups g ON g.id = gm.group_id
    WHERE gm.group_id = ${groupId}::uuid AND gm.user_id = ${userId}::uuid
      AND g.merged_into_group_id IS NULL LIMIT 1
  `;
  if (!rows.length) throw new Error("GROUP_MEMBERSHIP_REQUIRED");
  if (adminOnly && rows[0].role !== "admin") throw new Error("GROUP_ADMIN_REQUIRED");
  return rows[0].role === "admin";
};

const groupMemberIds = async (groupId, excludeUserId = null) => {
  const rows = await sql`
    SELECT user_id FROM group_members WHERE group_id = ${groupId}::uuid
      AND (${excludeUserId}::uuid IS NULL OR user_id <> ${excludeUserId}::uuid)
  `;
  return rows.map((row) => row.user_id);
};

export const listGroupSessionOccurrences = async (groupId, userId) => {
  const isAdmin = await requireMembership(groupId, userId);
  const scheduleRows = await sql`
    SELECT id, day_of_week, start_time, end_time, location_text,
      starts_on, ends_on, is_active, created_at, updated_at
    FROM group_recurring_sessions
    WHERE group_id = ${groupId}::uuid
    ORDER BY is_active DESC, day_of_week, start_time, id
  `;
  const rows = await sql`
    SELECT s.id AS session_id, s.group_id, s.day_of_week, s.start_time, s.end_time,
      s.location_text, s.starts_on, s.ends_on, occurrence.session_date::date AS session_date,
      EXISTS (SELECT 1 FROM group_session_cancellations c
        WHERE c.session_id = s.id AND c.session_date = occurrence.session_date::date) AS cancelled,
      (SELECT COUNT(*)::int FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date::date AND r.status = 'yes') AS yes_count,
      (SELECT COUNT(*)::int FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date::date AND r.status = 'maybe') AS maybe_count,
      (SELECT COUNT(*)::int FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date::date AND r.status = 'no') AS no_count,
      (SELECT r.status FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date::date AND r.user_id = ${userId}::uuid) AS my_rsvp
    FROM group_recurring_sessions s
    CROSS JOIN LATERAL generate_series(
      GREATEST(s.starts_on, (NOW() AT TIME ZONE ${BUSINESS_TZ})::date)::timestamp,
      LEAST(COALESCE(s.ends_on, (NOW() AT TIME ZONE ${BUSINESS_TZ})::date + 28),
        (NOW() AT TIME ZONE ${BUSINESS_TZ})::date + 28)::timestamp,
      INTERVAL '1 day'
    ) AS occurrence(session_date)
    WHERE s.group_id = ${groupId}::uuid AND s.is_active
      AND EXTRACT(DOW FROM occurrence.session_date)::int = s.day_of_week
    ORDER BY occurrence.session_date, s.start_time, s.id
    LIMIT 100
  `;
  const historyRows = await sql`
    SELECT s.id AS session_id, s.group_id, s.day_of_week, s.start_time, s.end_time,
      s.location_text, s.starts_on, s.ends_on, occurrence.session_date,
      EXISTS (SELECT 1 FROM group_session_cancellations c
        WHERE c.session_id = s.id AND c.session_date = occurrence.session_date) AS cancelled,
      (SELECT COUNT(*)::int FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date AND r.status = 'yes') AS yes_count,
      (SELECT COUNT(*)::int FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date AND r.status = 'maybe') AS maybe_count,
      (SELECT COUNT(*)::int FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date AND r.status = 'no') AS no_count,
      (SELECT r.status FROM group_session_rsvps r
        WHERE r.session_id = s.id AND r.session_date = occurrence.session_date AND r.user_id = ${userId}::uuid) AS my_rsvp
    FROM (
      SELECT session_id, session_date FROM group_session_rsvps
      UNION
      SELECT session_id, session_date FROM group_session_cancellations
    ) occurrence
    JOIN group_recurring_sessions s ON s.id = occurrence.session_id
    WHERE s.group_id = ${groupId}::uuid
      AND (occurrence.session_date < (NOW() AT TIME ZONE ${BUSINESS_TZ})::date OR NOT s.is_active)
    ORDER BY occurrence.session_date DESC, s.start_time, s.id
  `;
  const toOccurrence = (row, historical = false) => ({
    sessionId: row.session_id,
    sessionDate: serializeSessionDate(row.session_date),
    dayOfWeek: Number(row.day_of_week),
    startsOn: serializeSessionDate(row.starts_on),
    endsOn: row.ends_on == null ? "" : serializeSessionDate(row.ends_on),
    startTime: row.start_time,
    endTime: row.end_time,
    locationText: row.location_text,
    cancelled: row.cancelled,
    rsvpCounts: { yes: Number(row.yes_count), maybe: Number(row.maybe_count), no: Number(row.no_count) },
    myRsvp: row.my_rsvp ?? null,
    historical,
  });
  return {
    canManage: isAdmin,
    schedules: scheduleRows.map((row) => ({
      sessionId: row.id,
      dayOfWeek: Number(row.day_of_week),
      startTime: row.start_time,
      endTime: row.end_time,
      locationText: row.location_text,
      startsOn: serializeSessionDate(row.starts_on),
      endsOn: row.ends_on == null ? "" : serializeSessionDate(row.ends_on),
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    occurrences: [...historyRows.map((row) => toOccurrence(row, true)), ...rows.map((row) => toOccurrence(row))],
  };
};

export const createGroupRecurringSession = async (groupId, userId, input) => {
  await requireMembership(groupId, userId, true);
  const { dayOfWeek, startTime, endTime, locationText = null, startsOn, endsOn = null } = input || {};
  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) throw new Error("INVALID_SESSION_SCHEDULE");
  if (!TIME_RE.test(startTime || "") || !TIME_RE.test(endTime || "") || startTime >= endTime) throw new Error("INVALID_SESSION_SCHEDULE");
  if (!isValidSessionDate(startsOn) || (endsOn !== null && !isValidSessionDate(endsOn)) || (endsOn && endsOn < startsOn)) throw new Error("INVALID_SESSION_DATES");
  if (locationText != null && (typeof locationText !== "string" || locationText.trim().length > 300)) throw new Error("INVALID_SESSION_LOCATION");
  const schedule = normalizeGroupSessionSchedule(input || {});
  await assertNoDuplicateSchedule(groupId, schedule);
  let rows;
  try {
    rows = await sql`
    INSERT INTO group_recurring_sessions
      (group_id, created_by, day_of_week, start_time, end_time, location_text, starts_on, ends_on)
    SELECT ${groupId}::uuid, ${userId}::uuid, ${dayOfWeek}, ${startTime}, ${endTime},
      ${schedule.locationText}, ${startsOn}, ${endsOn}
    WHERE EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id
      WHERE gm.group_id = ${groupId}::uuid AND gm.user_id = ${userId}::uuid
        AND gm.role = 'admin' AND g.merged_into_group_id IS NULL)
    RETURNING id, group_id, day_of_week, start_time, end_time, location_text,
      starts_on::text AS starts_on, ends_on::text AS ends_on
    `;
  } catch (error) {
    if (error?.code === "23505") throw new Error("DUPLICATE_SESSION_SCHEDULE", { cause: error });
    throw error;
  }
  if (!rows.length) throw new Error("GROUP_ADMIN_REQUIRED");
  return { session: rows[0], memberIds: await groupMemberIds(groupId, userId) };
};

export const updateGroupRecurringSession = async (groupId, sessionId, userId, input) => {
  await requireMembership(groupId, userId, true);
  const { dayOfWeek, startTime, endTime, locationText = null, startsOn, endsOn = null } = input || {};
  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) throw new Error("INVALID_SESSION_SCHEDULE");
  if (!TIME_RE.test(startTime || "") || !TIME_RE.test(endTime || "") || startTime >= endTime) throw new Error("INVALID_SESSION_SCHEDULE");
  if (!isValidSessionDate(startsOn) || (endsOn !== null && !isValidSessionDate(endsOn)) || (endsOn && endsOn < startsOn)) throw new Error("INVALID_SESSION_DATES");
  if (locationText != null && (typeof locationText !== "string" || locationText.trim().length > 300)) throw new Error("INVALID_SESSION_LOCATION");
  const schedule = normalizeGroupSessionSchedule(input || {});
  await assertNoDuplicateSchedule(groupId, schedule, sessionId);
  let rows;
  try {
    rows = await sql`
      WITH retired AS (
        UPDATE group_recurring_sessions SET is_active = FALSE, updated_at = NOW()
        WHERE id = ${sessionId}::uuid AND group_id = ${groupId}::uuid AND is_active
          AND EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id
            WHERE gm.group_id = ${groupId}::uuid AND gm.user_id = ${userId}::uuid
              AND gm.role = 'admin' AND g.merged_into_group_id IS NULL)
        RETURNING group_id
      )
      INSERT INTO group_recurring_sessions
        (group_id, created_by, day_of_week, start_time, end_time, location_text, starts_on, ends_on)
      SELECT retired.group_id, ${userId}::uuid, ${dayOfWeek}, ${startTime}, ${endTime},
        ${schedule.locationText}, ${startsOn}, ${endsOn}
      FROM retired
      RETURNING id, group_id, day_of_week, start_time, end_time, location_text,
        starts_on::text AS starts_on, ends_on::text AS ends_on
    `;
  } catch (error) {
    if (error?.code === "23505") throw new Error("DUPLICATE_SESSION_SCHEDULE", { cause: error });
    throw error;
  }
  if (!rows.length) {
    await requireMembership(groupId, userId, true);
    throw new Error("SESSION_NOT_FOUND");
  }
  return { session: rows[0], memberIds: await groupMemberIds(groupId, userId) };
};

export const deactivateGroupRecurringSession = async (groupId, sessionId, userId) => {
  await requireMembership(groupId, userId, true);
  const rows = await sql`
    UPDATE group_recurring_sessions SET is_active = FALSE, updated_at = NOW()
    WHERE id = ${sessionId}::uuid AND group_id = ${groupId}::uuid AND is_active
      AND EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id
        WHERE gm.group_id = ${groupId}::uuid AND gm.user_id = ${userId}::uuid
          AND gm.role = 'admin' AND g.merged_into_group_id IS NULL)
    RETURNING id
  `;
  if (!rows.length) {
    await requireMembership(groupId, userId, true);
    throw new Error("SESSION_NOT_FOUND");
  }
  return { memberIds: await groupMemberIds(groupId, userId) };
};

export const cancelGroupSessionOccurrence = async (groupId, sessionId, userId, sessionDate, reason = null) => {
  await requireMembership(groupId, userId, true);
  if (!isValidSessionDate(sessionDate)) throw new Error("INVALID_SESSION_DATE");
  const rows = await sql`
    INSERT INTO group_session_cancellations (session_id, session_date, cancelled_by, reason)
    SELECT s.id, ${sessionDate}::date, ${userId}::uuid, ${typeof reason === "string" ? reason.trim().slice(0, 300) || null : null}
    FROM group_recurring_sessions s WHERE s.id = ${sessionId}::uuid AND s.group_id = ${groupId}::uuid
      AND s.is_active AND EXTRACT(DOW FROM ${sessionDate}::date)::int = s.day_of_week
      AND ${sessionDate}::date >= s.starts_on AND (s.ends_on IS NULL OR ${sessionDate}::date <= s.ends_on)
      AND ${sessionDate}::date >= (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
      AND EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id
        WHERE gm.group_id = ${groupId}::uuid AND gm.user_id = ${userId}::uuid
          AND gm.role = 'admin' AND g.merged_into_group_id IS NULL)
    ON CONFLICT (session_id, session_date) DO NOTHING
    RETURNING session_id
  `;
  if (!rows.length) {
    await requireMembership(groupId, userId, true);
    throw new Error("SESSION_OCCURRENCE_NOT_FOUND");
  }
  const recipients = await sql`SELECT user_id FROM group_session_rsvps
    WHERE session_id = ${sessionId}::uuid AND session_date = ${sessionDate}::date AND status IN ('yes', 'maybe')`;
  return { memberIds: recipients.map((row) => row.user_id) };
};

export const setGroupSessionRsvp = async (groupId, sessionId, userId, sessionDate, status) => {
  if (!isValidSessionDate(sessionDate)) throw new Error("INVALID_SESSION_DATE");
  if (!RSVP_STATES.has(status)) throw new Error("INVALID_RSVP_STATUS");
  const rows = await sql`
    INSERT INTO group_session_rsvps (session_id, session_date, user_id, status)
    SELECT s.id, ${sessionDate}::date, ${userId}::uuid, ${status}
    FROM group_recurring_sessions s
    WHERE s.id = ${sessionId}::uuid AND s.group_id = ${groupId}::uuid AND s.is_active
      AND EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = s.group_id AND gm.user_id = ${userId}::uuid)
      AND EXTRACT(DOW FROM ${sessionDate}::date)::int = s.day_of_week
      AND ${sessionDate}::date >= s.starts_on
      AND (s.ends_on IS NULL OR ${sessionDate}::date <= s.ends_on)
      AND ${sessionDate}::date >= (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
      AND NOT EXISTS (SELECT 1 FROM group_session_cancellations c
        WHERE c.session_id = s.id AND c.session_date = ${sessionDate}::date)
    ON CONFLICT (session_id, session_date, user_id)
    DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()
    RETURNING session_id, session_date, user_id, status
  `;
  if (!rows.length) {
    const member = await sql`SELECT 1 FROM group_members WHERE group_id = ${groupId}::uuid AND user_id = ${userId}::uuid`;
    if (!member.length) throw new Error("GROUP_MEMBERSHIP_REQUIRED");
    throw new Error("SESSION_OCCURRENCE_NOT_AVAILABLE");
  }
  return { sessionId, sessionDate, status: rows[0].status };
};
