import { sql } from "../config/db.js";
import { presentNotification } from "../utils/notificationPresenter.js";
import { notificationRegistry, buildNotificationDeepLink } from "./notificationRegistry.js";
import { randomUUID } from "node:crypto";
import { canBundleNotification, isQuietHours, notificationExpired } from "./notificationPolicy.js";
import { getNotificationPreferences, isPreferenceEnabled } from "./notificationPreferences.service.js";

export const notify = async ({ userId, userIds, type, data = {}, actorId = null, dedupeKey, priority, expiresAt, title, message }) => {
  const definition = notificationRegistry[type];
  if (!definition) throw new TypeError(`Unknown notification type: ${type}`);
  const recipients = [...new Set((userIds ?? [userId]).filter(Boolean))].filter((id) => !actorId || id !== actorId);
  const delivered = [];
  for (const recipientId of recipients) {
    try {
      const preferences = await getNotificationPreferences(recipientId);
      if (!isPreferenceEnabled(preferences, definition.category)) continue;
      const key = dedupeKey ?? `${type}:${recipientId}:${data.matchId ?? data.groupId ?? data.mergeRequestId ?? randomUUID()}`;
      if (notificationExpired(expiresAt)) continue;
      const link = buildNotificationDeepLink(type, data);
      const safeData = Object.fromEntries(Object.entries(data).filter(([name, value]) => /^(matchId|groupId|mergeRequestId|sessionId|paymentId|conversationId)$/.test(name) && typeof value === "string"));
      const rows = await sql`
        INSERT INTO notification_outbox (event_key, recipient_id, type, title, message, reference_id, reference_type, actor_id, category, priority, data, deep_link, expires_at, dedupe_key)
        VALUES (${key}, ${recipientId}, ${type}, ${title ?? definition.title}, ${message ?? definition.body}, ${data.matchId ?? data.groupId ?? data.mergeRequestId ?? null}, ${data.matchId ? "match" : data.groupId ? "group" : data.mergeRequestId ? "merge_request" : null}, ${actorId}, ${definition.category}, ${priority ?? definition.priority}, ${JSON.stringify(safeData)}::jsonb, ${link}, ${expiresAt ?? (definition.ttl ? new Date(Date.now() + definition.ttl) : null)}, ${key})
        ON CONFLICT (event_key) DO NOTHING RETURNING id
      `;
      delivered.push({ userId: recipientId, queued: rows.length > 0, deepLink: link, category: definition.category, priority: priority ?? definition.priority, expiresAt: expiresAt ?? null, quietHours: isQuietHours(new Date()) });
    } catch (error) {
      console.error(JSON.stringify({ event: "notification_enqueue_failed", type, userId: recipientId, code: error?.code ?? "UNKNOWN" }));
    }
  }
  return delivered;
};

/**
 * Create a new notification for a user.
 */
export const createNotification = async ({
  userId,
  type,
  title,
  message,
  meta = null,
  actionStatus = null,
  referenceId = null,
  referenceType = null,
  actorId = null,
}) => {
  const rows = await sql`
    INSERT INTO notifications (
      user_id, type, title, message, meta,
      action_status, reference_id, reference_type, actor_id
    )
    VALUES (
      ${userId}, ${type}, ${title}, ${message}, ${meta},
      ${actionStatus}, ${referenceId}, ${referenceType}, ${actorId}
    )
    RETURNING *
  `;

  return formatNotification(rows[0]);
};

/**
 * Get paginated notifications for a user, newest first.
 * Optionally filter to unread only.
 * Includes actor info (display_name, photo_url) for each notification.
 */
export const getUserNotifications = async (
  userId,
  { limit = 20, page = 1, unreadOnly = false, cursor = null, filter = null, category = null } = {},
) => {
  const offset = (page - 1) * limit;

  let whereClause = sql`n.user_id = ${userId}`;
  if (unreadOnly) {
    whereClause = sql`${whereClause} AND n.is_read = FALSE`;
  }
  if (filter === "unread") whereClause = sql`${whereClause} AND n.is_read = FALSE`;
  whereClause = sql`${whereClause} AND n.deleted_at IS NULL`;
  if (category) whereClause = sql`${whereClause} AND n.category = ${category}`;
  if (cursor) whereClause = sql`${whereClause} AND (n.created_at, n.id) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`;

  const rows = await sql`
    SELECT
      n.*,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name) AS actor_display_name,
      u.photo_url    AS actor_photo_url
    FROM notifications n
    LEFT JOIN users u ON u.id = n.actor_id
    LEFT JOIN profiles p ON p.user_id = u.id
    WHERE ${whereClause}
    ORDER BY n.created_at DESC, n.id DESC
    LIMIT ${limit + 1} OFFSET ${cursor ? 0 : offset}
  `;

  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM notifications n
    WHERE ${whereClause}
  `;

  const total = countRows[0]?.total ?? 0;
  const hasMore = rows.length > limit;
  if (hasMore) rows.pop();
  const last = rows.at(-1);

  return {
    notifications: rows.map((row) => {
      const base = formatNotification(row);
      const actor = row.actor_id
        ? {
            id: row.actor_id,
            displayName: row.actor_display_name,
            photoUrl: row.actor_photo_url,
          }
        : null;
      return presentNotification(base, actor);
    }),
    items: rows.map((row) => ({ ...presentNotification(formatNotification(row)), category: row.category, priority: row.priority, data: row.data, deepLink: row.deep_link, expiresAt: row.expires_at })),
    nextCursor: hasMore && last ? Buffer.from(JSON.stringify({ createdAt: last.created_at, id: last.id })).toString("base64url") : null,
    pagination: {
      page,
      limit,
      total,
      hasMore: cursor ? hasMore : offset + limit < total,
    },
  };
};

/**
 * Get the count of unread notifications for a user.
 */
export const getUnreadCount = async (userId) => {
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM notifications
    WHERE user_id = ${userId} AND is_read = FALSE AND deleted_at IS NULL
  `;
  return rows[0]?.count ?? 0;
};

