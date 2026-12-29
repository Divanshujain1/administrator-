import { sql } from "../config/db.js";

/**
 * Minimal report foundation (Phase P11.8) — see migration
 * 036_user_reports.sql's own header for what this deliberately is NOT
 * (a moderation/admin/appeal system). Reporting never blocks the
 * reported user — those are two separate, explicit actions.
 */

const REASONS = ["harassment", "spam", "inappropriate_behavior", "impersonation", "scam", "other"];
const CONTEXT_TYPES = ["profile", "play_call", "chat"];

const userExists = async (userId) => {
  const rows = await sql`SELECT 1 FROM users WHERE id = ${userId} LIMIT 1`;
  return rows.length > 0;
};

const formatReport = (row) => ({
  id: row.id,
  reportedUserId: row.reported_user_id,
  reason: row.reason,
  status: row.status,
  createdAt: row.created_at,
});

/**
 * File a report. Validation, in order:
 *   - reporter != reported user
 *   - reported user exists
 *   - reason is one of the fixed set
 *   - details, if present, is a string within the length the DB also enforces
 *   - contextType, if present, is one of the fixed set (contextId is opaque,
 *     never dereferenced/joined against another table — see file header)
 * Duplicate-open protection is enforced by the DB's own partial unique
 * index (idx_user_reports_no_duplicate_open) — a 23505 here means the
 * same reporter already has an OPEN report against this user for this
 * exact context, translated to a clear, specific error rather than a raw
 * constraint violation.
 */
export const createReport = async (
  reporterId,
  { reportedUserId, reason, details = null, contextType = null, contextId = null },
) => {
  if (reporterId === reportedUserId) throw new Error("SELF_REPORT");
  if (!REASONS.includes(reason)) throw new Error("INVALID_REASON");
  if (details != null && (typeof details !== "string" || details.length > 1000)) {
    throw new Error("INVALID_DETAILS");
  }
  if (contextType != null && !CONTEXT_TYPES.includes(contextType))
    throw new Error("INVALID_CONTEXT_TYPE");
  if (!(await userExists(reportedUserId))) throw new Error("USER_NOT_FOUND");

  const trimmedDetails = details?.trim() || null;

  try {
    const rows = await sql`
      INSERT INTO user_reports (reporter_id, reported_user_id, reason, details, context_type, context_id)
      VALUES (${reporterId}, ${reportedUserId}, ${reason}, ${trimmedDetails}, ${contextType}, ${contextId})
      RETURNING *
    `;
    return formatReport(rows[0]);
  } catch (err) {
    if (err.code === "23505") throw new Error("REPORT_ALREADY_OPEN", { cause: err });
    throw err;
  }
};

/** Private reporter view. Deliberately omits reporter identity and report details. */
export const listMyReports = async (reporterId) => {
  const rows = await sql`
    SELECT r.id, r.reported_user_id, r.status, r.created_at,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name, 'PACEE member') AS reported_display_name,
      u.photo_url AS reported_photo_url
    FROM user_reports r
    JOIN users u ON u.id = r.reported_user_id
    LEFT JOIN profiles p ON p.user_id = u.id
    WHERE r.reporter_id = ${reporterId}
    ORDER BY r.created_at DESC, r.id
  `;
  return rows.map((row) => ({
    id: row.id,
    reportedUserId: row.reported_user_id,
    reportedDisplayName: row.reported_display_name,
    reportedPhotoUrl: row.reported_photo_url,
    status: row.status,
    createdAt: row.created_at,
  }));
};
