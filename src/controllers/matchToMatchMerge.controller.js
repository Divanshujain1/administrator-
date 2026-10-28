// import {
//   cancelOffer,
//   createOffer,
//   decideOffer,
//   getOffer,
//   listCandidates,
//   listOffers,
// } from "../services/matchToMatchMerge.service.js";
// import { sendUnexpectedError } from "../utils/errorResponse.js";

// const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// const handleKnownError = (res, err, context) => {
//   const known = {
//     INVALID_IDEMPOTENCY_KEY: [400, "A valid idempotencyKey is required"],
//     IDEMPOTENCY_KEY_REUSED: [409, "idempotencyKey was already used for a different match pair"],
//     MATCH_NOT_FOUND_OR_FORBIDDEN: [404, "Match not found"],
//     MATCH_NOT_ELIGIBLE: [409, "Match is not eligible for a merger offer"],
//     MATCH_NOT_ELIGIBLE_OR_RESERVED: [409, "Match is not eligible or already has an active offer"],
//     INVALID_ACTION: [400, "action must be accept or decline"],
//     OFFER_NOT_FOUND: [404, "Match merge offer not found"],
//     NOT_OFFER_ORGANIZER: [403, "Only a source match organiser can decide this offer"],
//     OFFER_ALREADY_TERMINAL: [409, "Offer is already terminal"],
//     DECISION_CONFLICT: [409, "A different decision was already recorded"],
//     OFFER_NOT_CANCELLABLE: [409, "Offer cannot be cancelled"],
//     CANONICAL_CAPACITY_LIMIT: [409, "Combined capacity exceeds the supported limit"],
//   };
//   if (err.code === "23505") return res.status(409).json({ error: "A match already has an active offer" });
//   const mapped = known[err.message];
//   if (mapped) return res.status(mapped[0]).json({ error: mapped[1] });
//   return sendUnexpectedError(res, context, err, "Failed to process match merge offer");
// };

// export const getCandidates = async (req, res) => {
//   const { matchId } = req.params;
//   if (!uuidPattern.test(matchId)) return res.status(400).json({ error: "matchId must be a UUID" });
//   try {
//     const result = await listCandidates(req.userId, matchId, req.query);
//     return res.json(result);
//   } catch (err) {
//     return handleKnownError(res, err, "Get match merge candidates error");
//   }
// };

// export const createMatchMergeOffer = async (req, res) => {
//   const { matchId, counterpartMatchId, idempotencyKey } = req.body ?? {};
//   if (!uuidPattern.test(matchId ?? "") || !uuidPattern.test(counterpartMatchId ?? "")) {
//     return res.status(400).json({ error: "matchId and counterpartMatchId must be UUIDs" });
//   }
//   try {
//     const offer = await createOffer({
//       userId: req.userId,
//       matchId,
//       counterpartMatchId,
//       idempotencyKey,
//     });
//     return res.status(201).json({ offer });
//   } catch (err) {
//     return handleKnownError(res, err, "Create match merge offer error");
//   }
// };

// export const getMatchMergeOffers = async (req, res) => {
//   const { matchId, state, page, limit } = req.query;
//   if (matchId && !uuidPattern.test(matchId)) return res.status(400).json({ error: "matchId must be a UUID" });
//   try {
//     const result = await listOffers(req.userId, { matchId: matchId ?? null, state: state ?? null, page, limit });
//     return res.json(result);
//   } catch (err) {
//     return sendUnexpectedError(res, "List match merge offers error", err, "Failed to fetch match merge offers");
//   }
// };

// export const getMatchMergeOffer = async (req, res) => {
//   const { offerId } = req.params;
//   if (!uuidPattern.test(offerId)) return res.status(400).json({ error: "offerId must be a UUID" });
//   try {
//     const offer = await getOffer(req.userId, offerId);
//     if (!offer) return res.status(404).json({ error: "Match merge offer not found" });
//     return res.json({ offer });
//   } catch (err) {
//     return sendUnexpectedError(res, "Get match merge offer error", err, "Failed to fetch match merge offer");
//   }
// };

// export const cancelMatchMergeOffer = async (req, res) => {
//   const { offerId } = req.params;
//   if (!uuidPattern.test(offerId)) return res.status(400).json({ error: "offerId must be a UUID" });
//   try {
//     const offer = await cancelOffer(req.userId, offerId);
//     return res.json({ offer });
//   } catch (err) {
//     return handleKnownError(res, err, "Cancel match merge offer error");
//   }
// };

// export const decideMatchMergeOffer = async (req, res) => {
//   const { offerId } = req.params;
//   const { action } = req.body ?? {};
//   if (!uuidPattern.test(offerId)) return res.status(400).json({ error: "offerId must be a UUID" });
//   if (!["accept", "decline"].includes(action)) return res.status(400).json({ error: "action must be accept or decline" });
//   try {
//     const offer = await decideOffer(req.userId, offerId, action);
//     return res.json({ offer });
//   } catch (err) {
//     return handleKnownError(res, err, "Decide match merge offer error");
//   }
// };

import {
  cancelOffer,
  createOffer,
  decideOffer,
  getOffer,
  listCandidates,
  listOffers,
} from "../services/matchToMatchMerge.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const validStates = new Set([
  "pending",
  "accepted_by_one",
  "declined",
  "expired",
  "cancelled",
  "invalidated",
  "completed",
]);