/**
 * Mark a single notification as read.
 */
export const markAsRead = async (notificationId, userId) => {
  const rows = await sql`
    UPDATE notifications
    SET is_read = TRUE
    WHERE id = ${notificationId} AND user_id = ${userId}
    RETURNING id
  `;
  return rows.length > 0;
};

/**
 * Mark all notifications as read for a user.
 */
export const markAllAsRead = async (userId) => {
  const rows = await sql`
    UPDATE notifications
    SET is_read = TRUE
    WHERE user_id = ${userId} AND is_read = FALSE
    RETURNING id
  `;
  return rows.length;
};

/**
 * Update the action_status of a notification (e.g. accepted/declined).
 */
export const updateActionStatus = async (notificationId, userId, status) => {
  // Re-join the actor so the returned (presented) notification is complete — its
  // `actor` powers, e.g., the post-accept "Chat" action. Without this the actor
  // is null and the chat target is lost.
  const rows = await sql`
    WITH updated AS (
      UPDATE notifications
      SET action_status = ${status}, is_read = TRUE
      WHERE id = ${notificationId} AND user_id = ${userId}
      RETURNING *
    )
    SELECT
      n.*,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name) AS actor_display_name,
      u.photo_url AS actor_photo_url
    FROM updated n
    LEFT JOIN users u ON u.id = n.actor_id
    LEFT JOIN profiles p ON p.user_id = u.id
  `;
  if (rows.length === 0) return null;
  const row = rows[0];
  const actor = row.actor_id
    ? { id: row.actor_id, displayName: row.actor_display_name, photoUrl: row.actor_photo_url }
    : null;
  return presentNotification(formatNotification(row), actor);
};

/**
 * Set action_status on every notification that references a given entity
 * (e.g. a connection_request id). Used when a request is resolved out-of-band
 * (auto-accepted by a reciprocal swipe) so its Accept/Decline buttons disappear.
 */
export const updateActionStatusByReference = async (referenceId, status) => {
  await sql`
    UPDATE notifications SET action_status = ${status}
    WHERE reference_id = ${referenceId}::uuid
  `;
};

/**
 * Delete every notification referencing a given entity. Used when a Super Like
 * request is retracted via undo.
 */
export const deleteNotificationsByReference = async (referenceId) => {
  await sql`DELETE FROM notifications WHERE reference_id = ${referenceId}::uuid`;
};

/**
 * Delete a notification.
 */
export const deleteNotification = async (notificationId, userId) => {
  const rows = await sql`
    UPDATE notifications SET deleted_at = NOW()
    WHERE id = ${notificationId} AND user_id = ${userId} AND deleted_at IS NULL
    RETURNING id
  `;
  return rows.length > 0;
};

/**
 * Get a single notification by ID (for ownership checks).
 * Returns the raw formatted object (not presented) for internal logic use.
 */
export const getNotificationById = async (notificationId, userId) => {
  const rows = await sql`
    SELECT * FROM notifications
    WHERE id = ${notificationId} AND user_id = ${userId}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return formatNotification(rows[0]);
};

// ─── Helpers ──────────────────────────────────────────

const formatNotification = (row) => ({
  id: row.id,
  userId: row.user_id,
  type: row.type,
  title: row.title,
  message: row.message,
  meta: row.meta,
  isRead: row.is_read,
  actionStatus: row.action_status,
  referenceId: row.reference_id,
  referenceType: row.reference_type,
  actorId: row.actor_id,
  createdAt: row.created_at,
  category: row.category ?? null,
  priority: row.priority ?? "normal",
  data: row.data ?? {},
  deepLink: row.deep_link ?? null,
  expiresAt: row.expires_at ?? null,
});
