import {
  createPlayCall as createPlayCallService,
  listIncomingPlayCalls as listIncomingPlayCallsService,
  listOutgoingPlayCalls as listOutgoingPlayCallsService,
  getPlayCallById as getPlayCallByIdService,
  getPlayCallByConversationId as getPlayCallByConversationIdService,
  acceptPlayCall as acceptPlayCallService,
  declinePlayCall as declinePlayCallService,
  withdrawPlayCall as withdrawPlayCallService,
  linkPlayCallToMatch as linkPlayCallToMatchService,
} from "../services/playCalls.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";
import { createMatchFromPlayCall as createMatchFromPlayCallService } from "../services/matches.service.js";
import { isPlayCallUuid, parsePlayCallSportId } from "../utils/playCalls.validation.js";
import { getIO } from "../config/socket.js";
import { emitPlayCallChanged } from "../socket/realtimeEvents.js";
import { notifyUser } from "../utils/notify.js";

const emitPlayCallChangeBestEffort = (actorId, playCall) => {
  try {
    emitPlayCallChanged(getIO(), actorId, playCall);
  } catch (err) {
    console.error("Play Call realtime delivery failed; saved state remains committed:", err?.message || "unknown error");
  }
};

const invalidId = (res) => res.status(400).json({ error: "Invalid identifier" });

const KNOWN_ERROR = {
  SELF_PLAY_CALL: [400, "You cannot send a Play Call to yourself"],
  SPORT_NOT_SELECTED: [
    400,
    "You need to add this sport to your profile before sending a Play Call for it",
  ],
  SPORT_NOT_FOUND: [400, "sportId does not match a known sport"],
  INVALID_FORMAT: [400, "format must be one of: singles, doubles, five_a_side"],
  INVALID_CONTEXT_NOTE: [400, "contextNote must be 280 characters or fewer"],
  SENDER_PROFILE_INCOMPLETE: [400, "Complete your profile before sending a Play Call"],
  USER_NOT_FOUND: [404, "User not found"],
  USER_BLOCKED: [403, "You can't send a Play Call to this user"],
  PLAY_CALL_ALREADY_PENDING: [
    409,
    "You already have a pending Play Call with this player for this sport",
  ],
  PLAY_CALL_ALREADY_ACCEPTED: [
    409,
    "You are already connected through an accepted Play Call.",
  ],
  PLAY_CALL_REVERSE_PENDING: [
    409,
    "This player already has a pending Play Call to you. Respond to that request first.",
  ],
  PLAY_CALL_NOT_ACCESSIBLE: [404, "Play Call not found"],
  NOT_PLAY_CALL_RECIPIENT: [403, "This Play Call isn't addressed to you"],
  NOT_PLAY_CALL_SENDER: [403, "Only the sender can withdraw a Play Call"],
  PLAY_CALL_NOT_PENDING: [409, "This Play Call is no longer pending"],
  PLAY_CALL_EXPIRED: [409, "This Play Call has expired"],
  PLAY_CALL_NOT_ACCEPTED: [409, "Only an accepted Play Call can be linked to a match"],
  MATCH_NOT_FOUND: [404, "Match not found"],
  NOT_MATCH_CREATOR: [403, "Only the match creator can link it to a Play Call"],
  MATCH_CANCELLED: [400, "A cancelled match cannot be linked to a Play Call"],
  MATCH_SPORT_MISMATCH: [400, "The linked match must use the Play Call sport"],
  PLAY_CALL_ALREADY_LINKED: [409, "This Play Call is already linked to a different match"],
  PLAY_CALL_NOT_CREATABLE: [409, "This Play Call cannot create a match"],
  PLAY_CALL_MATCH_ALREADY_CREATED: [409, "A match has already been created from this Play Call"],
  INVALID_MAX_PLAYERS: [400, "Maximum players must be at least 2"],
  INVALID_DEPOSIT_AMOUNT: [400, "Deposit amount must be a valid non-negative INR amount"],
  INVALID_SKILL_LEVEL: [400, "Invalid skill level"],
  INVALID_MATCH_TYPE: [400, "Invalid match type"],
  INVALID_VISIBILITY: [400, "Invalid visibility"],
  PLAY_CALL_GROUP_VISIBILITY_UNAVAILABLE: [400, "Group-only visibility requires selecting a group"],
  INVALID_MATCH_DATE: [400, "A valid match date is required"],
  MATCH_START_IN_PAST: [400, "Match date and start time must be in the future"],
  START_TIME_REQUIRED: [400, "Start time is required unless match time is flexible"],
  CITY_TOO_LONG: [400, "City must be 100 characters or fewer"],
  LOCATION_TOO_LONG: [400, "Location must be 250 characters or fewer"],
  TITLE_TOO_LONG: [400, "Match title must be 120 characters or fewer"],
  INVALID_TIME_FORMAT: [400, "Enter a valid start and end time"],
  END_NOT_AFTER_START: [400, "End time must be later than start time"],
  DURATION_TOO_SHORT: [400, "Match duration is too short for this sport"],
};

const handleKnownOrUnexpected = (res, err, context, fallback) => {
  const mapped = KNOWN_ERROR[err.message];
  if (mapped) return res.status(mapped[0]).json({ error: mapped[1] });
  return sendUnexpectedError(res, context, err, fallback);
};

