
import { getGroupDetails } from "../services/groupDetails.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";

export const getGroupDetailsController = async (req, res) => {
  const { groupId } = req.params;

  if (!groupId) {
    return res.status(400).json({ error: "Group ID is required." });
  }

  try {
    const group = await getGroupDetails(groupId);
    return res.json({ group });
  } catch (err) {
    if (err.message === "GROUP_NOT_FOUND") {
      return res.status(404).json({ error: "Group not found." });
    }

    return sendUnexpectedError(
      res,
      "getGroupDetailsController error",
      err,
      "Failed to load group details",
    );
  }
};
