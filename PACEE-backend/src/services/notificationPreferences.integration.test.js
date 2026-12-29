import test, { before, after } from "node:test";
import assert from "node:assert/strict";

const dbUrl = process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";
process.env.DATABASE_URL = dbUrl;
let sql;
let getNotificationPreferences;
let saveNotificationPreferences;
let notify;
let dbReachable = true;
try {
  ({ sql } = await import("../config/db.js"));
  await sql`SELECT 1`;
  ({ getNotificationPreferences, saveNotificationPreferences } = await import("./notificationPreferences.service.js"));
  ({ notify } = await import("./notifications.service.js"));
} catch { dbReachable = false; }

const ownerA = "f1000000-0000-4000-8000-000000000001";
const ownerB = "f1000000-0000-4000-8000-000000000002";
const userIds = [ownerA, ownerB];

before(async () => {
  if (!dbReachable) return;
  await sql`DELETE FROM notification_outbox WHERE recipient_id = ANY(${userIds}::uuid[])`;
  await sql`DELETE FROM user_notification_preferences WHERE user_id = ANY(${userIds}::uuid[])`;
  await sql`DELETE FROM users WHERE id = ANY(${userIds}::uuid[])`;
  await sql`INSERT INTO users (id, firebase_uid, email) VALUES (${ownerA}, 'prefs-test-a', 'prefs-a@test.invalid'), (${ownerB}, 'prefs-test-b', 'prefs-b@test.invalid')`;
});

after(async () => {
  if (!dbReachable) return;
  await sql`DELETE FROM notification_outbox WHERE recipient_id = ANY(${userIds}::uuid[])`;
  await sql`DELETE FROM user_notification_preferences WHERE user_id = ANY(${userIds}::uuid[])`;
  await sql`DELETE FROM users WHERE id = ANY(${userIds}::uuid[])`;
  if (sql.end) await sql.end();
});

test("preferences persist per account, suppress disabled categories, and allow enabled categories into the outbox", { skip: !dbReachable && "test database unavailable" }, async () => {
  assert.deepEqual(await getNotificationPreferences(ownerA), { matchUpdates: true, messages: true });
  await saveNotificationPreferences(ownerA, { matchUpdates: false, messages: false });
  assert.deepEqual(await getNotificationPreferences(ownerA), { matchUpdates: false, messages: false });
  assert.deepEqual(await getNotificationPreferences(ownerB), { matchUpdates: true, messages: true });

  await notify({ userId: ownerA, type: "match_updated", data: { matchId: ownerA }, dedupeKey: "prefs-test-match" });
  await notify({ userId: ownerA, type: "match_reminder_18h", data: { matchId: ownerA }, dedupeKey: "prefs-test-reminder" });
  await notify({ userId: ownerA, type: "message_received", data: { conversationId: ownerA }, dedupeKey: "prefs-test-message" });
  await notify({ userId: ownerA, type: "deposit_refunded", data: { matchId: ownerA }, dedupeKey: "prefs-test-payment" });
  await notify({ userId: ownerB, type: "match_updated", data: { matchId: ownerB }, dedupeKey: "prefs-test-owner-b-match" });
  await notify({ userId: ownerB, type: "message_received", data: { conversationId: ownerB }, dedupeKey: "prefs-test-owner-b-message" });
  let queued = await sql`SELECT type FROM notification_outbox WHERE recipient_id = ${ownerA} AND dedupe_key LIKE 'prefs-test-%' ORDER BY type`;
  assert.deepEqual(queued.map((row) => row.type), ["deposit_refunded"]);
  queued = await sql`SELECT type FROM notification_outbox WHERE recipient_id = ${ownerB} AND dedupe_key LIKE 'prefs-test-owner-b-%' ORDER BY type`;
  assert.deepEqual(queued.map((row) => row.type), ["match_updated", "message_received"]);

  await saveNotificationPreferences(ownerA, { matchUpdates: true, messages: true });
  await notify({ userId: ownerA, type: "match_updated", data: { matchId: ownerA }, dedupeKey: "prefs-test-match-on" });
  await notify({ userId: ownerA, type: "message_received", data: { conversationId: ownerA }, dedupeKey: "prefs-test-message-on" });
  queued = await sql`SELECT type FROM notification_outbox WHERE recipient_id = ${ownerA} AND dedupe_key IN ('prefs-test-match-on', 'prefs-test-message-on') ORDER BY type`;
  assert.deepEqual(queued.map((row) => row.type), ["match_updated", "message_received"]);
});
