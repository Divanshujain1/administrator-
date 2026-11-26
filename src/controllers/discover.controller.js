import {
  getDiscoverPlayers,
  recordSwipe,
  removeSwipe,
  getUserConnections,
} from "../services/discover.service.js";
import { notifyUser } from "../utils/notify.js";
import { validateSwipeInput, validateSwipeTarget } from "../utils/discoverValidation.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";
import { normalizeDiscoverSearchQuery } from "../utils/discoverSearch.js";

export const listPlayers = async (req, res) => {
  try {
    const city = typeof req.query.city === "string" ? req.query.city.trim().slice(0, 100) : null;
    const players = await getDiscoverPlayers(req.userId, 30, null, { city });
    res.json({ players });
  } catch (err) {
    sendUnexpectedError(res, "listPlayers error", err, "Failed to fetch players");
  }
};

export const listSessionPlayers = async (req, res) => {
  const { city, lat, lng } = req.body ?? {};
  if (
    (city != null && (typeof city !== "string" || city.length > 100)) ||
    typeof lat !== "number" ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    typeof lng !== "number" ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180
  ) {
    return res.status(400).json({ error: "Valid city and coordinates are required" });
  }
  try {
    const players = await getDiscoverPlayers(req.userId, 30, null, {
      city: city?.trim() || null,
      lat,
      lng,
    });
    return res.json({ players });
  } catch (err) {
    return sendUnexpectedError(res, "listSessionPlayers error", err, "Failed to fetch players");
  }
};

export const searchPlayers = async (req, res) => {
  const { query, error } = normalizeDiscoverSearchQuery(req.query.q);
  if (error) return res.status(400).json({ error });

  try {
    const players = await getDiscoverPlayers(req.userId, 30, query);
    res.json({ players });
  } catch (err) {
    sendUnexpectedError(res, "searchPlayers error", err, "Failed to search players");
  }
};

export const swipe = async (req, res) => {
  const { swipeeId, direction } = req.body;
  const inputError = validateSwipeInput(req.userId, swipeeId, direction);

  if (inputError) {
    return res.status(400).json({ error: inputError });
  }

  try {
    const result = await recordSwipe(req.userId, swipeeId, direction);

    for (const note of result.notify ?? []) {
      notifyUser(note.userId, note).catch((err) =>
        console.error("swipe notify error:", err.message),
      );
    }

    const { notify: _notify, ...clientResult } = result;
    res.json(clientResult);
  } catch (err) {
    sendUnexpectedError(res, "swipe error", err, "Failed to record swipe");
  }
};

export const unswipe = async (req, res) => {
  const { swipeeId } = req.params;
  const targetError = validateSwipeTarget(req.userId, swipeeId);

  if (targetError) {
    return res.status(400).json({ error: targetError });
  }

  try {
    const result = await removeSwipe(req.userId, swipeeId);
    res.json(result);
  } catch (err) {
    sendUnexpectedError(res, "unswipe error", err, "Failed to undo swipe");
  }
};

export const listConnections = async (req, res) => {
  try {
    const connections = await getUserConnections(req.userId);
    res.json({ connections });
  } catch (err) {
    sendUnexpectedError(res, "listConnections error", err, "Failed to fetch connections");
  }
};
