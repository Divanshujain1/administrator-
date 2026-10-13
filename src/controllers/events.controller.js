import {
  getEventById,
  getViewerContext,
  listEvents,
  listMyEvents,
} from "../services/events.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
    const events = await listMyEvents(req.userId, viewer);
    res.json({ events });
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
