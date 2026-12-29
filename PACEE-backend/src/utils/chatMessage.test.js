import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAT_MESSAGE_MAX_LENGTH, validateChatMessageContent } from "./chatMessage.js";
import { readFileSync } from "node:fs";

const serviceSource = readFileSync(new URL("../services/chat.service.js", import.meta.url), "utf8");
const controllerSource = readFileSync(new URL("../controllers/chat.controller.js", import.meta.url), "utf8");
const chatServiceSource = readFileSync(new URL("../services/chat.service.js", import.meta.url), "utf8");

test("chat message validation trims content and enforces the composer limit", () => {
  assert.equal(validateChatMessageContent("  hello  "), "hello");
  assert.equal(validateChatMessageContent("x".repeat(CHAT_MESSAGE_MAX_LENGTH)).length, CHAT_MESSAGE_MAX_LENGTH);
  assert.throws(() => validateChatMessageContent(" \n "), { message: "INVALID_MESSAGE_CONTENT" });
  assert.throws(() => validateChatMessageContent("x".repeat(CHAT_MESSAGE_MAX_LENGTH + 1)), { message: "MESSAGE_TOO_LONG" });
  assert.throws(() => validateChatMessageContent({ text: "hello" }), { message: "INVALID_MESSAGE_CONTENT" });
});

test("read receipts are written only for current conversation participants", () => {
  const readMethod = serviceSource.slice(serviceSource.indexOf("export const markConversationRead"), serviceSource.indexOf("// ─── Connection search"));
  assert.match(readMethod, /WHERE EXISTS \([\s\S]*?FROM conversation_participants[\s\S]*?user_id = \$\{userId\}::uuid/);
  assert.match(readMethod, /RETURNING conversation_id/);
  assert.match(controllerSource, /if \(!marked\) return res\.status\(403\)/);
});

test("new DM creation checks the existing connection relationship but reuses existing DMs", () => {
  const createController = controllerSource.slice(
    controllerSource.indexOf("export const getOrCreateConversation"),
    controllerSource.indexOf("export const listConversations"),
  );
  assert.match(chatServiceSource, /export const areUsersConnected[\s\S]*?FROM player_connections[\s\S]*?user2_id/);
  assert.match(createController, /findDmConversation\(userId, recipientId\)/);
  assert.match(createController, /if \(!\(await areUsersConnected\(userId, recipientId\)\)\)/);
});
