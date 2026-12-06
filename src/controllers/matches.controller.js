import {
  createMatch as createMatchService,
  getMatchById as getMatchByIdService,
  getMatchesFeed as getMatchesFeedService,
  getMyCreatedMatches as getMyCreatedMatchesService,
  getMyJoinedMatches as getMyJoinedMatchesService,
  updateMatch as updateMatchService,
  getAcceptedMatchPlayerIds,
  cancelMatch as cancelMatchService,
  createJoinRequest as createJoinRequestService,
  respondToJoinRequest as respondToJoinRequestService,
  moveMatchPlayerToBench as moveMatchPlayerToBenchService,
  inviteMatchBenchPlayer as inviteMatchBenchPlayerService,
  respondToBenchInvitation as respondToBenchInvitationService,
  getJoinRequestsForMatch as getJoinRequestsForMatchService,
  getMyJoinRequests as getMyJoinRequestsService,
  getAllIncomingJoinRequests as getAllIncomingJoinRequestsService,
  dismissMatch as dismissMatchService,
  getMatchAttendance as getMatchAttendanceService,
  recordMatchAttendance as recordMatchAttendanceService,
  getMatchMvp as getMatchMvpService,
  setMatchMvp as setMatchMvpService,
  getUpcomingMatchesForMerger as getUpcomingMatchesForMergerService,
} from "../services/matches.service.js";
import { MATCH_SKILL_LEVELS } from "../utils/matchSkillLevel.js";

import { notifyUser } from "../utils/notify.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";
import { refundMatchDepositForJoinRequest } from "../services/matchDepositPayment.js";
import { getIO } from "../config/socket.js";
import { emitMatchChanged } from "../socket/realtimeEvents.js";

const notifyBestEffort = async (userId, payload, context) => {
  try {
    await notifyUser(userId, payload);
  } catch (err) {
    console.error(`${context} notification failed:`, err?.message || "unknown error");
  }
};

const emitMatchChangeBestEffort = (matchId, changeType, recipientIds = []) => {
  try {
    emitMatchChanged(getIO(), matchId, changeType, recipientIds);
  } catch (err) {
    console.error("Match realtime delivery failed; saved state remains committed:", err?.message || "unknown error");
  }
};
/**
 * POST /matches
 * Create a new match.
 */
/**
 * GET /matches/upcoming
 * Upcoming public matches for the host's match-to-match screen.
 */

/**
 * GET /matches/upcoming
 * Upcoming public matches for the host's match-to-match screen.
 */
export const getUpcomingMatchesForMerger = async (req, res) => {
  const {
    excludeMatchId,
    page = 1,
    limit = 50,
  } = req.query;

  try {
    const result = await getUpcomingMatchesForMergerService({
      excludeMatchId: excludeMatchId || null,
      page: Math.max(1, parseInt(page, 10) || 1),
      limit: Math.min(50, Math.max(1, parseInt(limit, 10) || 50)),
    });

    return res.json(result);
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get upcoming matches for merger error",
      err,
      "Failed to fetch upcoming matches",
    );
  }
};


// export const createMatch = async (req, res) => {
//   const {
//     sportName,
//     title,
//     matchType,
//     matchDate,
//     startTime,
//     endTime,
//     timeFlexible,
//     maxPlayers,
//     skillLevel,
//     depositAmount,
//     visibility,
//     locationText,
//     latitude,
//     longitude,
//     groupId,
//     venueId,
//   } = req.body;

//   if (!sportName) return res.status(400).json({ error: "sportName is required" });
//   if (!matchDate) return res.status(400).json({ error: "matchDate is required" });
//   if (!timeFlexible && !startTime)
//     return res.status(400).json({ error: "startTime is required when time is not flexible" });
//   if (venueId !== undefined && venueId !== null && (!Number.isInteger(Number(venueId)) || Number(venueId) < 1)) {
//     return res.status(400).json({ error: "venueId must be a positive integer" });
//   }
//   if (!maxPlayers || maxPlayers < 1) {
//     return res.status(400).json({ error: "maxPlayers must be at least 1" });
//   }

//   const validMatchTypes = ["casual", "competitive", "practice"];
//   if (matchType && !validMatchTypes.includes(matchType)) {
//     return res
//       .status(400)
//       .json({ error: `matchType must be one of: ${validMatchTypes.join(", ")}` });
//   }

