export const CHAT_MESSAGE_MAX_LENGTH = 4000;

export const validateChatMessageContent = (content) => {
  if (typeof content !== "string") throw new Error("INVALID_MESSAGE_CONTENT");
  const normalized = content.trim();
  if (!normalized) throw new Error("INVALID_MESSAGE_CONTENT");
  if (normalized.length > CHAT_MESSAGE_MAX_LENGTH) throw new Error("MESSAGE_TOO_LONG");
  return normalized;
};
