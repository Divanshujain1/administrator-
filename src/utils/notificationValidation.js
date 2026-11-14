export const isUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export const validateNotificationListQuery = ({ limit = "20", page = "1", unread_only, cursor, filter, category } = {}) => {
  if (!/^\d+$/.test(String(limit)) || Number(limit) < 1 || Number(limit) > 50) return "Invalid limit";
  if (!/^\d+$/.test(String(page)) || Number(page) < 1) return "Invalid page";
  if (filter !== undefined && !["all", "unread"].includes(String(filter))) return "Invalid filter";
  if (category !== undefined && !/^[a-z_]{1,30}$/.test(String(category))) return "Invalid category";
  if (unread_only !== undefined && !["true", "false"].includes(String(unread_only))) return "Invalid unread_only";
  if (cursor !== undefined) {
    try {
      if (!/^[A-Za-z0-9_-]+$/.test(String(cursor))) throw new Error();
      const parsed = JSON.parse(Buffer.from(String(cursor), "base64url").toString());
      if (!parsed.createdAt || Number.isNaN(Date.parse(parsed.createdAt)) || !isUuid(parsed.id)) throw new Error();
    } catch { return "Invalid cursor"; }
  }
  return null;
};