//   const validSkillLevels = ["beginner", "intermediate", "advanced"];
//   if (skillLevel && !validSkillLevels.includes(skillLevel)) {
//     return res
//       .status(400)
//       .json({ error: `skillLevel must be one of: ${validSkillLevels.join(", ")}` });
//   }

//   const validVisibilities = ["public", "group_only", "private"];
//   if (visibility && !validVisibilities.includes(visibility)) {
//     return res
//       .status(400)
//       .json({ error: `visibility must be one of: ${validVisibilities.join(", ")}` });
//   }

//   try {
//     const match = await createMatchService({
//       creatorId: req.userId,
//       sportName,
//       title: title || null,
//       matchType,
//       matchDate,
//       startTime: startTime || null,
//       endTime: endTime || null,
//       timeFlexible: !!timeFlexible,
//       maxPlayers,
//       skillLevel,
//       depositAmount,
//       visibility,
//       locationText,
//       latitude,
//       longitude,
//       groupId: groupId || null,
//       venueId: venueId == null ? null : Number(venueId),
//     });

//     return res.status(201).json({ match });
//   } catch (err) {
//     console.error("Create match error:", err);
//     if (err.message === "VENUE_SPORT_UNAVAILABLE") {
//       return res.status(400).json({ error: "Venue is unavailable for this sport" });
//     }
//     if (err.message === "SPORT_NOT_FOUND") {
//       return res.status(400).json({ error: "Invalid sport name" });
//     }
//     if (err.message === "GROUP_NOT_FOUND" || err.code === "23503") {
//       return res.status(400).json({ error: "Invalid group ID — group does not exist" });
//     }
//     if (err.message === "GROUP_TOO_LARGE") {
//       return res.status(400).json({ error: "Group has more members than the max players allowed" });
//     }
//     if (err.message === "INVALID_TIME_FORMAT") {
//       return res.status(400).json({ error: "startTime/endTime must be valid times" });
//     }
//     if (err.message === "END_NOT_AFTER_START") {
//       return res.status(400).json({ error: "endTime must be after startTime" });
//     }
//     if (err.message === "DURATION_TOO_SHORT") {
//       return res.status(400).json({
//         error: `Match duration must be at least ${err.minDuration} minutes for ${err.sportName}.`,
//       });
//     }
//     // Not routed through sendUnexpectedError: this catch already logs
//     // unconditionally above (for the known-error branches too), so calling
//     // the helper here would double-log. Just drop the err.message leak.
//     return res.status(500).json({ error: "Failed to create match" });
//   }
// };

// /**
//  * GET /matches/feed
//  * Get matches for the user's home feed (swipe discovery).
//  */
export const getMatchesFeed = async (req, res) => {
  const { sport, skill_level, match_type, visibility, city, page = 1, limit = 10, sort = "soonest", lat, lng } = req.query;

  try {
    const result = await getMatchesFeedService(req.userId, {
      sport: sport || null,
      skillLevel: skill_level || null,
      matchType: match_type || null,
      visibility: visibility || null,
      city: city || null,
      sort,
      latitude: lat == null ? null : Number(lat),
      longitude: lng == null ? null : Number(lng),
      page: Math.max(1, parseInt(page, 10) || 1),
      limit: Math.min(50, Math.max(1, parseInt(limit, 10) || 10)),
    });

    return res.json(result);
  } catch (err) {
    if (err.message === "INVALID_MATCH_SORT") return res.status(400).json({ error: "sort must be soonest, nearest, or reliable_organizer" });
    if (err.message === "INVALID_MATCH_CITY") return res.status(400).json({ error: "city must be 100 characters or fewer" });
    if (err.message === "MATCH_SORT_COORDINATES_REQUIRED") return res.status(400).json({ error: "Valid lat and lng are required for nearest sorting" });
    return sendUnexpectedError(res, "Get matches feed error", err, "Failed to fetch matches feed");
  }
};

/**
 * GET /matches/:matchId
 * Get single match details.
 */
export const getMatchById = async (req, res) => {
  const { matchId } = req.params;

  try {
    const match = await getMatchByIdService(matchId, req.userId);
    if (!match) return res.status(404).json({ error: "Match not found" });
    return res.json({ match });
  } catch (err) {
    return sendUnexpectedError(res, "Get match error", err, "Failed to fetch match");
  }
};

/**
 * GET /matches/my/created
 * Get all matches created by the authenticated user.
 */
export const getMyCreatedMatches = async (req, res) => {
  try {
    const matches = await getMyCreatedMatchesService(req.userId);
    return res.json({ matches });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get my created matches error",
      err,
      "Failed to fetch created matches",
    );
  }
};

