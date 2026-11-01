import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { registerChatHandlers } from "./chat.handler.js";

test("chat messages and typing events are rate limited per authenticated user", async () => {
  const listeners = new Map();
  const emittedErrors = [];
  const typingEvents = [];
  const userId = `socket-test-${crypto.randomUUID()}`;
  let savedMessages = 0;
  let participantChecks = 0;
  const socket = {
    userId,
    on: (event, listener) => listeners.set(event, listener),
    emit: (event, payload) => emittedErrors.push({ event, payload }),
    to: (room) => ({ emit: (event) => typingEvents.push({ room, event }) }),
  };

  registerChatHandlers({ to: () => ({ emit: () => {} }) }, socket, {
    saveMessage: async () => {
      savedMessages += 1;
      return { message: { id: `message-${savedMessages}` }, participantIds: [] };
    },
    isParticipant: async () => {
      participantChecks += 1;
      return true;
    },
  });

  const sendMessage = listeners.get("send_message");
  const conversationId = "11111111-1111-4111-8111-111111111111";
  for (let index = 0; index < 20; index += 1) {
    await sendMessage({ conversationId, content: "hello" });
  }
  let messageLimitResponse;
  await sendMessage({ conversationId, content: "hello" }, (result) => {
    messageLimitResponse = result;
  });
  assert.equal(savedMessages, 20);
  assert.match(messageLimitResponse.error, /Too many chat events/);

  const typingStart = listeners.get("typing_start");
  const typingStop = listeners.get("typing_stop");
  for (let index = 0; index < 10; index += 1) {
    await typingStart({ conversationId });
    await typingStop({ conversationId });
  }
  await typingStart({ conversationId });
  assert.equal(participantChecks, 20);
  assert.equal(typingEvents.length, 20);
  assert.ok(emittedErrors.some(({ payload }) => /Too many chat events/.test(payload.error)));
});

test("conversation room joins validate payloads and reject non-members", async () => {
  const listeners = new Map();
  const joined = [];
  let member = false;
  const socket = {
    userId: `socket-test-${crypto.randomUUID()}`,
    on: (event, listener) => listeners.set(event, listener),
    emit: () => {},
    join: (room) => joined.push(room),
    leave: (room) => joined.push(`left:${room}`),
  };
  registerChatHandlers({}, socket, {
    saveMessage: async () => null,
    isParticipant: async () => member,
  });

  let invalid;
  await listeners.get("join_conversation")({}, (result) => { invalid = result; });
  assert.deepEqual(invalid, { error: "Invalid conversation" });

  const conversationId = "11111111-1111-4111-8111-111111111111";
  let denied;
  await listeners.get("join_conversation")({ conversationId }, (result) => { denied = result; });
  assert.deepEqual(denied, { error: "Not a participant" });
  assert.deepEqual(joined, []);

  member = true;
  let allowed;
  await listeners.get("join_conversation")({ conversationId }, (result) => { allowed = result; });
  assert.deepEqual(allowed, { success: true });
  assert.deepEqual(joined, [`conv:${conversationId}`]);
  listeners.get("leave_conversation")({ conversationId });
  assert.deepEqual(joined, [`conv:${conversationId}`, `left:conv:${conversationId}`]);
});
