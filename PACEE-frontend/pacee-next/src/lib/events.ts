/**
 * Events helpers for the main website.
 * Live data comes from GET /api/v1/events* — this module is types + formatters only.
 */

export const EVENT_TYPES = [
  "pacee-organised-match",
  "community-tournament",
  "turf-open-day",
  "city-challenge",
  "corporate-league",
  "coaching-session",
] as const;

export type EventTypeId = (typeof EVENT_TYPES)[number];

export const EVENT_TYPE_LABELS: Record<EventTypeId, string> = {
  "pacee-organised-match": "Pacee Organised Match",
  "community-tournament": "Community Tournament",
  "turf-open-day": "Turf Open Day",
  "city-challenge": "City Challenge",
  "corporate-league": "Corporate League",
  "coaching-session": "Coaching Session",
};

export type EventStatus = "open" | "full" | "closed" | "cancelled";

export type PaceeEvent = {
  id: string;
  title: string;
  type: EventTypeId | string;
  sport: string;
  city: string;
  venue: string;
  /** ISO date YYYY-MM-DD (Asia/Kolkata calendar day) */
  date: string;
  /** HH:mm 24h local wall time (Asia/Kolkata) */
  startTime: string;
  /** HH:mm 24h local wall time (Asia/Kolkata) */
  endTime: string;
  capacity: number;
  registeredCount: number;
  /** INR; 0 means free */
  fee: number;
  description: string;
  status: EventStatus;
  organizer?: string | null;
  skillLevel?: string | null;
  highlights?: string[];
  rules?: string | null;
  lat?: number | null;
  lng?: number | null;
  distanceKm?: number | null;
  myRole?: "player" | "viewer" | null;
  /** Active registration payment_status when signed in: pending | paid | not_required | failed */
  myPaymentStatus?: "pending" | "paid" | "not_required" | "failed" | string | null;
};

export function eventTypeLabel(type: string): string {
  if ((EVENT_TYPES as readonly string[]).includes(type)) {
    return EVENT_TYPE_LABELS[type as EventTypeId];
  }
  return type
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function spotsLeft(event: Pick<PaceeEvent, "capacity" | "registeredCount">): number {
  return Math.max(0, event.capacity - event.registeredCount);
}

export function formatFee(fee: number): string {
  if (fee <= 0) return "Free";
  return `₹${fee.toLocaleString("en-IN")}`;
}

export function formatEventDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatEventTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatStatus(status: EventStatus | string): string {
  if (status === "open") return "Open";
  if (status === "full") return "Full";
  if (status === "cancelled") return "Cancelled";
  return "Closed";
}

/** Today as YYYY-MM-DD in Asia/Kolkata. */
export function todayIstDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function isUpcomingEvent(event: Pick<PaceeEvent, "date" | "status">): boolean {
  if (event.status === "closed" || event.status === "cancelled") return false;
  return event.date >= todayIstDateString();
}

export function partitionMyEvents<
  T extends Pick<PaceeEvent, "date" | "status"> & { startTime?: string },
>(events: T[]): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];
  for (const event of events) {
    if (isUpcomingEvent(event)) upcoming.push(event);
    else past.push(event);
  }
  upcoming.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      String(a.startTime || "").localeCompare(String(b.startTime || "")),
  );
  past.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      String(b.startTime || "").localeCompare(String(a.startTime || "")),
  );
  return { upcoming, past };
}

/** Escape text for iCalendar TEXT fields. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/**
 * Build ICS datetime as floating local time (Asia/Kolkata wall clock).
 * Format: YYYYMMDDTHHMMSS — no Z suffix (local).
 */
export function toIcsLocalDateTime(date: string, time: string): string {
  const [y, m, d] = date.split("-");
  const [hh, mm] = time.split(":");
  return `${y}${m}${d}T${hh}${mm}00`;
}

export function buildGoogleCalendarUrl(event: PaceeEvent): string {
  const start = toIcsLocalDateTime(event.date, event.startTime);
  const end = toIcsLocalDateTime(event.date, event.endTime);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    details: event.description,
    location: `${event.venue}, ${event.city}`,
    dates: `${start}/${end}`,
    ctz: "Asia/Kolkata",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(event: PaceeEvent): string {
  const uid = `${event.id}@pacee.events`;
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PACEE//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toIcsLocalDateTime(event.date, event.startTime)}`,
    `DTEND:${toIcsLocalDateTime(event.date, event.endTime)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(`${event.venue}, ${event.city}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.join("\r\n")}\r\n`;
}

export const EVENT_FILTERS = [
  { label: "All Events", value: "all" as const },
  ...EVENT_TYPES.map((type) => ({
    label: EVENT_TYPE_LABELS[type],
    value: type,
  })),
] as const;
