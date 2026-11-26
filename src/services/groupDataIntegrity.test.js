import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readFrontendSource } from "./frontendSource.test-helper.js";
import { normalizeGroupSessionSchedule, sameGroupSessionSchedule } from "./groupSessions.service.js";

const migration = readFileSync(
  new URL("../../scripts/migrations/046_group_and_session_history_guards.sql", import.meta.url),
  "utf8",
);
const sessionsService = readFileSync(new URL("./groupSessions.service.js", import.meta.url), "utf8");

test("group schedule normalization makes blank locations equivalent to no location", () => {
  assert.deepEqual(
    normalizeGroupSessionSchedule({
      dayOfWeek: 2,
      startTime: "18:00:00",
      endTime: "19:00:00",
      locationText: "   ",
      startsOn: "2026-11-03",
    }),
    {
      dayOfWeek: 2,
      startTime: "18:00:00",
      endTime: "19:00:00",
      locationText: null,
      startsOn: "2026-11-03",
      endsOn: null,
    },
  );
});

test("only identical schedules across all requested fields compare as duplicates", () => {
  const schedule = {
    dayOfWeek: 2,
    startTime: "18:00",
    endTime: "19:00",
    locationText: " Court A ",
    startsOn: "2026-11-03",
    endsOn: "2026-12-29",
  };
  assert.equal(sameGroupSessionSchedule(schedule, { ...schedule, locationText: "Court A" }), true);
  assert.equal(sameGroupSessionSchedule(schedule, { ...schedule, startTime: "18:00:00", endTime: "19:00:00" }), true);
  for (const changed of [
    { dayOfWeek: 3 },
    { startTime: "18:30" },
    { endTime: "19:30" },
    { locationText: "Court B" },
    { startsOn: "2026-11-10" },
    { endsOn: "2027-01-05" },
  ]) {
    assert.equal(sameGroupSessionSchedule(schedule, { ...schedule, ...changed }), false);
  }
});

test("database guards preserve merged groups and reject new duplicate schedules without deleting existing rows", () => {
  assert.match(migration, /FOREIGN KEY \(merged_into_group_id\)[\s\S]*?ON DELETE RESTRICT/i);
  assert.match(migration, /BEFORE DELETE ON groups/i);
  assert.match(migration, /OLD\.merged_into_group_id IS NOT NULL/i);
  assert.match(migration, /pg_advisory_xact_lock/);
  for (const column of ["day_of_week", "start_time", "end_time", "location_text", "starts_on", "ends_on"]) {
    assert.match(migration, new RegExp(`existing\\.${column}`));
  }
  assert.doesNotMatch(migration, /DELETE\s+FROM\s+group_recurring_sessions/i);
});

test("schedule updates retire the old row and insert a new version; history is queried from stored RSVP and cancellation dates", () => {
  assert.match(sessionsService, /WITH retired AS \([\s\S]*?SET is_active = FALSE[\s\S]*?INSERT INTO group_recurring_sessions/i);
  assert.match(sessionsService, /SELECT session_id, session_date FROM group_session_rsvps[\s\S]*?UNION[\s\S]*?SELECT session_id, session_date FROM group_session_cancellations/i);
  assert.match(sessionsService, /occurrence\.session_date <[\s\S]*?OR NOT s\.is_active/i);
  assert.doesNotMatch(sessionsService, /UPDATE group_recurring_sessions SET day_of_week =/i);
  const sessionsPanel = readFrontendSource("src/app/groups/[groupId]/GroupSessionsPanel.tsx");
  if (sessionsPanel) {
    assert.match(sessionsPanel, /session\.historical/);
    assert.match(sessionsPanel, /!item\.historical/);
  }
});
