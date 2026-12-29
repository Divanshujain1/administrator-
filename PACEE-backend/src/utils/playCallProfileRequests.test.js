import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlayCallProfileRequests } from "./playCallProfileRequests.js";

test("Play Call profile requests deduplicate repeated user and sport contexts", () => {
  const viewerId = "viewer";
  const rows = [
    { sender_id: viewerId, recipient_id: "player-a", sport_id: 1 },
    { sender_id: viewerId, recipient_id: "player-a", sport_id: 1 },
    { sender_id: "player-b", recipient_id: viewerId, sport_id: 2 },
  ];
  assert.deepEqual(buildPlayCallProfileRequests(rows, viewerId), [
    { userId: "player-a", sportId: 1 },
    { userId: "player-b", sportId: 2 },
  ]);
});
