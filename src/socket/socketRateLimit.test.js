import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { allowSocketEvent } from "./socketRateLimit.js";

test("socket event limits are per key and reset at the fixed-window boundary", () => {
  const key = `test-user:${crypto.randomUUID()}`;
  assert.equal(allowSocketEvent(key, 2, 1000, 5000), true);
  assert.equal(allowSocketEvent(key, 2, 1000, 5001), true);
  assert.equal(allowSocketEvent(key, 2, 1000, 5002), false);
  assert.equal(allowSocketEvent(`${key}:typing`, 2, 1000, 5002), true);
  assert.equal(allowSocketEvent(key, 2, 1000, 6000), true);
});
