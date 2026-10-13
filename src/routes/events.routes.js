import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth.middleware.js";
import {
  getEventHandler,
  listEventsHandler,
  listMyEventsHandler,
} from "../controllers/events.controller.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Events
 *     description: PACEE organised events, tournaments, and sessions
 */

/**
 * @swagger
 * /api/v1/events:
 *   get:
 *     summary: List discoverable events
 *     tags: [Events]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum:
 *             - pacee-organised-match
 *             - community-tournament
 *             - turf-open-day
 *             - city-challenge
 *             - corporate-league
 *             - coaching-session
 *       - in: query
 *         name: city
 *         schema:
 *           type: string
 *       - in: query
 *         name: sport
 *         schema:
 *           type: string
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [nearest, soonest]
 *         description: nearest requires lat/lng; otherwise soonest (chronological)
 *       - in: query
 *         name: lat
 *         schema:
 *           type: number
 *       - in: query
 *         name: lng
 *         schema:
 *           type: number
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     security:
 *       - bearerAuth: []
 *       - {}
 *     responses:
 *       200:
 *         description: Paginated event list (company-only filtered by verified email domain)
 */
router.get("/", optionalAuth, listEventsHandler);

/**
 * @swagger
 * /api/v1/events/mine:
 *   get:
 *     summary: List events the caller is registered for
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Events with active registrations (visibility enforced)
 *       401:
 *         description: Missing or invalid token
 */
// Registered before /:eventId so "mine" is never treated as an event UUID.
router.get("/mine", requireAuth, listMyEventsHandler);

/**
 * @swagger
 * /api/v1/events/{eventId}:
 *   get:
 *     summary: Get a single event
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: lat
 *         schema:
 *           type: number
 *       - in: query
 *         name: lng
 *         schema:
 *           type: number
 *     security:
 *       - bearerAuth: []
 *       - {}
 *     responses:
 *       200:
 *         description: Event detail
 *       404:
 *         description: Missing or not visible to the caller
 */
router.get("/:eventId", optionalAuth, getEventHandler);

export default router;
