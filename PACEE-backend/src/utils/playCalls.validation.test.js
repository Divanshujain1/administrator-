import { test } from "node:test";
import assert from "node:assert/strict";
import { isPlayCallUuid, isSelfPlayCall, parsePlayCallSportId } from "./playCalls.validation.js";

test("Play Call API accepts valid UUIDs and rejects malformed identifiers", () => {
  assert.equal(isPlayCallUuid("a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11"), true);
  assert.equal(isPlayCallUuid("not-a-uuid"), false);
  assert.equal(isPlayCallUuid("a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a1z"), false);
  assert.equal(isPlayCallUuid(undefined), false);
});

test("Play Call sport IDs must be positive safe integers, not parseInt prefixes", () => {
  assert.equal(parsePlayCallSportId("12"), 12);
  assert.equal(parsePlayCallSportId(12), 12);
  assert.equal(parsePlayCallSportId("12abc"), null);
  assert.equal(parsePlayCallSportId("1.2"), null);
  assert.equal(parsePlayCallSportId("0"), null);
  assert.equal(parsePlayCallSportId(Number.MAX_SAFE_INTEGER + 1), null);
});

test("self Play Calls compare UUIDs without case-sensitive bypasses", () => {
  assert.equal(
    isSelfPlayCall("A0EEBC99-9C0B-4EF8-BB6D-6BB9BD380A11", "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11"),
    true,
  );
  assert.equal(isSelfPlayCall("user-a", "user-b"), false);
});
