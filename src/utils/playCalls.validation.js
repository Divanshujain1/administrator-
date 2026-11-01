export const PLAY_CALL_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isPlayCallUuid = (value) =>
  typeof value === "string" && PLAY_CALL_UUID_RE.test(value);

export const isSelfPlayCall = (senderId, recipientId) =>
  String(senderId).toLowerCase() === String(recipientId).toLowerCase();

export const parsePlayCallSportId = (value) => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};
