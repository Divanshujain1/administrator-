import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";

import {
  createGroup,
  getMyGroups,
  addMemberToGroup,
} from "../controllers/groups.controller.js";

import {
  discoverGroups,
  createGroupMerge,
  getGroupMerges,
  decideGroupMerge,
} from "../controllers/groupCommunity.controller.js";

import { getGroupDetailsController } from "../controllers/groupDetails.controller.js";
import {
  cancelGroupSessionOccurrence,
  createGroupSession,
  deactivateGroupSession,
  listGroupSessions,
  setGroupSessionRsvp,
  updateGroupSession,
} from "../controllers/groupSessions.controller.js";

const router = Router();

router.use(requireAuth);

// Specific routes first
router.get("/discover", discoverGroups);

router.get("/merge-requests", getGroupMerges);
router.post("/merge-requests", createGroupMerge);
router.patch("/merge-requests/:requestId", decideGroupMerge);

router.get("/mine", getMyGroups);
router.post("/", createGroup);
router.get("/:groupId/sessions", listGroupSessions);
router.post("/:groupId/sessions", createGroupSession);
router.put("/:groupId/sessions/:sessionId", updateGroupSession);
router.delete("/:groupId/sessions/:sessionId", deactivateGroupSession);
router.post("/:groupId/sessions/:sessionId/cancellations", cancelGroupSessionOccurrence);
router.put("/:groupId/sessions/:sessionId/rsvp", setGroupSessionRsvp);

// Dynamic group route must come AFTER /mine and /merge-requests
router.get("/:groupId", getGroupDetailsController);
router.post("/:groupId/members", addMemberToGroup);

export default router;
// import { Router } from "express";
// import { requireAuth } from "../middleware/auth.middleware.js";
// import { getGroupDetailsController } from "../controllers/groupDetails.controller.js";
// import {
//   createGroup,
//   getMyGroups,
//   addMemberToGroup,
// } from "../controllers/groups.controller.js";
// import {
//   discoverGroups,
//   createGroupMerge,
//   getGroupMerges,
//   decideGroupMerge,
// } from "../controllers/groupCommunity.controller.js";

// const router = Router();

// router.use(requireAuth);

// // Community discovery and group-to-group merger workflow.
// router.get("/discover", discoverGroups);
// router.get("/:groupId", getGroupDetailsController);
// router.get("/merge-requests", getGroupMerges);
// router.post("/merge-requests", createGroupMerge);
// router.patch("/merge-requests/:requestId", decideGroupMerge);

// /**
//  * @swagger
//  * /api/v1/groups:
//  *   post:
//  *     summary: Create a sport squad (group) with a linked group chat
//  *     tags: [Groups]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       201: { description: Group created }
//  */
// router.post("/", createGroup);

// /**
//  * @swagger
//  * /api/v1/groups/mine:
//  *   get:
//  *     summary: List groups the authenticated user belongs to
//  *     tags: [Groups]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200: { description: Array of groups }
//  */
// router.get("/mine", getMyGroups);

// /**
//  * @swagger
//  * /api/v1/groups/{groupId}/members:
//  *   post:
//  *     summary: Add a connected user to a group
//  *     tags: [Groups]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       201: { description: Member added }
//  */
// router.post("/:groupId/members", addMemberToGroup);

// export default router;
