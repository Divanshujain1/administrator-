import test from "node:test";
import assert from "node:assert/strict";
import { defaultNotificationPreferences, isPreferenceEnabled } from "./notificationPreferences.service.js";

test("notification preferences default to enabled and only gate their own categories", () => {
  assert.deepEqual(defaultNotificationPreferences, { matchUpdates: true, messages: true });
  assert.equal(isPreferenceEnabled({ matchUpdates: false, messages: true }, "match"), false);
  assert.equal(isPreferenceEnabled({ matchUpdates: false, messages: true }, "reminder"), false);
  assert.equal(isPreferenceEnabled({ matchUpdates: true, messages: false }, "messages"), false);
  assert.equal(isPreferenceEnabled({ matchUpdates: false, messages: false }, "payment"), true);
});
