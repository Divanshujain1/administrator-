import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { matchWriteLimiter } from "../middleware/rateLimit.middleware.js";
import {
  cancelMatchMergeOffer,
  createMatchMergeOffer,
  getCandidates,
  decideMatchMergeOffer,
  getMatchMergeOffer,
  getMatchMergeOffers,
} from "../controllers/matchToMatchMerge.controller.js";

const router = Router();

/**
 * @swagger
 * /api/v1/match-merge-offers/candidates/{matchId}:
 *   get:
 *     summary: Find eligible match-to-match merger candidates
 *     description: Requires the authenticated user to organise the source match. Only public, open, non-flexible-time matches with the same sport, available capacity, compatible venue or valid coordinates within 1 km, starts within 60 minutes, and at least 60 minutes until the earlier start are returned. Matches reserved by another active offer are excluded.
 *     tags: [Match Merger]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 50, default: 20 }
 *     responses:
 *       200:
 *         description: Source match and paginated eligible candidates
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sourceMatch: { $ref: '#/components/schemas/MatchMergeMatchSummary' }
 *                 candidates:
 *                   type: array
 *                   items:
 *                     allOf:
 *                       - $ref: '#/components/schemas/MatchMergeMatchSummary'
 *                       - type: object
 *                         properties:
 *                           timeDifferenceMinutes: { type: number }
 *                           skillGap: { type: integer }
 *                           combinedPlayerCount: { type: integer }
 *                           combinedCapacity: { type: integer }
 *                           combinedRemainingSlots: { type: integer }
 *                           depositTermsDiffer: { type: boolean }
 *                 pagination:
 *                   $ref: '#/components/schemas/MatchMergePagination'
 *       400: { description: Invalid match UUID }
 *       401: { description: Missing or invalid authentication token }
 *       404: { description: Match not found or not organised by the caller }
 *       409: { description: Source match is not eligible }
 *       500: { description: Server error }
 */
router.get("/candidates/:matchId", requireAuth, getCandidates);

/**
 * @swagger
 * /api/v1/match-merge-offers:
 *   post:
 *     summary: Create a match-to-match merger offer
 *     description: The caller must organise one source match and the other match must have a different organiser. A valid offer reserves both matches and expires 20 minutes after creation using database time. Each organiser records an independent decision.
 *     tags: [Match Merger]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [matchId, counterpartMatchId, idempotencyKey]
 *             properties:
 *               matchId: { type: string, format: uuid, description: Source match organised by caller }
 *               counterpartMatchId: { type: string, format: uuid }
 *               idempotencyKey: { type: string, maxLength: 100 }
 *     responses:
 *       201:
 *         description: Offer created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 offer: { $ref: '#/components/schemas/MatchMergeOffer' }
 *       400: { description: Invalid UUID or idempotency key }
 *       401: { description: Missing or invalid authentication token }
 *       404: { description: Source match not found or not organised by caller }
 *       409: { description: Ineligible or reserved match pair, reused idempotency key, or active offer conflict }
 *       500: { description: Server error }
 */
router.post("/", requireAuth, matchWriteLimiter, createMatchMergeOffer);

/**
 * @swagger
 * /api/v1/match-merge-offers:
 *   get:
 *     summary: List merger offers for the authenticated organiser
 *     description: Returns only offers for which the caller is one of the source match organisers. Expired active offers are processed using database time before results are listed.
 *     tags: [Match Merger]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: matchId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: state
 *         schema:
 *           type: string
 *           enum: [pending, accepted_by_one, declined, expired, cancelled, invalidated, completed]
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 50, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated organiser offers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 offers:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/MatchMergeOfferDetails' }
 *                 pagination: { $ref: '#/components/schemas/MatchMergePagination' }
 *       400: { description: Invalid match UUID }
 *       401: { description: Missing or invalid authentication token }
 *       500: { description: Server error }
 */
router.get("/", requireAuth, getMatchMergeOffers);

/**
 * @swagger
 * /api/v1/match-merge-offers/{offerId}:
 *   get:
 *     summary: Get a merger offer
 *     description: Only either source match organiser can retrieve the offer and its independent decisions.
 *     tags: [Match Merger]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Offer and organiser decisions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 offer: { $ref: '#/components/schemas/MatchMergeOfferDetails' }
 *       400: { description: Invalid offer UUID }
 *       401: { description: Missing or invalid authentication token }
 *       404: { description: Offer not found or caller is not an organiser }
 *       500: { description: Server error }
 */
router.get("/:offerId", requireAuth, getMatchMergeOffer);

/**
 * @swagger
 * /api/v1/match-merge-offers/{offerId}/decision:
 *   post:
 *     summary: Record the caller organiser's decision
 *     description: Only a source match organiser can decide. Each organiser records their own accept or decline. Either decline ends the offer; both accepts atomically create a canonical match. Offers expire at expiresAt, 20 minutes after creation, according to database time.
 *     tags: [Match Merger]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action: { type: string, enum: [accept, decline] }
 *     responses:
 *       200:
 *         description: Resulting offer state; completed responses include the canonical match identifier
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 offer: { $ref: '#/components/schemas/MatchMergeDecisionResult' }
 *       400: { description: Invalid offer UUID or action }
 *       401: { description: Missing or invalid authentication token }
 *       403: { description: Caller is not a source match organiser }
 *       404: { description: Offer not found }
 *       409: { description: Offer is terminal, decision conflicts, or canonical capacity is unsupported }
 *       500: { description: Server error }
 */
router.post("/:offerId/decision", requireAuth, matchWriteLimiter, decideMatchMergeOffer);

/**
 * @swagger
 * /api/v1/match-merge-offers/{offerId}/cancel:
 *   post:
 *     summary: Cancel an active merger offer
 *     description: Only the offer initiator may cancel while the offer is pending or accepted by one organiser and has not expired. The cancellation releases both match reservations.
 *     tags: [Match Merger]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Cancelled offer
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 offer: { $ref: '#/components/schemas/MatchMergeOffer' }
 *       400: { description: Invalid offer UUID }
 *       401: { description: Missing or invalid authentication token }
 *       409: { description: Offer cannot be cancelled by caller or is no longer active }
 *       500: { description: Server error }
 */
router.post("/:offerId/cancel", requireAuth, matchWriteLimiter, cancelMatchMergeOffer);

export default router;
