import { test } from "node:test";
import assert from "node:assert/strict";

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";
process.env.DATABASE_URL = TEST_DATABASE_URL;

let sql;
let createEvent;
let registerForEvent;
let dbReachable = true;

try {
  ({ sql } = await import("../config/db.js"));
  await sql`SELECT 1`;
  ({ createEvent, registerForEvent } = await import("./events.service.js"));
} catch {
  dbReachable = false;
}

const organizer = "eeee7101-0000-0000-0000-000000000001";
const player = "eeee7102-0000-0000-0000-000000000002";
const anotherPlayer = "eeee7103-0000-0000-0000-000000000003";
const userIds = [organizer, player, anotherPlayer];

const cleanup = async () => {
  await sql`DELETE FROM events WHERE organizer_id = ANY(${userIds}::uuid[])`;
  await sql`DELETE FROM users WHERE id = ANY(${userIds}::uuid[])`;
};

const futureDate = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 30);
  return date.toISOString().slice(0, 10);
};

const makeEvent = (title, fee, capacity = 10) => createEvent(organizer, {
  title,
  type: "community-tournament",
  sport: "Badminton",
  city: "Pune",
  venue: "Test venue",
  date: futureDate(),
  startTime: "10:00",
  endTime: "11:00",
  capacity,
  fee,
  visibility: "public",
});

const details = {
  fullName: "Test Player",
  phone: "+919876543210",
  consentAccepted: true,
};

test("event registration persists free and paid states, validates details, and prevents duplicates/full capacity", async (t) => {
  if (!dbReachable) return t.skip("isolated test DB not reachable");
  await cleanup();
  try {
    for (const id of userIds) {
      await sql`INSERT INTO users (id, firebase_uid, display_name) VALUES (${id}, ${`fb-${id}`}, 'Registration Test')`;
    }

    const freeEvent = await makeEvent("Free registration integration", 0);
    const freeRegistration = await registerForEvent(player, freeEvent.id, "player", details);
    assert.equal(freeRegistration.event.myRole, "player");
    assert.equal(freeRegistration.event.myPaymentStatus, "not_required");
    const [freeRegistrationRow] = await sql`
      SELECT id, payment_status FROM event_registrations
      WHERE event_id = ${freeEvent.id}::uuid AND user_id = ${player}::uuid AND cancelled_at IS NULL
    `;
    assert.equal(freeRegistrationRow.payment_status, "not_required");
    const freePayments = await sql`
      SELECT id FROM event_payments WHERE registration_id = ${freeRegistrationRow.id}::uuid
    `;
    assert.equal(freePayments.length, 0);
    await assert.rejects(
      () => registerForEvent(player, freeEvent.id, "player", details),
      (error) => error.code === "ALREADY_REGISTERED",
    );

    const paidEvent = await makeEvent("Paid registration integration", 250.25);
    const paidRegistration = await registerForEvent(player, paidEvent.id, "player", details);
    assert.equal(paidRegistration.event.myPaymentStatus, "pending");
    assert.equal(paidRegistration.event.fee, 250.25);

    await assert.rejects(
      () => registerForEvent(anotherPlayer, "eeee7199-0000-0000-0000-000000000099", "player", details),
      (error) => error.code === "EVENT_NOT_FOUND",
    );
    await assert.rejects(
      () => registerForEvent(anotherPlayer, "not-a-uuid", "player", details),
    );
    await assert.rejects(
      () => registerForEvent(anotherPlayer, paidEvent.id, "player", { ...details, consentAccepted: false }),
      (error) => error.code === "VALIDATION",
    );

    const fullEvent = await makeEvent("Full registration integration", 0, 1);
    await registerForEvent(player, fullEvent.id, "player", details);
    await assert.rejects(
      () => registerForEvent(anotherPlayer, fullEvent.id, "player", details),
      (error) => error.code === "EVENT_FULL",
    );

    const rollbackEvent = await makeEvent("Registration rollback integration", 0, 1);
    const missingUser = "eeee7198-0000-0000-0000-000000000098";
    await assert.rejects(() => registerForEvent(missingUser, rollbackEvent.id, "player", details));
    const rollbackRows = await sql`
      SELECT id FROM event_registrations
      WHERE event_id = ${rollbackEvent.id}::uuid AND user_id = ${missingUser}::uuid
    `;
    assert.equal(rollbackRows.length, 0);
    const [rollbackEventState] = await sql`SELECT status FROM events WHERE id = ${rollbackEvent.id}::uuid`;
    assert.equal(rollbackEventState.status, "open");

    const concurrentEvent = await makeEvent("Concurrent registration integration", 0);
    const results = await Promise.allSettled([
      registerForEvent(player, concurrentEvent.id, "player", details),
      registerForEvent(player, concurrentEvent.id, "player", details),
    ]);
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(results.filter((result) => result.status === "rejected").length, 1);
    const activeRows = await sql`
      SELECT id FROM event_registrations
      WHERE event_id = ${concurrentEvent.id}::uuid AND user_id = ${player}::uuid AND cancelled_at IS NULL
    `;
    assert.equal(activeRows.length, 1);
  } finally {
    await cleanup();
  }
});
