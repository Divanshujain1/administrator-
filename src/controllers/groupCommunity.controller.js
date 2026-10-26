import {
  listDiscoverableGroups,
  createGroupMergeProposal,
  listGroupMergeProposals,
  decideGroupMergeProposal,
} from "../services/groupCommunity.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";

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
  SPORT_MISMATCH: { status: 400, message: "Groups must share the same sport to propose a merger." },
  DUPLICATE_PROPOSAL: { status: 409, message: "A pending or approved proposal already exists for these groups." },
  REQUEST_NOT_FOUND: { status: 404, message: "Merger proposal not found." },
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
    return res.json({ request });
  } catch (err) {
    const mapped = MERGE_ERROR_MAP[err.message];
    if (mapped) return res.status(mapped.status).json({ error: mapped.message });
    return sendUnexpectedError(res, "decideGroupMerge error", err, "Failed to update merger proposal");
  }
};
