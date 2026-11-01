const PLAY_CALL_STATUSES = new Set(["pending", "accepted", "declined", "withdrawn", "expired"]);

export const getPlayCallRealtimeAudience = (actorId, playCall) => {
  const otherUserId = playCall?.sender?.id || playCall?.recipient?.id;
  return [...new Set([actorId, otherUserId].filter((id) => typeof id === "string" && id))];
};

export const emitPlayCallChanged = (io, actorId, playCall) => {
  if (!io || !playCall?.id || !PLAY_CALL_STATUSES.has(playCall.status)) return false;
  const payload = { playCallId: playCall.id, status: playCall.status };
  for (const userId of getPlayCallRealtimeAudience(actorId, playCall)) {
    io.to(`user:${userId}`).emit("play_call:changed", payload);
  }
  return true;
};

export const emitMatchChanged = (io, matchId, changeType, recipientIds = []) => {
  if (!io || typeof matchId !== "string" || !matchId || typeof changeType !== "string") return false;
  const rooms = new Set([`match:${matchId}`]);
  for (const userId of recipientIds) {
    if (typeof userId === "string" && userId) rooms.add(`user:${userId}`);
  }
  let target = io;
  for (const room of rooms) target = target.to(room);
  target.emit("match:changed", { matchId, changeType });
  return true;
};
