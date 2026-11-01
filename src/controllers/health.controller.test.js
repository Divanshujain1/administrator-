import { test } from "node:test";
import assert from "node:assert/strict";
import { createHealthHandler } from "./health.controller.js";

const response = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("health handler returns ready status and database latency on success", async () => {
  let time = 1000;
  const handler = createHealthHandler({
    checkDatabase: async () => [],
    uptime: () => 42.8,
    now: () => (time += 5),
  });
  const res = response();

  await handler({ id: "health-success" }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.readiness.status, "ready");
  assert.deepEqual(res.body.database, { status: "connected", latencyMs: 5 });
  assert.equal(res.body.liveness.uptime, "42s");
});

test("health handler hides database exception details and logs only safe diagnostics", async () => {
  const logs = [];
  const handler = createHealthHandler({
    checkDatabase: async () => {
      const error = new Error("postgres://private-user:private-password@db.internal/pacee");
      error.code = "ECONNREFUSED";
      throw error;
    },
    logger: (...args) => logs.push(args),
    now: () => 2000,
  });
  const res = response();

  await handler({ id: "health-failure" }, res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.readiness.status, "not_ready");
  assert.deepEqual(res.body.database, {
    status: "disconnected",
    error: "Database unavailable",
  });
  assert.equal(JSON.stringify(res.body).includes("private-password"), false);
  assert.equal(JSON.stringify(logs).includes("private-password"), false);
  assert.equal(JSON.stringify(logs).includes("db.internal"), false);
  assert.equal(logs[0][1].code, "ECONNREFUSED");
});
