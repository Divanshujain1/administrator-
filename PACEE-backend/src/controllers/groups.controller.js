import {
  createGroup as createGroupService,
  getMyGroups as getMyGroupsService,
  addMemberToGroup as addMemberToGroupService,
} from "../services/groups.service.js";

import { sendUnexpectedError } from "../utils/errorResponse.js";
import { notifyUser } from "../utils/notify.js";

/**
 * Create a group with a linked group chat.
 */
export const createGroup = async (req, res) => {
  const {
    name,
    sportName,
    description,
    avatarColor,
    maxMembers,
  } = req.body || {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "name is required" });
  }

  const limit = Number(maxMembers);

  if (
    maxMembers === undefined ||
    maxMembers === null ||
    maxMembers === "" ||
    !Number.isInteger(limit) ||
    limit < 1
  ) {
    return res.status(400).json({
      error: "maxMembers must be a positive integer",
    });
  }

  try {
    const group = await createGroupService({
      creatorId: req.userId,
      name: name.trim(),
      sportName: sportName || null,
      description: description || null,
      avatarColor: avatarColor || null,
      maxMembers: limit,
    });

    return res.status(201).json({ group });
  } catch (err) {
    if (err.message === "INVALID_MAX_MEMBERS") {
      return res.status(400).json({
        error: "maxMembers must be a positive integer",
      });
    }

    return sendUnexpectedError(
      res,
      "createGroup error",
      err,
      "Failed to create group"
    );
  }
};

/**
 * Get all groups belonging to the authenticated user.
 */
export const getMyGroups = async (req, res) => {
  try {
    const groups = await getMyGroupsService(req.userId);
    return res.json({ groups });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "getMyGroups error",
      err,
      "Failed to fetch groups"
    );
  }
};

/**
 * Add a connected user to a group.
 */
export const addMemberToGroup = async (req, res) => {
  const { groupId } = req.params || {};
  const { targetId } = req.body || {};

  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }

  if (!targetId) {
    return res.status(400).json({ error: "targetId is required" });
  }

  try {
    const result = await addMemberToGroupService(
      groupId,
      req.userId,
      targetId
    );

    if (result.alreadyMember) {
      return res.status(200).json({
        message: "User is already a member of this group",
        ...result,
      });
    }

    try {
      await notifyUser(targetId, {
        type: "group_member_added",
        title: "You were added to a group",
        message: `You were added to ${result.group.name}.`,
        referenceId: result.group.conversationId,
        referenceType: "conversation",
        actorId: req.userId,
      });
    } catch (notificationError) {
      console.error("Group member notification failed:", notificationError?.message || "unknown error");
    }

    return res.status(201).json(result);
  } catch (err) {
    const errors = {
      GROUP_NOT_FOUND: {
        status: 404,
        message: "Group not found",
      },
      CANNOT_ADD_SELF: {
        status: 400,
        message: "You cannot add yourself",
      },
      NOT_GROUP_MEMBER: {
        status: 403,
        message: "You must be a group member to add another user",
      },
      USER_NOT_FOUND: {
        status: 404,
        message: "User not found",
      },
      NOT_CONNECTED: {
        status: 403,
        message: "You can only add users connected to you",
      },
      GROUP_FULL: {
        status: 409,
        message: "This group has reached its member limit",
      },
    };

    const knownError = errors[err.message];

    if (knownError) {
      return res.status(knownError.status).json({
        error: knownError.message,
      });
    }

    return sendUnexpectedError(
      res,
      "addMemberToGroup error",
      err,
      "Failed to add group member"
    );
  }
};
