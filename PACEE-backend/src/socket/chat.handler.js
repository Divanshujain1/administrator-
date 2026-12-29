import { saveMessageIfParticipant, isConversationParticipant } from "../services/chat.service.js";
import { validateChatMessageContent } from "../utils/chatMessage.js";
import { allowSocketEvent } from "./socketRateLimit.js";
import { isSocketUuid } from "./socketPayload.js";

const MESSAGE_RATE = { limit: 20, windowMs: 10_000 };
const TYPING_RATE = { limit: 20, windowMs: 10_000 };

const rejectRateLimitedEvent = (socket, callback) => {
  const response = { error: "Too many chat events. Please slow down." };
  if (typeof callback === "function") callback(response);
  socket.emit("error", response);
};

export const registerChatHandlers = (
  io,
  socket,
  {
    saveMessage = saveMessageIfParticipant,
    isParticipant = isConversationParticipant,
  } = {},
) => {
  const { userId } = socket;

  // ── Send message ────────────────────────────────────────────────────────────
  socket.on("send_message", async ({ conversationId, content } = {}, callback) => {
    if (!allowSocketEvent(`${userId}:send_message`, MESSAGE_RATE.limit, MESSAGE_RATE.windowMs)) {
      return rejectRateLimitedEvent(socket, callback);
    }
    if (!isSocketUuid(conversationId)) {
      if (typeof callback === "function")
        callback({ error: "conversationId and content are required" });
      return socket.emit("error", { error: "conversationId and content are required" });
    }
    let normalizedContent;
    try {
      normalizedContent = validateChatMessageContent(content);
    } catch (validationError) {
      const message = validationError.message === "MESSAGE_TOO_LONG"
        ? "Messages must be 4000 characters or fewer"
        : "conversationId and content are required";
      if (typeof callback === "function") callback({ error: message });
      return socket.emit("error", { error: message });
    }
    try {
      const result = await saveMessage(conversationId, userId, normalizedContent);
      if (!result) {
        if (typeof callback === "function") callback({ error: "Not a participant" });
        return socket.emit("error", { error: "Not a participant" });
      }

      if (typeof callback === "function") callback({ success: true, message: result.message });

      for (const participantId of result.participantIds) {
        io.to(`user:${participantId}`).emit("new_message", result.message);
      }
    } catch (err) {
      console.error("send_message error:", err);
      if (typeof callback === "function") callback({ error: "Failed to send message" });
      socket.emit("error", { error: "Failed to send message" });
    }
  });

  // ── Typing indicators ────────────────────────────────────────────────────────
  socket.on("typing_start", async ({ conversationId } = {}) => {
    if (!isSocketUuid(conversationId)) return;
    if (!allowSocketEvent(`${userId}:typing`, TYPING_RATE.limit, TYPING_RATE.windowMs)) {
      return rejectRateLimitedEvent(socket);
    }
    try {
      const canParticipate = await isParticipant(conversationId, userId);
      if (!canParticipate) return;
      socket.to(`conv:${conversationId}`).emit("user_typing", { conversationId, userId });
    } catch (err) {
      console.error("typing_start error:", err);
    }
  });

  socket.on("typing_stop", async ({ conversationId } = {}) => {
    if (!isSocketUuid(conversationId)) return;
    if (!allowSocketEvent(`${userId}:typing`, TYPING_RATE.limit, TYPING_RATE.windowMs)) {
      return rejectRateLimitedEvent(socket);
    }
    try {
      const canParticipate = await isParticipant(conversationId, userId);
      if (!canParticipate) return;
      socket.to(`conv:${conversationId}`).emit("user_stopped_typing", { conversationId, userId });
    } catch (err) {
      console.error("typing_stop error:", err);
    }
  });

  // ── Join/leave conversation rooms (for typing broadcasts) ────────────────────
  // Verify membership before joining — otherwise anyone who knows/guesses a
  // conversationId could join its room and observe typing activity (existence
  // of the conversation + who's typing) for a conversation they're not in.
  socket.on("join_conversation", async ({ conversationId } = {}, callback) => {
    if (!isSocketUuid(conversationId)) {
      if (typeof callback === "function") callback({ error: "Invalid conversation" });
      return;
    }
    if (!allowSocketEvent(`${userId}:join_conversation`, 20, 10_000)) {
      return rejectRateLimitedEvent(socket, callback);
    }
    try {
      const canParticipate = await isParticipant(conversationId, userId);
      if (!canParticipate) {
        if (typeof callback === "function") callback({ error: "Not a participant" });
        return;
      }
      socket.join(`conv:${conversationId}`);
      if (typeof callback === "function") callback({ success: true });
    } catch (err) {
      console.error("join_conversation error:", err);
      if (typeof callback === "function") callback({ error: "Unable to join conversation" });
    }
  });

  socket.on("leave_conversation", ({ conversationId } = {}) => {
    if (isSocketUuid(conversationId)) socket.leave(`conv:${conversationId}`);
  });
};
