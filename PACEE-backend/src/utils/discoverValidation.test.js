import { test } from "node:test";
import assert from "node:assert/strict";
import { validateSwipeInput, validateSwipeTarget } from "./discoverValidation.js";

test("swipe validators reject malformed IDs, self-swipes, and invalid directions", () => {
  const userId = "dddd0001-0000-0000-0000-000000000001";
  assert.equal(validateSwipeTarget(userId, "bad-id"), "A valid swipeeId is required");
  assert.equal(validateSwipeTarget(userId, userId.toUpperCase()), "You can't swipe yourself");
  assert.equal(validateSwipeInput(userId, "dddd0002-0000-0000-0000-000000000002", "maybe"), "direction must be one of: like, pass, superlike");
  assert.equal(validateSwipeInput(userId, "dddd0002-0000-0000-0000-000000000002", "pass"), null);
});
