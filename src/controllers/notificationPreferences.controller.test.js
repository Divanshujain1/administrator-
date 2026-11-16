import test from "node:test";
import assert from "node:assert/strict";
import { putPreferences } from "./notificationPreferences.controller.js";

const invoke = async (body) => {
  const response = { statusCode: 200, payload: null };
  const res = {
    status(code) { response.statusCode = code; return this; },
    json(payload) { response.payload = payload; return payload; },
  };
  await putPreferences({ body, userId: "authenticated-user" }, res);
  return response;
};

test("PUT preferences rejects missing and non-boolean settings before persistence", async () => {
  assert.deepEqual(await invoke({ matchUpdates: true }), {
    statusCode: 400,
    payload: { error: "matchUpdates and messages must be boolean" },
  });
  assert.deepEqual(await invoke({ matchUpdates: "false", messages: true }), {
    statusCode: 400,
    payload: { error: "matchUpdates and messages must be boolean" },
  });
});
