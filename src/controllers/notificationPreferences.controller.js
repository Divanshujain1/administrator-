import { getNotificationPreferences, saveNotificationPreferences } from "../services/notificationPreferences.service.js";

export const getPreferences = async (req, res) => {
  try { return res.json({ preferences: await getNotificationPreferences(req.userId) }); }
  catch (error) { console.error("Get notification preferences error:", error); return res.status(500).json({ error: "Failed to fetch notification preferences" }); }
};

export const putPreferences = async (req, res) => {
  const { matchUpdates, messages } = req.body ?? {};
  if (typeof matchUpdates !== "boolean" || typeof messages !== "boolean") return res.status(400).json({ error: "matchUpdates and messages must be boolean" });
  try { return res.json({ preferences: await saveNotificationPreferences(req.userId, { matchUpdates, messages }) }); }
  catch (error) { console.error("Save notification preferences error:", error); return res.status(500).json({ error: "Failed to save notification preferences" }); }
};
