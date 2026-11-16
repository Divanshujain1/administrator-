import { createBlock, removeBlock, getBlockStatus, listMyBlocks } from "../services/blocks.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";

/** POST /users/:userId/block */
export const blockUser = async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await createBlock(req.userId, userId);
    return res.status(201).json(result);
  } catch (err) {
    if (err.message === "SELF_BLOCK") {
      return res.status(400).json({ error: "You cannot block yourself" });
    }
    if (err.message === "USER_NOT_FOUND") {
      return res.status(404).json({ error: "User not found" });
    }
    return sendUnexpectedError(res, "Block user error", err, "Failed to block user");
  }
};

/** DELETE /users/:userId/block */
export const unblockUser = async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await removeBlock(req.userId, userId);
    return res.json(result);
  } catch (err) {
    return sendUnexpectedError(res, "Unblock user error", err, "Failed to unblock user");
  }
};

/** GET /users/:userId/block-status */
export const blockStatus = async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await getBlockStatus(req.userId, userId);
    return res.json(result);
  } catch (err) {
    if (err.message === "USER_NOT_FOUND") {
      return res.status(404).json({ error: "User not found" });
    }
    return sendUnexpectedError(res, "Get block status error", err, "Failed to fetch block status");
  }
};

export const myBlocks = async (req, res) => {
  try {
    const blocks = await listMyBlocks(req.userId);
    return res.json({ blocks });
  } catch (err) {
    return sendUnexpectedError(res, "Get my blocks error", err, "Failed to fetch blocked accounts");
  }
};
