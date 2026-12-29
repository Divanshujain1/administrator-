import { test } from "node:test";
import assert from "node:assert/strict";
import { registerMatchHandlers } from "./match.handler.js";

test("match room subscriptions join only after authorization succeeds", async () => {
  const listeners = new Map();
  const joined = [];
  const left = [];
  const socket = {
    userId: "authenticated-user",
    on: (event, listener) => listeners.set(event, listener),
    join: (room) => joined.push(room),
    leave: (room) => left.push(room),
  };
  registerMatchHandlers({}, socket, {
    canAccessMatch: async (matchId, userId) =>
      matchId === "11111111-1111-4111-8111-111111111111" && userId === "authenticated-user",
  });

  const allowedResult = await new Promise((resolve) =>
    listeners.get("match:subscribe")("11111111-1111-4111-8111-111111111111", resolve),
  );
  assert.deepEqual(allowedResult, { success: true });
  assert.deepEqual(joined, ["match:11111111-1111-4111-8111-111111111111"]);

  const deniedResult = await new Promise((resolve) =>
    listeners.get("match:subscribe")("22222222-2222-4222-8222-222222222222", resolve),
  );
  assert.deepEqual(deniedResult, { error: "Not authorized for this match" });
  assert.equal(joined.length, 1);

  listeners.get("match:unsubscribe")("11111111-1111-4111-8111-111111111111");
  assert.deepEqual(left, ["match:11111111-1111-4111-8111-111111111111"]);
});

test("match room subscriptions reject malformed identifiers before authorization lookup", async () => {
  const listeners = new Map();
  let authorizationChecks = 0;
  const socket = {
    userId: "authenticated-user",
    on: (event, listener) => listeners.set(event, listener),
    join: () => assert.fail("malformed match id must not join a room"),
  };
  registerMatchHandlers({}, socket, {
    canAccessMatch: async () => { authorizationChecks += 1; return true; },
  });
  const result = await new Promise((resolve) => listeners.get("match:subscribe")("not-a-match-id", resolve));
  assert.deepEqual(result, { error: "Not authorized for this match" });
  assert.equal(authorizationChecks, 0);
});
