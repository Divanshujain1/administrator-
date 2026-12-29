import { sql } from "../config/db.js";

export const defaultNotificationPreferences = Object.freeze({ matchUpdates: true, messages: true });

export const getNotificationPreferences = async (userId) => {
  const rows = await sql`SELECT match_updates, messages FROM user_notification_preferences WHERE user_id = ${userId}::uuid`;
  return rows.length ? { matchUpdates: rows[0].match_updates, messages: rows[0].messages } : { ...defaultNotificationPreferences };
};

export const saveNotificationPreferences = async (userId, preferences) => {
  const rows = await sql`
    INSERT INTO user_notification_preferences (user_id, match_updates, messages, updated_at)
    VALUES (${userId}::uuid, ${preferences.matchUpdates}, ${preferences.messages}, NOW())
    ON CONFLICT (user_id) DO UPDATE SET match_updates = EXCLUDED.match_updates, messages = EXCLUDED.messages, updated_at = NOW()
    RETURNING match_updates, messages
  `;
  return { matchUpdates: rows[0].match_updates, messages: rows[0].messages };
};

export const isPreferenceEnabled = (preferences, category) =>
  category === "match" || category === "reminder" ? preferences.matchUpdates : category === "messages" ? preferences.messages : true;
