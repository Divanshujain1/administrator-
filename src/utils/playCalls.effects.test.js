import { test } from "node:test";
import assert from "node:assert/strict";
import { runPlayCallSideEffectSafely } from "./playCalls.effects.js";

test("Play Call side effects cannot turn a completed action into a failed response", async () => {
  let reported = false;
  const succeeded = await runPlayCallSideEffectSafely(
    async () => { throw new Error("notification unavailable"); },
    () => { reported = true; },
  );
  assert.equal(succeeded, false);
  assert.equal(reported, true);
  assert.equal(await runPlayCallSideEffectSafely(async () => {}), true);
});
