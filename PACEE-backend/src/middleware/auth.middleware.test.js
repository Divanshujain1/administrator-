import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequireAuth } from "./auth.middleware.js";

const response = () => ({
  statusCode: null,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const request = { headers: { authorization: "Bearer valid-token" } };

test("a database outage after token verification returns 503, not 401", async () => {
  const res = response();
  const handler = createRequireAuth({
    verifyToken: async () => ({ uid: "firebase-user" }),
    findUserId: async () => { throw Object.assign(new Error("secret database URL"), { code: "53000" }); },
    logger: () => {},
  });
  let nextCalled = false;
  await handler({ ...request }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.body, { error: "Database unavailable" });
  assert.equal(nextCalled, false);
});

test("invalid Firebase token remains 401", async () => {
  const res = response();
  const handler = createRequireAuth({ verifyToken: async () => { throw new Error("bad token"); } });
  await handler({ ...request }, res, () => assert.fail("next should not run"));
  assert.equal(res.statusCode, 401);
});

test("a verified Firebase user missing from PACEE is rejected", async () => {
  const res = response();
  const handler = createRequireAuth({ verifyToken: async () => ({ uid: "firebase-user" }), findUserId: async () => null });
  await handler({ ...request }, res, () => assert.fail("next should not run"));
  assert.equal(res.statusCode, 403);
});
