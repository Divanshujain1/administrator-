import { test } from "node:test";
import assert from "node:assert/strict";
import { decideSwipeOutcome } from "./connectionRequest.logic.js";

const base = {
  alreadyConnected: false,
  targetRequestedMe: false,
  targetLikesMe: false,
  myExistingRequestStatus: null,
};

test("superlike with no prior request → new_request", () => {
  const { outcome } = decideSwipeOutcome({ ...base, direction: "superlike" });
  assert.equal(outcome, "new_request");
});

test("superlike after declined request → new_request (allows reopen)", () => {
  const { outcome } = decideSwipeOutcome({
    ...base,
    direction: "superlike",
    myExistingRequestStatus: "declined",
  });
  assert.equal(outcome, "new_request");
});

test("superlike while pending → new_request (service dedupes notifications)", () => {
  const { outcome } = decideSwipeOutcome({
    ...base,
    direction: "superlike",
    myExistingRequestStatus: "pending",
  });
  assert.equal(outcome, "new_request");
});

test("already connected → already_connected regardless of direction", () => {
  assert.equal(
    decideSwipeOutcome({ ...base, direction: "superlike", alreadyConnected: true }).outcome,
    "already_connected",
  );
  assert.equal(
    decideSwipeOutcome({ ...base, direction: "like", alreadyConnected: true }).outcome,
    "already_connected",
  );
});

test("ordinary like → recorded (no connection request)", () => {
  assert.equal(decideSwipeOutcome({ ...base, direction: "like" }).outcome, "recorded");
});

test("pass → recorded", () => {
  assert.equal(decideSwipeOutcome({ ...base, direction: "pass" }).outcome, "recorded");
});

test("like when target likes me → mutual_match", () => {
  assert.equal(
    decideSwipeOutcome({ ...base, direction: "like", targetLikesMe: true }).outcome,
    "mutual_match",
  );
});