/**
 * GET /matches/my/joined
 * Get all matches the user has been accepted into.
 */
export const getMyJoinedMatches = async (req, res) => {
  try {
    const matches = await getMyJoinedMatchesService(req.userId);
    return res.json({ matches });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get my joined matches error",
      err,
      "Failed to fetch joined matches",
    );
  }
};

/**
 * PATCH /matches/:matchId
 * Update a match (creator-only, partial fields).
 */
export const updateMatch = async (req, res) => {
  const { matchId } = req.params;

  try {
    const updateResult = await updateMatchService(matchId, req.userId, req.body);
    if (!updateResult) {
      return res.status(404).json({ error: "Match not found or you are not the creator" });
    }
    const { match, changedFields } = updateResult;
    if (changedFields.length > 0) {
      let playerIds = [];
      try {
        playerIds = await getAcceptedMatchPlayerIds(matchId);
        await Promise.all(playerIds.map((playerId) => notifyBestEffort(playerId, {
          type: "match_updated",
          title: "Match details updated",
          message: `The organizer updated details for "${match.title}".`,
          referenceId: matchId,
          referenceType: "match",
          actorId: req.userId,
        }, "Match update")));
      } catch (notificationError) {
        console.error("Match update notification lookup failed:", notificationError?.message || "unknown error");
      }
      emitMatchChangeBestEffort(matchId, "details_updated", playerIds);
    }
    return res.json({ match });
  } catch (err) {
    if (err.message === "MATCH_ALREADY_MERGED") {
      return res.status(409).json({ error: "This source match has been merged", canonicalMatchId: err.canonicalMatchId ?? null });
    }
    if (err.message === "INVALID_SKILL_LEVEL") {
      return res.status(400).json({ error: "skillLevel must be beginner, intermediate, advanced, or all_levels" });
    }
    if (err.message === "MATCH_NOT_EDITABLE") return res.status(409).json({ error: "Only open or full matches can be edited" });
    if (err.message === "MATCH_ALREADY_STARTED") return res.status(409).json({ error: "A match cannot be edited after it has started" });
    if (err.message === "INVALID_MATCH_TITLE") return res.status(400).json({ error: "title must contain 1–120 characters" });
    if (err.message === "INVALID_MATCH_TYPE") return res.status(400).json({ error: "matchType must be casual, competitive, or practice" });
    if (err.message === "INVALID_VISIBILITY") return res.status(400).json({ error: "visibility must be public, group_only, or private" });
    if (err.message === "INVALID_TIME_FLEXIBLE") return res.status(400).json({ error: "timeFlexible must be a boolean" });
    if (err.message === "INVALID_CITY") return res.status(400).json({ error: "city is required and must be 100 characters or fewer" });
    if (err.message === "INVALID_LOCATION") return res.status(400).json({ error: "locationText must be 250 characters or fewer" });
    if (err.message === "INVALID_MATCH_DATE") return res.status(400).json({ error: "matchDate must be a valid YYYY-MM-DD date" });
    if (err.message === "INVALID_MAX_PLAYERS") return res.status(400).json({ error: "maxPlayers must be a positive integer" });
    if (err.message === "CAPACITY_BELOW_CURRENT_ROSTER") return res.status(409).json({ error: "Capacity cannot be lower than the current confirmed player count" });
    if (err.message === "SPORT_NOT_FOUND") return res.status(400).json({ error: "Invalid sport name" });
    if (err.message === "MATCH_PRICE_LOCKED") {
      return res.status(409).json({ error: "The match deposit cannot change after a participant has requested or paid to join; existing participants keep the original agreed price" });
    }
    if (err.message === "INVALID_DEPOSIT_AMOUNT") {
      return res.status(400).json({ error: "depositAmount must be a non-negative INR amount with at most two decimal places" });
    }
    if (err.message === "VENUE_SPORT_UNAVAILABLE") {
      return res.status(400).json({ error: "Venue is unavailable for this sport" });
    }
    if (err.message === "INVALID_TIME_FORMAT") {
      return res.status(400).json({ error: "startTime/endTime must be valid times" });
    }
    if (err.message === "END_NOT_AFTER_START") {
      return res.status(400).json({ error: "endTime must be after startTime" });
    }
    if (err.message === "DURATION_TOO_SHORT") {
      return res.status(400).json({
        error: `Match duration must be at least ${err.minDuration} minutes for ${err.sportName}.`,
      });
    }
    return sendUnexpectedError(res, "Update match error", err, "Failed to update match");
  }
};