const handleKnownError = (res, err, context) => {
  const known = {
    INVALID_IDEMPOTENCY_KEY: [400, "A valid idempotencyKey is required"],
    IDEMPOTENCY_KEY_REUSED: [409, "idempotencyKey was already used for a different match pair"],
    MATCH_NOT_FOUND_OR_FORBIDDEN: [404, "Match not found"],
    MATCH_NOT_ELIGIBLE: [409, "Match is not eligible for a merger offer"],
    MATCH_NOT_ELIGIBLE_OR_RESERVED: [409, "Match is not eligible or already has an active offer"],
    INVALID_ACTION: [400, "action must be accept or decline"],
    OFFER_NOT_FOUND: [404, "Match merge offer not found"],
    NOT_OFFER_ORGANIZER: [403, "Only a source match organiser can decide this offer"],
    OFFER_ALREADY_TERMINAL: [409, "Offer is already terminal"],
    DECISION_CONFLICT: [409, "A different decision was already recorded"],
    OFFER_NOT_CANCELLABLE: [409, "Offer cannot be cancelled"],
    CANONICAL_CAPACITY_LIMIT: [409, "Combined capacity exceeds the supported limit"],
    MATCH_ALREADY_MERGED: [409, "This match has already been merged"],
  };

  if (err.code === "23505") {
    return res.status(409).json({ error: "A conflicting match merge operation already exists" });
  }

  const mapped = known[err.message];

  if (mapped) {
    return res.status(mapped[0]).json({ error: mapped[1] });
  }

  console.error(`[${context}]`, {
  message: err?.message,
  code: err?.code,
  details: err?.details,
  hint: err?.hint,
  constraint: err?.constraint,
  table: err?.table,
  stack: err?.stack,
});

return sendUnexpectedError(
  res,
  context,
  err,
  "Failed to process match merge offer",
);
};

export const getCandidates = async (req, res) => {
  const { matchId } = req.params;

  if (!uuidPattern.test(matchId)) {
    return res.status(400).json({ error: "matchId must be a UUID" });
  }

  try {
    const result = await listCandidates(req.userId, matchId, req.query);
    return res.json(result);
  } catch (err) {
    return handleKnownError(res, err, "Get match merge candidates error");
  }
};

export const createMatchMergeOffer = async (req, res) => {
  const { matchId, counterpartMatchId, idempotencyKey } = req.body ?? {};

  if (!uuidPattern.test(matchId ?? "") || !uuidPattern.test(counterpartMatchId ?? "")) {
    return res.status(400).json({
      error: "matchId and counterpartMatchId must be UUIDs",
    });
  }

  try {
    const offer = await createOffer({
      userId: req.userId,
      matchId,
      counterpartMatchId,
      idempotencyKey,
    });

    return res.status(201).json({ offer });
  } catch (err) {
    return handleKnownError(res, err, "Create match merge offer error");
  }
};

export const getMatchMergeOffers = async (req, res) => {
  const { matchId, state, page, limit } = req.query;

  if (matchId && !uuidPattern.test(matchId)) {
    return res.status(400).json({ error: "matchId must be a UUID" });
  }

  if (state && !validStates.has(state)) {
    return res.status(400).json({
      error: `state must be one of: ${[...validStates].join(", ")}`,
    });
  }

  try {
    const result = await listOffers(req.userId, {
      matchId: matchId ?? null,
      state: state ?? null,
      page,
      limit,
    });

    return res.json(result);
  } catch (err) {
    return sendUnexpectedError(
      res,
      "List match merge offers error",
      err,
      "Failed to fetch match merge offers",
    );
  }
};

export const getMatchMergeOffer = async (req, res) => {
  const { offerId } = req.params;

  if (!uuidPattern.test(offerId)) {
    return res.status(400).json({ error: "offerId must be a UUID" });
  }

  try {
    const offer = await getOffer(req.userId, offerId);

    if (!offer) {
      return res.status(404).json({
        error: "Match merge offer not found",
      });
    }

    return res.json({ offer });
  } catch (err) {
    return sendUnexpectedError(
      res,
      "Get match merge offer error",
      err,
      "Failed to fetch match merge offer",
    );
  }
};

export const cancelMatchMergeOffer = async (req, res) => {
  const { offerId } = req.params;

  if (!uuidPattern.test(offerId)) {
    return res.status(400).json({ error: "offerId must be a UUID" });
  }

  try {
    const offer = await cancelOffer(req.userId, offerId);
    return res.json({ offer });
  } catch (err) {
    return handleKnownError(res, err, "Cancel match merge offer error");
  }
};

export const decideMatchMergeOffer = async (req, res) => {
  const { offerId } = req.params;
  const { action } = req.body ?? {};

  if (!uuidPattern.test(offerId)) {
    return res.status(400).json({ error: "offerId must be a UUID" });
  }

  if (!["accept", "decline"].includes(action)) {
    return res.status(400).json({
      error: "action must be accept or decline",
    });
  }

  try {
    const offer = await decideOffer(req.userId, offerId, action);
    return res.json({ offer });
  } catch (err) {
    return handleKnownError(res, err, "Decide match merge offer error");
  }
};
