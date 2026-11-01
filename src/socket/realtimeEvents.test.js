import { test } from "node:test";
import assert from "node:assert/strict";
import { emitMatchChanged, emitPlayCallChanged, getPlayCallRealtimeAudience } from "./realtimeEvents.js";

test("Play Call changes reach only the authenticated actor and service-resolved counterpart", () => {
  const emitted = [];
  const io = { to: (room) => ({ emit: (event, payload) => emitted.push({ room, event, payload }) }) };
  const playCall = { id: "call-1", status: "accepted", sender: { id: "recipient-user" } };

  assert.deepEqual(getPlayCallRealtimeAudience("actor-user", playCall), ["actor-user", "recipient-user"]);
  assert.equal(emitPlayCallChanged(io, "actor-user", playCall), true);
  assert.deepEqual(emitted.map((item) => item.room), ["user:actor-user", "user:recipient-user"]);
  assert.deepEqual(emitted[0].payload, { playCallId: "call-1", status: "accepted" });
  assert.equal(emitPlayCallChanged(io, "actor-user", { ...playCall, status: "private-data" }), false);
});

test("match updates are published to authorized match room and explicitly targeted users", () => {
  const emitted = [];
  const io = {
    to: (room) => ({
      to: (nextRoom) => ({
        emit: (event, payload) => emitted.push({ rooms: [room, nextRoom], event, payload }),
      }),
      emit: (event, payload) => emitted.push({ rooms: [room], event, payload }),
    }),
  };
  assert.equal(emitMatchChanged(io, "match-1", "roster", ["requester-1"]), true);
  assert.deepEqual(emitted[0].rooms, ["match:match-1", "user:requester-1"]);
  assert.deepEqual(emitted[0].payload, { matchId: "match-1", changeType: "roster" });
});
