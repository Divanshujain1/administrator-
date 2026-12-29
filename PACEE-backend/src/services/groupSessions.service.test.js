import { test, before, after } from "node:test";
import assert from "node:assert/strict";

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";
process.env.DATABASE_URL = TEST_DATABASE_URL;

let sql;
let dbReachable = true;
let createGroupRecurringSession;
let listGroupSessionOccurrences;
let setGroupSessionRsvp;
let cancelGroupSessionOccurrence;
let isValidSessionDate;

try {
  ({ sql } = await import("../config/db.js"));
  await sql`SELECT 1`;
  ({ createGroupRecurringSession, listGroupSessionOccurrences, setGroupSessionRsvp,
    cancelGroupSessionOccurrence, isValidSessionDate } = await import("./groupSessions.service.js"));
} catch {
  dbReachable = false;
  ({ isValidSessionDate } = await import("./groupSessions.service.js"));
}

const adminId = "77777777-7777-4777-8777-777777777771";
const memberId = "77777777-7777-4777-8777-777777777772";
const outsiderId = "77777777-7777-4777-8777-777777777773";
const groupId = "77777777-7777-4777-8777-777777777774";
let sessionDate;
let sessionId;

test("accepts only real ISO calendar dates", () => {
  assert.equal(isValidSessionDate("2026-11-02"), true);
  assert.equal(isValidSessionDate("2026-02-30"), false);
  assert.equal(isValidSessionDate("02-11-2026"), false);
});

const cleanup = async () => {
  await sql`DELETE FROM group_session_cancellations WHERE session_id IN (SELECT id FROM group_recurring_sessions WHERE group_id = ${groupId}::uuid)`;
  await sql`DELETE FROM group_session_rsvps WHERE session_id IN (SELECT id FROM group_recurring_sessions WHERE group_id = ${groupId}::uuid)`;
  await sql`DELETE FROM group_recurring_sessions WHERE group_id = ${groupId}::uuid`;
  await sql`DELETE FROM groups WHERE id = ${groupId}::uuid`;
  await sql`DELETE FROM users WHERE id = ANY(${[adminId, memberId, outsiderId]}::uuid[])`;
};

before(async () => {
  if (!dbReachable) return;
  await cleanup();
  for (const [id, uid] of [[adminId, "test-group-session-admin"], [memberId, "test-group-session-member"], [outsiderId, "test-group-session-outsider"]]) {
    await sql`INSERT INTO users (id, firebase_uid, display_name) VALUES (${id}::uuid, ${uid}, ${uid})`;
  }
  await sql`INSERT INTO groups (id, name, creator_id) VALUES (${groupId}::uuid, 'Session test group', ${adminId}::uuid)`;
  await sql`INSERT INTO group_members (group_id, user_id, role) VALUES
    (${groupId}::uuid, ${adminId}::uuid, 'admin'), (${groupId}::uuid, ${memberId}::uuid, 'member')`;
  const next = new Date();
  next.setUTCDate(next.getUTCDate() + 1);
  sessionDate = next.toISOString().slice(0, 10);
});

after(async () => { if (dbReachable) await cleanup(); });

test("group members can change per-occurrence RSVPs, and admins can cancel occurrences", {
  skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first",
}, async () => {
  const startsOn = sessionDate;
  const weekday = new Date(`${startsOn}T00:00:00Z`).getUTCDay();
  const created = await createGroupRecurringSession(groupId, adminId, {
    dayOfWeek: weekday, startTime: "18:00", endTime: "19:00", startsOn,
  });
  sessionId = created.session.id;
  const occurrence = (await listGroupSessionOccurrences(groupId, memberId)).occurrences.find((item) => item.sessionDate === startsOn);
  assert.ok(occurrence);
  assert.equal(occurrence.myRsvp, null);

  await setGroupSessionRsvp(groupId, sessionId, memberId, startsOn, "yes");
  await setGroupSessionRsvp(groupId, sessionId, memberId, startsOn, "maybe");
  const changed = (await listGroupSessionOccurrences(groupId, memberId)).occurrences.find((item) => item.sessionDate === startsOn);
  assert.equal(changed.myRsvp, "maybe");
  assert.equal(changed.rsvpCounts.yes, 0);
  assert.equal(changed.rsvpCounts.maybe, 1);

  await assert.rejects(() => setGroupSessionRsvp(groupId, sessionId, outsiderId, startsOn, "yes"), /GROUP_MEMBERSHIP_REQUIRED/);
  await cancelGroupSessionOccurrence(groupId, sessionId, adminId, startsOn);
  await assert.rejects(() => setGroupSessionRsvp(groupId, sessionId, memberId, startsOn, "no"), /SESSION_OCCURRENCE_NOT_AVAILABLE/);
});
