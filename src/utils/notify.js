import { notify } from "../services/notifications.service.js";

// Compatibility boundary for existing emitters. Copy is retained at callers;
// registry validation and durable outbox insertion are centralized in notify().
export const notifyUser = async (userId, options = {}) => {
  const { type, title, message, actionStatus, referenceId, referenceType, actorId } = options;
  const refData = referenceType === "match" ? { matchId: referenceId }
    : referenceType === "group_merge" || referenceType === "merge_request" ? { mergeRequestId: referenceId }
      : referenceType === "group" ? { groupId: referenceId } : {};
  return notify({
    userId, type, title, message, actorId, data: refData,
    dedupeKey: referenceId ? `${type}:${userId}:${referenceId}` : undefined,
  });
};
