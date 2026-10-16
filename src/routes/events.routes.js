import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth.middleware.js";
import { eventWriteLimiter } from "../middleware/rateLimit.middleware.js";
import {
  cancelEventHandler,
  cancelRegistrationHandler,
  createEventHandler,
  getEventHandler,
  listEventsHandler,
  listMyEventsHandler,
  patchEventHandler,
  registerHandler,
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
 *         description: Paginated event list
 *   post:
 *     summary: Create an event
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, type, sport, city, venue, date, startTime, endTime, capacity]
 *             properties:
 *               title: { type: string }
 *               type: { type: string }
 *               sport: { type: string }
 *               city: { type: string }
 *               venue: { type: string }
 *               date: { type: string, example: "2026-11-01" }
 *               startTime: { type: string, example: "07:30" }
 *               endTime: { type: string, example: "09:00" }
 *               capacity: { type: integer }
 *               fee: { type: number }
 *               description: { type: string }
 *               visibility: { type: string, enum: [public, company_only] }
 *               companyDomain: { type: string, example: "acme.in" }
 *               skillLevel: { type: string }
 *               highlights: { type: array, items: { type: string } }
 *               rules: { type: string }
 *               lat: { type: number }
 *               lng: { type: number }
 *     responses:
 *       201:
 *         description: Created
 *       400:
 *         description: Validation error
 */
router.get("/", optionalAuth, listEventsHandler);
router.post("/", requireAuth, eventWriteLimiter, createEventHandler);

/**
 * @swagger
 * /api/v1/events/mine:
 *   get:
 *     summary: List the caller's registered and hosted events
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: events (registrations) and hostedEvents (organizer_id)
 *       401:
 *         description: Missing or invalid token
 */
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
 *     security:
 *       - bearerAuth: []
 *       - {}
 *     responses:
 *       200:
 *         description: Event detail
 *       404:
 *         description: Missing or not visible
 *   patch:
 *     summary: Update an event (organiser only)
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Updated event
 *       403:
 *         description: Not the organiser
 */
router.get("/:eventId", optionalAuth, getEventHandler);
router.patch("/:eventId", requireAuth, eventWriteLimiter, patchEventHandler);

/**
 * @swagger
 * /api/v1/events/{eventId}/cancel:
 *   post:
 *     summary: Cancel an event (organiser only)
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Event cancelled
 */
router.post("/:eventId/cancel", requireAuth, eventWriteLimiter, cancelEventHandler);

/**
 * @swagger
 * /api/v1/events/{eventId}/register:
 *   post:
 *     summary: Register for an event as player or viewer
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, phone, consentAccepted]
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [player, viewer]
 *                 default: player
 *               fullName:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               emergencyContact:
 *                 type: string
 *               notes:
 *                 type: string
 *               consentAccepted:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Registered
 *       400:
 *         description: Validation error
 *       404:
 *         description: Not found or not visible
 *       409:
 *         description: Full, closed, or already registered
 *   delete:
 *     summary: Cancel the caller's registration
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Registration cancelled
 *       409:
 *         description: Not registered
 */
router.post("/:eventId/register", requireAuth, eventWriteLimiter, registerHandler);
router.delete("/:eventId/register", requireAuth, eventWriteLimiter, cancelRegistrationHandler);

export default router;