/**
 * POST /matches/:matchId/cancel
 * Cancel a match (creator-only).
 */
export const cancelMatch = async (req, res) => {
  const { matchId } = req.params;

  try {
    const result = await cancelMatchService(matchId, req.userId);

    if (result.error === "NOT_FOUND") {
      return res.status(404).json({ error: "Match not found or you are not the creator" });
    }
    if (result.error === "MATCH_ALREADY_MERGED") {
      return res.status(409).json({ error: "This source match has been merged", canonicalMatchId: result.canonicalMatchId });
    }
    if (result.error === "ALREADY_CANCELLED") {
      return res.status(400).json({ error: "Match is already cancelled" });
    }

    // Notify all accepted players about cancellation
    if (result.acceptedPlayerIds) {
      for (const playerId of result.acceptedPlayerIds) {
        await notifyBestEffort(playerId, {
          type: "match_cancelled",
          title: "Match cancelled",
          message: `A match you joined has been cancelled by the organizer.`,
          referenceId: matchId,
          referenceType: "match",
          actorId: req.userId,
        }, "Match cancellation");
      }
    }
    emitMatchChangeBestEffort(matchId, "cancelled", result.acceptedPlayerIds || []);

    return res.json({ message: "Match cancelled successfully" });
  } catch (err) {
    return sendUnexpectedError(res, "Cancel match error", err, "Failed to cancel match");
  }
};

/**
 * POST /matches/:matchId/join
 * Request to join a match (swipe right).
 */
export const requestToJoin = async (req, res) => {
  const { matchId } = req.params;

  try {
    const result = await createJoinRequestService(matchId, req.userId);
    emitMatchChangeBestEffort(matchId, "join_request", [result.matchCreatorId]);

    // Send persistent notification to match creator
    await notifyBestEffort(result.matchCreatorId, {
      type: "match_join_request",
      title: "Join request for your match",
      message: `Someone wants to join your ${result.sportName || ""} match "${result.matchTitle}".`,
      actionStatus: "pending",
      referenceId: result.joinRequest.id,
      referenceType: "join_request",
      actorId: req.userId,
    }, "Join request");

    return res.status(201).json({ joinRequest: result.joinRequest });
  } catch (err) {
    console.error("Request to join error:", err);

    const errorMap = {
  MATCH_NOT_FOUND: { status: 404, message: "Match not found" },
  MATCH_ALREADY_MERGED: { status: 409, message: "This source match has been merged" },
  CANNOT_JOIN_OWN_MATCH: { status: 400, message: "You cannot join your own match" },
  MATCH_NOT_OPEN: { status: 400, message: "Match is not open for joining" },
  MATCH_FULL: { status: 400, message: "Match is already full" },
  ALREADY_REQUESTED: { status: 409, message: "You have already requested to join this match" },
  COMMITMENT_DEPOSIT_REQUIRED: {
    status: 402,
    message: "Pay the ₹30 commitment deposit to request to join this match.",
  },
  ORGANIZER_DEPOSIT_REQUIRED: {
    status: 402,
    message: "Pay the organizer-configured match deposit to request to join this match.",
  },
  ORGANIZER_DEPOSIT_AMOUNT_CHANGED: {
    status: 409,
    message: "This match's deposit changed after payment. Contact PACEE support before retrying.",
  },
  NOT_GROUP_MEMBER: { status: 403, message: "Only members of this group can request to join this match" },
};

    // const mapped = errorMap[err.message];
    // if (mapped) return res.status(mapped.status).json({ error: mapped.message });

    // return res.status(500).json({ error: "Failed to send join request" });
    const mapped = errorMap[err.message];

if (mapped) {
  return res.status(mapped.status).json({
    success: false,
    code: err.message,
    error: mapped.message,
    ...(err.message === "COMMITMENT_DEPOSIT_REQUIRED"
      ? { amount: 30, currency: "INR" }
      : {}),
  });
}
    return sendUnexpectedError(res, "Request to join error", err, "Failed to send join request");
  }
};

/**
 * PATCH /matches/join-requests/:requestId
 * Accept or reject a join request (creator-only).
 * Body: { action: "accept" | "reject" }
 */
