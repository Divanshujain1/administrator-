import {
  listDiscoverableGroups,
  createGroupMergeProposal,
  listGroupMergeProposals,
  decideGroupMergeProposal,
} from "../services/groupCommunity.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";
import { notifyUser } from "../utils/notify.js";

const notifyAfterCommit = async (userId, payload) => {
  try {
    await notifyUser(userId, payload);
  } catch (err) {
    console.error("Group merger notification failed:", err?.message || "unknown error");
  }
};

export const discoverGroups = async (req, res) => {
  try {
    const groups = await listDiscoverableGroups({
      search: req.query.search || "",
      sport: req.query.sport || "",
    });
    return res.json({ groups });
  } catch (err) {
    return sendUnexpectedError(res, "discoverGroups error", err, "Failed to discover groups");
  }
};

const MERGE_ERROR_MAP = {
  SAME_GROUP: { status: 400, message: "Choose two different groups." },
  SOURCE_ADMIN_REQUIRED: { status: 403, message: "Only an admin of the proposing group can do this." },
  TARGET_ADMIN_REQUIRED: { status: 403, message: "Only an admin of the receiving group can decide this proposal." },
  GROUP_NOT_FOUND: { status: 404, message: "One or both groups could not be found." },
  GROUP_ALREADY_MERGED: { status: 409, message: "One of these groups has already been merged." },
  SPORT_MISMATCH: { status: 400, message: "Groups must share the same sport to propose a merger." },
  DUPLICATE_PROPOSAL: { status: 409, message: "A pending or approved proposal already exists for these groups." },
  REQUEST_NOT_FOUND: { status: 404, message: "Merger proposal not found." },
  REQUEST_EXPIRED: { status: 409, message: "This merger proposal expired after 60 minutes. Create a new proposal to continue." },
  REQUEST_NOT_PENDING: { status: 409, message: "This proposal has already been handled." },
  INVALID_ACTION: { status: 400, message: "Action must be approve, decline, or cancel." },
};

export const createGroupMerge = async (req, res) => {
  const { sourceGroupId, targetGroupId, message } = req.body || {};
  if (!sourceGroupId || !targetGroupId) {
    return res.status(400).json({ error: "sourceGroupId and targetGroupId are required." });
  }
  try {
    const request = await createGroupMergeProposal({
      sourceGroupId,
      targetGroupId,
      userId: req.userId,
      message,
    });
    const targetAdminIds = request.target_admin_ids || [];
    delete request.target_admin_ids;
    for (const adminId of targetAdminIds) {
      await notifyAfterCommit(adminId, {
        type: "group_merge_proposal",
        title: "Community merger proposal",
        message: "A group leader proposed merging communities you administer.",
        actionStatus: "pending",
        referenceId: request.id,
        referenceType: "group_merge",
        actorId: req.userId,
      });
    }
    return res.status(201).json({ request });
  } catch (err) {
    const mapped = MERGE_ERROR_MAP[err.message];
    if (mapped) return res.status(mapped.status).json({ error: mapped.message });
    return sendUnexpectedError(res, "createGroupMerge error", err, "Failed to create merger proposal");
  }
};

export const getGroupMerges = async (req, res) => {
  try {
    const requests = await listGroupMergeProposals(req.userId);
    return res.json({ requests });
  } catch (err) {
    return sendUnexpectedError(res, "getGroupMerges error", err, "Failed to fetch merger proposals");
  }
};

export const decideGroupMerge = async (req, res) => {
  const { action } = req.body || {};
  try {
    const request = await decideGroupMergeProposal({
      requestId: req.params.requestId,
      userId: req.userId,
      action,
    });
    const approved = request.status === "approved";
    const notificationRecipients = new Set([
      request.source_approved_by,
      ...(approved ? request.transferred_user_ids : []),
    ].filter((recipientId) => recipientId && recipientId !== req.userId));
    for (const recipientId of notificationRecipients) {
      await notifyAfterCommit(recipientId, {
        type: approved ? "group_merge_approved" : `group_merge_${request.status}`,
        title: approved ? "Community merger completed" : "Community merger proposal updated",
        message: approved
          ? "The group merger is complete. Source-group memberships and chat participation moved to the receiving group."
          : `The community merger proposal was ${request.status}.`,
        referenceId: request.id,
        referenceType: "group_merge",
        actorId: req.userId,
      });
    }
    delete request.source_approved_by;
    delete request.transferred_user_ids;
    return res.json({ request });
  } catch (err) {
    const mapped = MERGE_ERROR_MAP[err.message];
    if (mapped) return res.status(mapped.status).json({ error: mapped.message });
    return sendUnexpectedError(res, "decideGroupMerge error", err, "Failed to update merger proposal");
  }
};
