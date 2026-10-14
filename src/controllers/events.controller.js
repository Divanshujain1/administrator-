import {
  cancelEvent,
  cancelRegistration,
  createEvent,
  getEventById,
  getViewerContext,
  listEvents,
  listMyEvents,
  patchEvent,
  registerForEvent,
} from "../services/events.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mapServiceError(res, err) {
  const code = err?.code || err?.message;
  switch (code) {
    case "EVENT_NOT_FOUND":
      return res.status(404).json({ error: "Event not found" });
    case "EVENT_CLOSED":
      return res.status(409).json({ error: "Registration is closed for this event" });
    case "EVENT_CANCELLED":
      return res.status(409).json({ error: "This event has been cancelled" });
    case "EVENT_FULL":
      return res.status(409).json({ error: "This event is full" });
    case "ALREADY_REGISTERED":
      return res.status(409).json({ error: "You are already registered for this event" });
    case "CANNOT_DOWNGRADE":
      return res
        .status(409)
        .json({ error: "Cannot switch from player to viewer; cancel first" });
    case "NOT_REGISTERED":
      return res.status(409).json({ error: "You are not registered for this event" });
    case "FORBIDDEN":
      return res.status(403).json({ error: "You cannot modify this event" });
    case "VALIDATION":
      return res.status(400).json({
        error: err.message || "Invalid request",
        details: err.details,
      });
    default:
      return null;
  }
}

export const listEventsHandler = async (req, res) => {
  try {
    const viewer = await getViewerContext(req.userId || null);
    const result = await listEvents(
      {
        type: req.query.type,
        city: req.query.city,
        sport: req.query.sport,
        sort: req.query.sort,
        lat: req.query.lat,
        lng: req.query.lng,
        page: req.query.page,
        limit: req.query.limit,
      },
      viewer,
    );
    res.json(result);
  } catch (err) {
    sendUnexpectedError(res, "listEvents error", err, "Failed to fetch events");
  }
};

export const listMyEventsHandler = async (req, res) => {
  try {
    const viewer = await getViewerContext(req.userId);
    const { events, hostedEvents } = await listMyEvents(req.userId, viewer);
    res.json({
      events: Array.isArray(events) ? events : [],
      hostedEvents: Array.isArray(hostedEvents) ? hostedEvents : [],
    });
  } catch (err) {
    sendUnexpectedError(res, "listMyEvents error", err, "Failed to fetch your events");
  }
};

export const getEventHandler = async (req, res) => {
  const { eventId } = req.params;
  if (!UUID_RE.test(eventId || "")) {
    return res.status(404).json({ error: "Event not found" });
  }

  try {
    const viewer = await getViewerContext(req.userId || null);
    const event = await getEventById(eventId, viewer, {
      lat: req.query.lat,
      lng: req.query.lng,
    });
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }
    res.json({ event });
  } catch (err) {
    sendUnexpectedError(res, "getEvent error", err, "Failed to fetch event");
  }
};

export const createEventHandler = async (req, res) => {
  try {
    const event = await createEvent(req.userId, req.body || {});
    res.status(201).json({ event });
  } catch (err) {
    if (mapServiceError(res, err)) return;
    sendUnexpectedError(res, "createEvent error", err, "Failed to create event");
  }
};

export const patchEventHandler = async (req, res) => {
  const { eventId } = req.params;
  if (!UUID_RE.test(eventId || "")) {
    return res.status(404).json({ error: "Event not found" });
  }
  try {
    const event = await patchEvent(req.userId, eventId, req.body || {});
    res.json({ event });
  } catch (err) {
    if (mapServiceError(res, err)) return;
    sendUnexpectedError(res, "patchEvent error", err, "Failed to update event");
  }
};

export const cancelEventHandler = async (req, res) => {
  const { eventId } = req.params;
  if (!UUID_RE.test(eventId || "")) {
    return res.status(404).json({ error: "Event not found" });
  }
  try {
    const event = await cancelEvent(req.userId, eventId);
    res.json({ event });
  } catch (err) {
    if (mapServiceError(res, err)) return;
    sendUnexpectedError(res, "cancelEvent error", err, "Failed to cancel event");
  }
};

export const registerHandler = async (req, res) => {
  const { eventId } = req.params;
  if (!UUID_RE.test(eventId || "")) {
    return res.status(404).json({ error: "Event not found" });
  }
  const role =
    typeof req.body?.role === "string" ? req.body.role.trim().toLowerCase() : "player";
  try {
    const result = await registerForEvent(req.userId, eventId, role);
    res.status(201).json(result);
  } catch (err) {
    if (mapServiceError(res, err)) return;
    // Unique violation race
    if (err?.code === "23505") {
      return res.status(409).json({ error: "You are already registered for this event" });
    }
    sendUnexpectedError(res, "registerEvent error", err, "Failed to register");
  }
};

export const cancelRegistrationHandler = async (req, res) => {
  const { eventId } = req.params;
  if (!UUID_RE.test(eventId || "")) {
    return res.status(404).json({ error: "Event not found" });
  }
  try {
    const result = await cancelRegistration(req.userId, eventId);
    res.json(result);
  } catch (err) {
    if (mapServiceError(res, err)) return;
    sendUnexpectedError(
      res,
      "cancelRegistration error",
      err,
      "Failed to cancel registration",
    );
  }
};