export const respondToJoinRequest = async (req, res) => {
  const { requestId } = req.params;
  const { action } = req.body;

  if (!action || !["accept", "reject"].includes(action)) {
    return res.status(400).json({ error: "action must be 'accept' or 'reject'" });
  }

  try {
    const result = await respondToJoinRequestService(requestId, req.userId, action);
    emitMatchChangeBestEffort(result.matchId, action === "accept" ? "request_accepted" : "request_rejected", [result.creatorId, result.requesterId]);
    let refund = { status: "not_required" };
    if (action === "reject") {
      try {
        refund = await refundMatchDepositForJoinRequest({ joinRequestId: requestId, organizerId: req.userId, reason: "organizer_rejection" });
      } catch (refundError) {
        console.error("Organizer deposit refund could not be confirmed:", refundError?.message || "unknown error");
        refund = { status: "pending" };
      }
    }

    // Notify the requester about the response
    const notifType = action === "accept" ? "match_request_accepted" : "match_request_rejected";
    const notifTitle = action === "accept" ? "Join request accepted!" : "Join request declined";
    const notifMessage =
      action === "accept"
        ? `Your request to join "${result.matchTitle}" has been accepted. Get ready to play!`
        : `Your request to join "${result.matchTitle}" has been declined.`;

    await notifyBestEffort(result.requesterId, {
      type: notifType,
      title: notifTitle,
      message: notifMessage,
      referenceId: result.matchId,
      referenceType: "match",
      actorId: req.userId,
    }, "Join request response");

    // If match is now full, notify creator
    if (result.matchFull) {
      await notifyBestEffort(result.creatorId, {
        type: "match_full",
        title: "Match is full!",
        message: `"${result.matchTitle}" has reached its player limit. All spots are filled.`,
        referenceId: result.matchId,
        referenceType: "match",
      }, "Match full");
    }

    return res.json({ joinRequest: result.joinRequest, refund });
  } catch (err) {
    console.error("Respond to join request error:", err);

    const errorMap = {
      INVALID_ACTION: { status: 400, message: "action must be 'accept' or 'reject'" },
      REQUEST_NOT_FOUND: { status: 404, message: "Join request not found" },
      NOT_MATCH_CREATOR: { status: 403, message: "Only the match creator can respond to requests" },
      REQUEST_ALREADY_HANDLED: { status: 400, message: "This request has already been handled" },
      MATCH_FULL: { status: 400, message: "Match is already full" },
    };

    const mapped = errorMap[err.message];
    if (mapped) return res.status(mapped.status).json({ error: mapped.message });

    return res.status(500).json({ error: "Failed to respond to join request" });
  }
};

export const moveMatchPlayerToBench = async (req, res) => {
  if (typeof req.body?.userId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.body.userId)) return res.status(400).json({ error: "userId must be a valid UUID" });
  try {
    const result = await moveMatchPlayerToBenchService(req.params.matchId, req.userId, req.body.userId);
    emitMatchChangeBestEffort(req.params.matchId, "roster_updated", [req.body.userId]);
    let refund = { status: "not_required" };
    try {
      refund = await refundMatchDepositForJoinRequest({
        joinRequestId: result.joinRequestId,
        organizerId: req.userId,
        reason: "organizer_removal",
      });
    } catch (refundError) {
      console.error("Organizer removal refund could not be confirmed:", refundError?.message || "unknown error");
      refund = { status: "pending" };
    }
    await notifyBestEffort(req.body.userId, {
      type: "match_player_benched", title: "Match roster updated",
      message: "The match organizer moved you to the bench.",
      referenceId: req.params.matchId, referenceType: "match", actorId: req.userId,
    }, "Match bench");
    return res.json({ success: true, refund });
  } catch (err) {
    if (err.message === "BENCH_ACTION_NOT_ALLOWED") return res.status(400).json({ error: "Only an accepted participant can be moved to the bench by the match organizer" });
    return sendUnexpectedError(res, "Move match player to bench error", err, "Failed to update match roster");
  }
};

export const inviteMatchBenchPlayer = async (req, res) => {
  if (typeof req.body?.userId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.body.userId)) return res.status(400).json({ error: "userId must be a valid UUID" });
  try {
    const result = await inviteMatchBenchPlayerService(req.params.matchId, req.userId, req.body.userId);
    emitMatchChangeBestEffort(result.matchId, "bench_invitation", [result.userId]);
    await notifyBestEffort(result.userId, {
      type: "match_bench_invitation", title: "Replacement spot available",
      message: `The organizer invited you to join "${result.matchTitle}" as a replacement player.`,
      referenceId: result.matchId, referenceType: "match", actorId: req.userId,
    }, "Bench invitation");
    return res.status(201).json({ invitation: result });
  } catch (err) {
    if (err.message === "BENCH_INVITATION_NOT_ALLOWED") return res.status(400).json({ error: "Only a pending applicant can be invited while a spot is open" });
    return sendUnexpectedError(res, "Invite match bench player error", err, "Failed to send replacement invitation");
  }
};