/** POST /play-calls — Body: { recipientId, sportId, format?, contextNote? } */
export const createPlayCall = async (req, res) => {
  const { recipientId, sportId, format, contextNote } = req.body;

  if (!isPlayCallUuid(recipientId)) {
    return res.status(400).json({ error: "recipientId is required" });
  }
  const parsedSportId = parsePlayCallSportId(sportId);
  if (parsedSportId == null) {
    return res.status(400).json({ error: "sportId is required" });
  }

  try {
    const playCall = await createPlayCallService(req.userId, recipientId, {
      sportId: parsedSportId,
      format: format ?? null,
      contextNote: contextNote ?? null,
    });
    emitPlayCallChangeBestEffort(req.userId, playCall);
    return res.status(201).json({ playCall });
  } catch (err) {
    return handleKnownOrUnexpected(res, err, "Create Play Call error", "Failed to send Play Call");
  }
};

/** GET /play-calls/incoming */
export const listIncoming = async (req, res) => {
  try {
    const playCalls = await listIncomingPlayCallsService(req.userId);
    return res.json({ playCalls });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "List incoming Play Calls error",
      err,
      "Failed to fetch Play Calls",
    );
  }
};

/** GET /play-calls/outgoing */
export const listOutgoing = async (req, res) => {
  try {
    const playCalls = await listOutgoingPlayCallsService(req.userId);
    return res.json({ playCalls });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "List outgoing Play Calls error",
      err,
      "Failed to fetch Play Calls",
    );
  }
};

/** GET /play-calls/:id */
export const getPlayCall = async (req, res) => {
  const { id } = req.params;
  if (!isPlayCallUuid(id)) return invalidId(res);
  try {
    const playCall = await getPlayCallByIdService(id, req.userId);
    return res.json({ playCall });
  } catch (err) {
    return handleKnownOrUnexpected(res, err, "Get Play Call error", "Failed to fetch Play Call");
  }
};

/**
 * GET /play-calls/by-conversation/:conversationId — Phase P11.6.
 * Returns { playCall: null } (not an error) when this conversation was
 * never associated with a Play Call, or the association exists but the
 * caller isn't its sender/recipient — same "quietly absent, not an
 * authorization error" shape, since the vast majority of DMs are not
 * Play Call conversations at all.
 */
export const getPlayCallByConversation = async (req, res) => {
  const { conversationId } = req.params;
  if (!isPlayCallUuid(conversationId)) return invalidId(res);
  try {
    const playCall = await getPlayCallByConversationIdService(conversationId, req.userId);
    return res.json({ playCall });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get Play Call by conversation error",
      err,
      "Failed to fetch Play Call",
    );
  }
};

/** POST /play-calls/:id/accept */
export const acceptPlayCall = async (req, res) => {
  const { id } = req.params;
  if (!isPlayCallUuid(id)) return invalidId(res);
  try {
    const playCall = await acceptPlayCallService(id, req.userId);
    emitPlayCallChangeBestEffort(req.userId, playCall);
    return res.json({ playCall });
  } catch (err) {
    return handleKnownOrUnexpected(
      res,
      err,
      "Accept Play Call error",
      "Failed to accept Play Call",
    );
  }
};

/** POST /play-calls/:id/decline */
export const declinePlayCall = async (req, res) => {
  const { id } = req.params;
  if (!isPlayCallUuid(id)) return invalidId(res);
  try {
    const playCall = await declinePlayCallService(id, req.userId);
    emitPlayCallChangeBestEffort(req.userId, playCall);
    return res.json({ playCall });
  } catch (err) {
    return handleKnownOrUnexpected(
      res,
      err,
      "Decline Play Call error",
      "Failed to decline Play Call",
    );
  }
};

/** DELETE /play-calls/:id — withdraw (sender only) */
export const withdrawPlayCall = async (req, res) => {
  const { id } = req.params;
  if (!isPlayCallUuid(id)) return invalidId(res);
  try {
    const playCall = await withdrawPlayCallService(id, req.userId);
    emitPlayCallChangeBestEffort(req.userId, playCall);
    return res.json({ playCall });
  } catch (err) {
    return handleKnownOrUnexpected(
      res,
      err,
      "Withdraw Play Call error",
      "Failed to withdraw Play Call",
    );
  }
};

/** PUT /play-calls/:id/link-match — Body: { matchId }. Phase P11.7. */
export const linkPlayCallToMatch = async (req, res) => {
  const { id } = req.params;
  const { matchId } = req.body;
  if (!isPlayCallUuid(id)) return invalidId(res);
  if (!isPlayCallUuid(matchId)) {
    return res.status(400).json({ error: "matchId is required" });
  }
  try {
    const playCall = await linkPlayCallToMatchService(id, req.userId, matchId);
    return res.json({ playCall });
  } catch (err) {
    return handleKnownOrUnexpected(
      res,
      err,
      "Link Play Call to match error",
      "Failed to link Play Call to match",
    );
  }
};

/** POST /play-calls/:id/create-match — sender-only, atomic create and link. */
export const createMatchFromPlayCall = async (req, res) => {
  const { id } = req.params;
  if (!isPlayCallUuid(id)) return invalidId(res);
  try {
    const match = await createMatchFromPlayCallService(id, req.userId, req.body || {});
    const { playCallRecipientId, ...publicMatch } = match;
    try {
      await notifyUser(playCallRecipientId, {
        type: "match_updated",
        title: "Your Play Call is now a match",
        message: "A match was created from the Play Call you accepted.",
        referenceId: match.id,
        referenceType: "match",
        actorId: req.userId,
      });
    } catch (notificationError) {
      console.error("Play Call match notification failed:", notificationError?.message || "unknown error");
    }
    return res.status(201).json({ match: publicMatch });
  } catch (err) {
    return handleKnownOrUnexpected(
      res,
      err,
      "Create match from Play Call error",
      "Failed to create match",
    );
  }
};
