type NotificationRouteInput = {
  type?: string;
  category?: string;
  deepLink?: string | null;
  deep_link?: string | null;
  data?: Record<string, unknown> | null;
  referenceId?: string | null;
  referenceType?: string | null;
};

const SAFE_RELATIVE_PATH = /^\/(?!\/)[^\\\u0000-\u001f]*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const id = (value: unknown) => typeof value === "string" && UUID.test(value) ? value : null;

export function safeNotificationHref(value: unknown): string {
  if (typeof value !== "string" || !SAFE_RELATIVE_PATH.test(value) || value.startsWith("/\\") || /^\s*(javascript|data|https?):/i.test(value)) return "/notifications";
  try {
    const parsed = new URL(value, "https://pacee.invalid");
    if (parsed.origin !== "https://pacee.invalid") return "/notifications";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch { return "/notifications"; }
}

const normalizeType = (value: unknown) => typeof value === "string"
  ? value.toLowerCase().replace(/[\s_-]+/g, "")
  : "";

export function resolveNotificationHref(notice: NotificationRouteInput): string {
  const data = notice.data ?? {};
  const type = normalizeType(notice.type);
  const referenceType = normalizeType(notice.referenceType);
  // Merge requests are managed from the groups page, regardless of request status
  // or stale deep links persisted before that page became the destination.
  if (type.includes("mergerequest") || type.includes("groupmerge")) return "/groups";
  const matchId = id(data.matchId) ?? id(data.match_id) ?? (referenceType === "match" ? id(notice.referenceId) : null);
  const groupId = id(data.groupId) ?? id(data.group_id) ?? (referenceType === "group" ? id(notice.referenceId) : null);
  const eventId = id(data.eventId) ?? id(data.event_id) ?? (referenceType === "event" ? id(notice.referenceId) : null);
  const venueId = id(data.venueId) ?? id(data.venue_id) ?? (referenceType === "venue" ? id(notice.referenceId) : null);
  const mergeRequestId = id(data.mergeRequestId) ?? id(data.merge_request_id) ?? (referenceType === "mergerequest" ? id(notice.referenceId) : null);
  const playCallId = id(data.playCallId) ?? id(data.play_call_id) ?? ((referenceType === "playcall" || type.includes("playcall")) ? id(notice.referenceId) : null);

  // Prefer concrete entity routes when a producer supplied the corresponding id.
  if (mergeRequestId) return "/groups";
  if (matchId) return `/play/${encodeURIComponent(matchId)}`;
  if (playCallId) return `/play-calls?playCallId=${encodeURIComponent(playCallId)}`;
  if (eventId) return `/events/${encodeURIComponent(eventId)}`;
  if (venueId) return `/venues/${encodeURIComponent(venueId)}`;
  if (groupId) return `/groups/${encodeURIComponent(groupId)}`;
  if (type.includes("playcall")) return "/play-calls";

  const safeLink = safeNotificationHref(notice.deepLink ?? notice.deep_link);
  if (safeLink.startsWith("/communities") && safeLink.includes("mergeRequestId")) return "/groups";
  return safeLink === "/notifications" ? "" : safeLink;
}