export const respondToBenchInvitation = async (req, res) => {
  try {
    const result = await respondToBenchInvitationService(req.params.matchId, req.userId, req.body.action);
    emitMatchChangeBestEffort(result.matchId, result.accepted ? "replacement_accepted" : "replacement_declined", [result.creatorId]);
    await notifyBestEffort(result.creatorId, {
      type: result.accepted ? "bench_invite_accepted" : "bench_invite_rejected",
      title: result.accepted ? "Replacement player accepted" : "Replacement invitation declined",
      message: result.accepted
        ? `A player accepted the invitation for "${result.matchTitle}".`
        : `A player declined the invitation for "${result.matchTitle}".`,
      referenceId: result.matchId, referenceType: "match", actorId: req.userId,
    }, "Bench invitation response");
    return res.json({ invitation: { matchId: result.matchId, status: result.accepted ? "accepted" : "rejected" } });
  } catch (err) {
    if (err.message === "INVALID_ACTION") return res.status(400).json({ error: "action must be 'accept' or 'reject'" });
    if (err.message === "BENCH_INVITATION_NOT_FOUND") return res.status(404).json({ error: "Replacement invitation not found" });
    if (err.message === "MATCH_FULL_OR_BENCH_INVITATION_NOT_FOUND") return res.status(409).json({ error: "The match is full or the invitation is no longer available" });
    return sendUnexpectedError(res, "Respond to bench invitation error", err, "Failed to respond to replacement invitation");
  }
};

/**
 * GET /matches/:matchId/join-requests
 * Get all join requests for a match (creator-only).
 */
export const getJoinRequestsForMatch = async (req, res) => {
  const { matchId } = req.params;

  try {
    const requests = await getJoinRequestsForMatchService(matchId, req.userId);
    if (requests === null) {
      return res.status(404).json({ error: "Match not found or you are not the creator" });
    }
    return res.json({ joinRequests: requests });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get join requests error",
      err,
      "Failed to fetch join requests",
    );
  }
};

/**
 * GET /matches/:matchId/attendance
 * Get the full attendance sheet for a match (creator-only) — every genuine
 * participant (creator + accepted joiners), with their current attendance
 * status or null if not yet marked.
 */
export const getMatchAttendance = async (req, res) => {
  const { matchId } = req.params;

  try {
    const attendance = await getMatchAttendanceService(matchId, req.userId);
    if (attendance === null) {
      return res.status(404).json({ error: "Match not found or you are not the creator" });
    }
    return res.json({ attendance });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get match attendance error",
      err,
      "Failed to fetch attendance",
    );
  }
};

/**
 * POST /matches/:matchId/attendance
 * Record attendance for one or more genuine participants (creator-only).
 * Body: { attendance: [{ userId, status }] } — status is one of
 * 'attended' | 'no_show' | 'late_cancel'. Every entry is validated against
 * the match's real participants (creator + accepted joiners) before
 * anything is written; a single invalid entry rejects the whole request.
 */
export const recordMatchAttendance = async (req, res) => {
  const { matchId } = req.params;
  const { attendance } = req.body;

  if (!Array.isArray(attendance) || attendance.length === 0) {
    return res.status(400).json({ error: "attendance must be a non-empty array" });
  }

  try {
    const result = await recordMatchAttendanceService(matchId, req.userId, attendance);
    return res.json({ attendance: result });
  } catch (err) {
    if (err.message === "MATCH_NOT_FOUND_OR_NOT_CREATOR") {
      return res.status(404).json({ error: "Match not found or you are not the creator" });
    }
    if (err.message === "MATCH_ALREADY_MERGED") {
      return res.status(409).json({ error: "This source match has been merged" });
    }
    if (err.message === "MATCH_CANCELLED") {
      return res.status(409).json({ error: "Attendance cannot be recorded for a cancelled match" });
    }
    if (err.message === "EMPTY_ATTENDANCE") {
      return res.status(400).json({ error: "attendance must be a non-empty array" });
    }
    if (err.message === "INVALID_STATUS") {
      return res.status(400).json({
        error: `status must be one of: attended, no_show, late_cancel`,
      });
    }
    if (err.message === "INVALID_PARTICIPANT") {
      return res.status(400).json({
        error: "Every user in attendance must be the match creator or an accepted participant",
      });
    }
    return sendUnexpectedError(
      res,
      "Record match attendance error",
      err,
      "Failed to record attendance",
    );
  }
};

