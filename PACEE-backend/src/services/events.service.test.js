import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasPaceeOrganizerPermission,
  isFutureEventStart,
  resolveEventOrganizerName,
} from "./events.service.js";

test("Pacee event permission recognizes only persisted operator roles", () => {
  assert.equal(hasPaceeOrganizerPermission("admin"), true);
  assert.equal(hasPaceeOrganizerPermission("organizer"), true);
  assert.equal(hasPaceeOrganizerPermission("user"), false);
  assert.equal(hasPaceeOrganizerPermission(undefined), false);
  assert.equal(hasPaceeOrganizerPermission("admin "), false);
});

test("ordinary organizers cannot select a platform event or impersonate PACEE", () => {
  assert.throws(
    () => resolveEventOrganizerName({ type: "pacee-organised-match", callerRole: "user", displayName: "Imposter" }),
    (error) => error.code === "FORBIDDEN",
  );
  assert.equal(
    resolveEventOrganizerName({ type: "community-tournament", callerRole: "user", displayName: "Trusted Name" }),
    "Trusted Name",
  );
  assert.equal(
    resolveEventOrganizerName({ type: "community-tournament", callerRole: "user", displayName: "PACEE Pune" }),
    "Event organiser",
  );
  assert.equal(
    resolveEventOrganizerName({ type: "community-tournament", callerRole: "user", displayName: "", organizerName: "PACEE" }),
    "Event organiser",
  );
  assert.equal(
    resolveEventOrganizerName({ type: "pacee-organised-match", callerRole: "admin", displayName: "Admin supplied" }),
    "PACEE",
  );
});

test("event start validation uses the Asia/Kolkata wall-clock offset", () => {
  const beforeStart = Date.parse("2026-11-01T02:29:00Z");
  const afterStart = Date.parse("2026-11-01T02:31:00Z");
  assert.equal(isFutureEventStart("2026-11-01", "08:00", beforeStart), true);
  assert.equal(isFutureEventStart("2026-11-01", "08:00", afterStart), false);
  assert.equal(isFutureEventStart("2026-02-30", "08:00", beforeStart), false);
});
