import {
  cancelGroupSessionOccurrence as cancelGroupSessionOccurrenceService,
  createGroupRecurringSession as createGroupRecurringSessionService,
  deactivateGroupRecurringSession as deactivateGroupRecurringSessionService,
  listGroupSessionOccurrences as listGroupSessionOccurrencesService,
  setGroupSessionRsvp as setGroupSessionRsvpService,
  updateGroupRecurringSession as updateGroupRecurringSessionService,
} from "../services/groupSessions.service.js";
import { notifyUser } from "../utils/notify.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";

const ERROR_MAP = {
  GROUP_MEMBERSHIP_REQUIRED: { status: 403, message: "You must be a group member to view or RSVP to its sessions" },
  GROUP_ADMIN_REQUIRED: { status: 403, message: "Only a group admin can manage recurring sessions" },
  INVALID_SESSION_SCHEDULE: { status: 400, message: "Provide a valid weekday and start/end time" },
  INVALID_SESSION_DATES: { status: 400, message: "Provide valid start/end dates" },
  INVALID_SESSION_LOCATION: { status: 400, message: "Location must be 300 characters or fewer" },
  INVALID_SESSION_DATE: { status: 400, message: "sessionDate must be a valid YYYY-MM-DD date" },
  INVALID_RSVP_STATUS: { status: 400, message: "status must be yes, maybe, or no" },
  DUPLICATE_SESSION_SCHEDULE: { status: 409, message: "An identical active weekly session already exists" },
  SESSION_NOT_FOUND: { status: 404, message: "Recurring session not found" },
  SESSION_OCCURRENCE_NOT_FOUND: { status: 404, message: "This date is not an active occurrence of the recurring session" },
  SESSION_OCCURRENCE_NOT_AVAILABLE: { status: 409, message: "This session occurrence is cancelled or unavailable" },
};

const respondError = (res, err, label) => {
  const mapped = ERROR_MAP[err.message];
  if (mapped) return res.status(mapped.status).json({ error: mapped.message });
  return sendUnexpectedError(res, label, err, "Failed to update group sessions");
};

const validUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const validateIds = (req, res, needsSession = false) => {
  if (!validUuid(req.params.groupId) || (needsSession && !validUuid(req.params.sessionId))) {
    res.status(400).json({ error: "Group and session IDs must be valid UUIDs" });
    return false;
  }
  return true;
};

const notifyMembers = async (memberIds, payload) => {
  for (const userId of memberIds || []) {
    try {
      await notifyUser(userId, payload);
    } catch (err) {
      console.error("Group session notification failed:", err?.message || "unknown error");
    }
  }
};

export const listGroupSessions = async (req, res) => {
  if (!validateIds(req, res)) return;
  try {
    return res.json(await listGroupSessionOccurrencesService(req.params.groupId, req.userId));
  } catch (err) {
    return respondError(res, err, "List group sessions error");
  }
};

export const createGroupSession = async (req, res) => {
  if (!validateIds(req, res)) return;
  try {
    const result = await createGroupRecurringSessionService(req.params.groupId, req.userId, req.body);
    await notifyMembers(result.memberIds, {
      type: "group_session_scheduled", title: "Weekly group session scheduled",
      message: "Your group added a recurring weekly session.",
      referenceId: result.session.id, referenceType: "group_session", actorId: req.userId,
    });
    return res.status(201).json({ session: result.session });
  } catch (err) {
    return respondError(res, err, "Create group session error");
  }
};

export const updateGroupSession = async (req, res) => {
  if (!validateIds(req, res, true)) return;
  try {
    const result = await updateGroupRecurringSessionService(req.params.groupId, req.params.sessionId, req.userId, req.body);
    await notifyMembers(result.memberIds, {
      type: "group_session_updated", title: "Weekly group session updated",
      message: "A group admin updated the recurring session schedule.",
      referenceId: req.params.sessionId, referenceType: "group_session", actorId: req.userId,
    });
    return res.json({ session: result.session });
  } catch (err) {
    return respondError(res, err, "Update group session error");
  }
};

export const deactivateGroupSession = async (req, res) => {
  if (!validateIds(req, res, true)) return;
  try {
    const result = await deactivateGroupRecurringSessionService(req.params.groupId, req.params.sessionId, req.userId);
    await notifyMembers(result.memberIds, {
      type: "group_session_cancelled", title: "Weekly group session cancelled",
      message: "A group admin cancelled the recurring session series.",
      referenceId: req.params.sessionId, referenceType: "group_session", actorId: req.userId,
    });
    return res.json({ success: true });
  } catch (err) {
    return respondError(res, err, "Cancel group session error");
  }
};

export const cancelGroupSessionOccurrence = async (req, res) => {
  if (!validateIds(req, res, true)) return;
  try {
    const result = await cancelGroupSessionOccurrenceService(
      req.params.groupId, req.params.sessionId, req.userId, req.body?.sessionDate, req.body?.reason,
    );
    await notifyMembers(result.memberIds.filter((id) => id !== req.userId), {
      type: "group_session_cancelled", title: "This week’s group session was cancelled",
      message: "A group admin cancelled this session occurrence.",
      referenceId: req.params.sessionId, referenceType: "group_session", actorId: req.userId,
    });
    return res.json({ success: true });
  } catch (err) {
    return respondError(res, err, "Cancel group session occurrence error");
  }
};

export const setGroupSessionRsvp = async (req, res) => {
  if (!validateIds(req, res, true)) return;
  try {
    const rsvp = await setGroupSessionRsvpService(
      req.params.groupId, req.params.sessionId, req.userId, req.body?.sessionDate, req.body?.status,
    );
    return res.json({ rsvp });
  } catch (err) {
    return respondError(res, err, "Set group session RSVP error");
  }
};