/**
 * GET /matches/:matchId/mvp
 * Current MVP for a match, or { mvp: null } if none has been awarded yet.
 * No creator restriction — visible to any authenticated user.
 */
export const getMatchMvp = async (req, res) => {
  const { matchId } = req.params;

  try {
    const mvp = await getMatchMvpService(matchId);
    return res.json({ mvp });
  } catch (err) {
    if (err.message === "MATCH_NOT_FOUND") {
      return res.status(404).json({ error: "Match not found" });
    }
    return sendUnexpectedError(res, "Get match MVP error", err, "Failed to fetch MVP");
  }
};

/**
 * PUT /matches/:matchId/mvp
 * Set or change a match's MVP (creator-only, upsert). Body: { userId }.
 * Every eligibility rule (past match, not cancelled, real participant, not
 * the creator, attendance status exactly 'attended') is enforced
 * server-side in the service — the client's own UI filtering of eligible
 * candidates is never trusted as the actual authorization.
 */
export const setMatchMvp = async (req, res) => {
  const { matchId } = req.params;
  const { userId } = req.body;

  if (!userId || typeof userId !== "string") {
    return res.status(400).json({ error: "userId is required" });
  }

  try {
    const mvp = await setMatchMvpService(matchId, req.userId, userId);
    return res.json({ mvp });
  } catch (err) {
    if (err.message === "MATCH_NOT_FOUND_OR_NOT_CREATOR") {
      return res.status(404).json({ error: "Match not found or you are not the creator" });
    }
    if (err.message === "MATCH_ALREADY_MERGED") {
      return res.status(409).json({ error: "This source match has been merged" });
    }
    if (err.message === "MATCH_CANCELLED") {
      return res.status(400).json({ error: "MVP cannot be awarded for a cancelled match" });
    }
    if (err.message === "MATCH_NOT_PAST") {
      return res
        .status(400)
        .json({ error: "MVP can only be awarded after the match has taken place" });
    }
    if (err.message === "MVP_CANNOT_BE_CREATOR") {
      return res.status(400).json({ error: "The match creator cannot be awarded MVP" });
    }
    if (err.message === "MVP_NOT_PARTICIPANT") {
      return res.status(400).json({ error: "MVP must be a participant in this match" });
    }
    if (err.message === "MVP_NO_ATTENDANCE_RECORD") {
      return res
        .status(400)
        .json({ error: "This participant has no recorded attendance for this match" });
    }
    if (err.message === "MVP_NO_SHOW") {
      return res.status(400).json({ error: "A participant marked as no-show cannot be MVP" });
    }
    if (err.message === "MVP_LATE_CANCEL") {
      return res.status(400).json({ error: "A participant marked as late-cancel cannot be MVP" });
    }
    return sendUnexpectedError(res, "Set match MVP error", err, "Failed to set MVP");
  }
};

/**
 * GET /matches/my/join-requests
 * Get all join requests sent by the authenticated user.
 */
export const getMyJoinRequests = async (req, res) => {
  try {
    const requests = await getMyJoinRequestsService(req.userId);
    return res.json({ joinRequests: requests });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get my join requests error",
      err,
      "Failed to fetch your join requests",
    );
  }
};

/**
 * GET /matches/my/incoming-requests
 * Get all join requests received across all matches the user created.
 */
export const getAllIncomingJoinRequests = async (req, res) => {
  try {
    const requests = await getAllIncomingJoinRequestsService(req.userId);
    return res.json({ joinRequests: requests });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get all incoming join requests error",
      err,
      "Failed to fetch incoming requests",
    );
  }
};

/**
 * POST /matches/:matchId/dismiss
 * Dismiss a match from the user's feed (swipe left).
 */
export const dismissMatch = async (req, res) => {
  const { matchId } = req.params;

  try {
    const result = await dismissMatchService(req.userId, matchId);
    if (!result.dismissed || !result.record) {
      return res.status(500).json({ error: "Pass was not saved" });
    }
    return res.json({ dismissed: true, record: result.record });
  } catch (err) {
    console.error("Dismiss match error:", err);
    if (err.message === "MATCH_NOT_FOUND") {
      return res.status(404).json({ error: "Match not found" });
    }
    return res.status(500).json({ error: "Failed to dismiss match" });
  }
};

