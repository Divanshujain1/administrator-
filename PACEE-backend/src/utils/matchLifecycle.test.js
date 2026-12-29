import { test } from "node:test";
import assert from "node:assert/strict";
import { assertMatchCanBeEdited, assertMatchCapacity, assertMatchPriceChangeAllowed } from "./matchLifecycle.js";

test("editing is limited to future open or full matches", () => {
  assert.doesNotThrow(() => assertMatchCanBeEdited({ status: "open", hasStarted: false }));
  assert.doesNotThrow(() => assertMatchCanBeEdited({ status: "full", hasStarted: false }));
  assert.throws(() => assertMatchCanBeEdited({ status: "cancelled", hasStarted: false }), /MATCH_NOT_EDITABLE/);
  assert.throws(() => assertMatchCanBeEdited({ status: "completed", hasStarted: true }), /MATCH_NOT_EDITABLE/);
  assert.throws(() => assertMatchCanBeEdited({ status: "open", hasStarted: true }), /MATCH_ALREADY_STARTED/);
});

test("capacity remains positive integer and cannot remove confirmed participants", () => {
  assert.equal(assertMatchCapacity("5", 3), 5);
  assert.throws(() => assertMatchCapacity(0, 0), /INVALID_MAX_PLAYERS/);
  assert.throws(() => assertMatchCapacity(2.5, 0), /INVALID_MAX_PLAYERS/);
  assert.throws(() => assertMatchCapacity(2, 3), /CAPACITY_BELOW_CURRENT_ROSTER/);
});

test("deposit changes are blocked while requests or payments preserve the agreed price", () => {
  assert.doesNotThrow(() => assertMatchPriceChangeAllowed({ hasActivePayment: false, hasActiveJoinRequest: false }));
  assert.throws(() => assertMatchPriceChangeAllowed({ hasActivePayment: true, hasActiveJoinRequest: false }), /MATCH_PRICE_LOCKED/);
  assert.throws(() => assertMatchPriceChangeAllowed({ hasActivePayment: false, hasActiveJoinRequest: true }), /MATCH_PRICE_LOCKED/);
});