export const createMatch = async (req, res) => {
  const {
    sportName,
    title,
    matchType,
    matchDate,
    startTime,
    endTime,
    timeFlexible,
    maxPlayers,
    skillLevel,
    depositAmount,
    visibility,
    locationText,
    city,
    latitude,
    longitude,
    groupId,
    venueId,
  } = req.body;

  if (!sportName) {
    return res.status(400).json({ error: "sportName is required" });
  }

  if (
    city != null &&
    (typeof city !== "string" || city.trim().length > 100)
  ) {
    return res.status(400).json({
      error: "city must be a string of 100 characters or fewer",
    });
  }

  if (!matchDate) {
    return res.status(400).json({ error: "matchDate is required" });
  }

  if (!timeFlexible && !startTime) {
    return res.status(400).json({
      error: "startTime is required when time is not flexible",
    });
  }

  if (
    venueId !== undefined &&
    venueId !== null &&
    (!Number.isInteger(Number(venueId)) || Number(venueId) < 1)
  ) {
    return res.status(400).json({
      error: "venueId must be a positive integer",
    });
  }

  if (!maxPlayers || maxPlayers < 1) {
    return res.status(400).json({
      error: "maxPlayers must be at least 1",
    });
  }

  const validMatchTypes = ["casual", "competitive", "practice"];

  if (matchType && !validMatchTypes.includes(matchType)) {
    return res.status(400).json({
      error: `matchType must be one of: ${validMatchTypes.join(", ")}`,
    });
  }

  const validSkillLevels = MATCH_SKILL_LEVELS;

  if (skillLevel && !validSkillLevels.includes(skillLevel)) {
    return res.status(400).json({
      error: `skillLevel must be one of: ${validSkillLevels.join(", ")}`,
    });
  }

  const validVisibilities = ["public", "group_only", "private"];

  if (visibility && !validVisibilities.includes(visibility)) {
    return res.status(400).json({
      error: `visibility must be one of: ${validVisibilities.join(", ")}`,
    });
  }

  try {
    const match = await createMatchService({
      creatorId: req.userId,
      sportName,
      title: title || null,
      matchType,
      matchDate,
      startTime: startTime || null,
      endTime: endTime || null,
      timeFlexible: !!timeFlexible,
      maxPlayers,
      skillLevel,
      depositAmount,
      visibility,
      locationText,
      city: typeof city === "string" ? city.trim() : null,
      latitude,
      longitude,
      groupId: groupId || null,
      venueId: venueId == null ? null : Number(venueId),
    });

    return res.status(201).json({ match });
  } catch (err) {
    console.error("Create match error:", err);

    if (err.message === "INVALID_MAX_PLAYERS") {
      return res.status(400).json({ error: "maxPlayers must be a positive integer" });
    }

    if (err.message === "INVALID_DEPOSIT_AMOUNT") {
      return res.status(400).json({ error: "depositAmount must be a non-negative INR amount with at most two decimal places" });
    }

    if (err.message === "VENUE_SPORT_UNAVAILABLE") {
      return res.status(400).json({
        error: "Venue is unavailable for this sport",
      });
    }

    if (err.message === "INVALID_SKILL_LEVEL") {
      return res.status(400).json({
        error: "skillLevel must be beginner, intermediate, advanced, or all_levels",
      });
    }

    if (err.message === "SPORT_NOT_FOUND") {
      return res.status(400).json({ error: "Invalid sport name" });
    }

    if (err.message === "GROUP_NOT_FOUND" || err.code === "23503") {
      return res.status(400).json({
        error: "Invalid group ID — group does not exist",
      });
    }

    if (err.message === "GROUP_TOO_LARGE") {
      return res.status(400).json({
        error: "Group has more members than the max players allowed",
      });
    }

    if (err.message === "INVALID_TIME_FORMAT") {
      return res.status(400).json({
        error: "startTime/endTime must be valid times",
      });
    }

    if (err.message === "END_NOT_AFTER_START") {
      return res.status(400).json({
        error: "endTime must be after startTime",
      });
    }

    if (err.message === "DURATION_TOO_SHORT") {
      return res.status(400).json({
        error: `Match duration must be at least ${err.minDuration} minutes for ${err.sportName}.`,
      });
    }

    if (err.message === "CITY_TOO_LONG") {
      return res.status(400).json({
        error: "City must be 100 characters or fewer",
      });
    }

    return res.status(500).json({
      error: "Failed to create match",
    });
  }
};
