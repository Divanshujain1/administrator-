/**
 * Frontend mock events catalog for Stage 1.
 * Dates/times are Asia/Kolkata (IST) wall-clock values — no timezone conversion in UI helpers.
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
  type: EventTypeId;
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
  organizer?: string;
  skillLevel?: string;
  highlights?: string[];
  rules?: string;
  /** Approximate venue coords for client-side distance only (not from backend). */
  lat?: number;
  lng?: number;
};

/** Frontend-only approximate coords for Stage 2 distance sorting on mock events. */
const EVENT_COORDS: Record<string, { lat: number; lng: number }> = {
  "evt-pacee-football-baner": { lat: 18.559, lng: 73.786 },
  "evt-community-badminton-open": { lat: 18.536, lng: 73.893 },
  "evt-turf-open-wakad": { lat: 18.598, lng: 73.763 },
  "evt-city-challenge-bangalore": { lat: 12.976, lng: 77.593 },
  "evt-corporate-league-hyd": { lat: 17.44, lng: 78.348 },
  "evt-coaching-pickleball-mumbai": { lat: 19.059, lng: 72.829 },
  "evt-pacee-basketball-evening": { lat: 12.978, lng: 77.64 },
  "evt-community-tt-delhi": { lat: 28.524, lng: 77.206 },
  "evt-turf-open-andheri": { lat: 19.119, lng: 72.846 },
  "evt-city-challenge-pune-run": { lat: 18.528, lng: 73.841 },
  "evt-corporate-football-blr": { lat: 13.048, lng: 77.62 },
  "evt-coaching-football-fundamentals": { lat: 18.559, lng: 73.786 },
};

const EVENTS: PaceeEvent[] = [
  {
    id: "evt-pacee-football-baner",
    title: "PACEE Sunday Football Pickup",
    type: "pacee-organised-match",
    sport: "Football",
    city: "Pune",
    venue: "TurfZone Baner",
    date: "2026-10-18",
    startTime: "07:30",
    endTime: "09:00",
    capacity: 14,
    registeredCount: 9,
    fee: 250,
    description:
      "A PACEE-hosted mixed pickup with balanced sides, light warm-up, and a short cool-down. Ideal if you want a reliable game without chasing a group chat.",
    status: "open",
    organizer: "PACEE Pune",
    skillLevel: "Intermediate",
    highlights: ["Refereed kickoff", "Bib kit provided", "Post-match hydration"],
    rules: "Arrive 15 minutes early. Flat shoes or turf studs only. No slide tackles.",
  },
  {
    id: "evt-community-badminton-open",
    title: "Koregaon Park Community Badminton Open",
    type: "community-tournament",
    sport: "Badminton",
    city: "Pune",
    venue: "Smash Arena KP",
    date: "2026-10-25",
    startTime: "16:00",
    endTime: "21:00",
    capacity: 32,
    registeredCount: 28,
    fee: 500,
    description:
      "Single-elimination doubles tournament run by local players. Friendly but competitive — brackets posted on arrival.",
    status: "open",
    organizer: "KP Shuttle Club",
    skillLevel: "All levels",
    highlights: ["Medals for top 4", "Live bracket board", "On-court refreshments"],
    rules: "Bring your own racquet. Plastic shuttles provided. Partners can be paired on-site.",
  },
  {
    id: "evt-turf-open-wakad",
    title: "Wakad Turf Open Day",
    type: "turf-open-day",
    sport: "Football",
    city: "Pune",
    venue: "GreenPitch Wakad",
    date: "2026-10-12",
    startTime: "10:00",
    endTime: "13:00",
    capacity: 40,
    registeredCount: 12,
    fee: 0,
    description:
      "Try the newly renovated 5v5 turf with free drop-in slots. Coaches on hand for beginner drills and mini-games.",
    status: "open",
    organizer: "GreenPitch",
    skillLevel: "Beginner friendly",
    highlights: ["Free entry", "Gear demo booth", "Kids welcome with guardian"],
    rules: "Register at the desk on arrival. Slots are first-come within capacity.",
  },
  {
    id: "evt-city-challenge-bangalore",
    title: "Bengaluru City Challenge — Cricket 6s",
    type: "city-challenge",
    sport: "Cricket",
    city: "Bengaluru",
    venue: "Cubbon Nets Arena",
    date: "2026-11-01",
    startTime: "08:00",
    endTime: "18:00",
    capacity: 48,
    registeredCount: 48,
    fee: 800,
    description:
      "City-wide 6-a-side cricket challenge with pool play and a final. Teams of six; waitlist opens when full.",
    status: "full",
    organizer: "PACEE Bengaluru",
    skillLevel: "Intermediate+",
    highlights: ["Team trophies", "Live score desk", "Photo finish zone"],
    rules: "Teams must check in by 07:30. Standard hard-tennis ball rules apply.",
  },
  {
    id: "evt-corporate-league-hyd",
    title: "Hyderabad Corporate Badminton League — Week 3",
    type: "corporate-league",
    sport: "Badminton",
    city: "Hyderabad",
    venue: "Gachibowli Indoor Stadium",
    date: "2026-10-22",
    startTime: "18:30",
    endTime: "21:30",
    capacity: 24,
    registeredCount: 18,
    fee: 1200,
    description:
      "Midweek corporate league fixture night. Company teams compete in a rotating ladder — this is week 3 of 6.",
    status: "open",
    organizer: "Hyd Corp Sports",
    skillLevel: "Club / corporate",
    highlights: ["Company standings", "Umpires provided", "Snack counter"],
    rules: "Players must register under a company squad. Casual kits allowed.",
  },
  {
    id: "evt-coaching-pickleball-mumbai",
    title: "Beginner Pickleball Clinic",
    type: "coaching-session",
    sport: "Pickleball",
    city: "Mumbai",
    venue: "Bandra Sports Hub",
    date: "2026-10-15",
    startTime: "09:00",
    endTime: "11:00",
    capacity: 12,
    registeredCount: 7,
    fee: 600,
    description:
      "Two-hour intro clinic covering grip, dink, serve, and kitchen rules. Paddles available to borrow.",
    status: "open",
    organizer: "Coach Meera Shah",
    skillLevel: "Beginner",
    highlights: ["Small group", "Loaner paddles", "Drill cards to take home"],
    rules: "Wear court shoes. No prior experience required.",
  },
  {
    id: "evt-pacee-basketball-evening",
    title: "PACEE Midweek Basketball Run",
    type: "pacee-organised-match",
    sport: "Basketball",
    city: "Bengaluru",
    venue: "Indiranagar Court 2",
    date: "2026-10-14",
    startTime: "19:00",
    endTime: "21:00",
    capacity: 16,
    registeredCount: 16,
    fee: 200,
    description:
      "Half-court to full-court progression with rotating teams. PACEE marshals keep games flowing.",
    status: "full",
    organizer: "PACEE Bengaluru",
    skillLevel: "Intermediate",
    highlights: ["Scorekeeper on site", "Water station"],
    rules: "Indoor shoes mandatory. Arrive by 18:45 for warm-up.",
  },
  {
    id: "evt-community-tt-delhi",
    title: "Delhi NCR Table Tennis Meetup Cup",
    type: "community-tournament",
    sport: "Table Tennis",
    city: "Delhi",
    venue: "Saket Indoor Club",
    date: "2026-11-08",
    startTime: "11:00",
    endTime: "17:00",
    capacity: 28,
    registeredCount: 10,
    fee: 350,
    description:
      "Community ladder-style TT day with round-robin pools and knockout finals. All ages 16+ welcome.",
    status: "open",
    organizer: "NCR Paddle Collective",
    skillLevel: "All levels",
    highlights: ["Multiple tables", "Best-of-three finals"],
    rules: "Bring your own bat. White/orange balls provided.",
  },
  {
    id: "evt-turf-open-andheri",
    title: "Andheri Evening Turf Showcase",
    type: "turf-open-day",
    sport: "Football",
    city: "Mumbai",
    venue: "KickOff Andheri West",
    date: "2026-10-20",
    startTime: "17:00",
    endTime: "20:00",
    capacity: 30,
    registeredCount: 21,
    fee: 0,
    description:
      "Open turf evening with rotating mini-matches and a skills challenge. Free for first-time visitors.",
    status: "open",
    organizer: "KickOff Mumbai",
    skillLevel: "All levels",
    highlights: ["Free entry", "Skills challenge prizes"],
    rules: "Sign waiver at entry. No metal studs.",
  },
  {
    id: "evt-city-challenge-pune-run",
    title: "Pune City Challenge — 3v3 Basketball",
    type: "city-challenge",
    sport: "Basketball",
    city: "Pune",
    venue: "FC Road Outdoor Courts",
    date: "2026-10-26",
    startTime: "08:30",
    endTime: "14:00",
    capacity: 36,
    registeredCount: 20,
    fee: 400,
    description:
      "Street-style 3v3 with short games and a city champion bracket. Bring a squad of 3–4.",
    status: "open",
    organizer: "PACEE Pune",
    skillLevel: "Intermediate+",
    highlights: ["Court marshals", "Winner kit"],
    rules: "FIBA 3x3-inspired rules. Soft-soled shoes only.",
  },
  {
    id: "evt-corporate-football-blr",
    title: "Bengaluru Tech Parks Football League — Matchday",
    type: "corporate-league",
    sport: "Football",
    city: "Bengaluru",
    venue: "Manyata Tech Park Turf",
    date: "2026-10-17",
    startTime: "18:00",
    endTime: "20:30",
    capacity: 22,
    registeredCount: 22,
    fee: 1500,
    description:
      "Corporate 7v7 matchday between registered tech-park teams. Season standings updated after each fixture.",
    status: "closed",
    organizer: "BLR Corp League",
    skillLevel: "Club",
    highlights: ["Team sheets", "Official referee"],
    rules: "Only listed squad players may play. Company ID required at check-in.",
  },
  {
    id: "evt-coaching-football-fundamentals",
    title: "Football Fundamentals — Shooting Clinic",
    type: "coaching-session",
    sport: "Football",
    city: "Pune",
    venue: "TurfZone Baner Field B",
    date: "2026-10-19",
    startTime: "08:00",
    endTime: "09:30",
    capacity: 16,
    registeredCount: 5,
    fee: 450,
    description:
      "Technical clinic focused on striking, finishing patterns, and first touch under pressure. Small groups with feedback.",
    status: "open",
    organizer: "Coach Arjun Mehta",
    skillLevel: "Beginner–Intermediate",
    highlights: ["Video tip sheet", "Cone/drill stations"],
    rules: "Bring turf shoes and a water bottle. Shin guards recommended.",
  },
];

function withCoords(event: PaceeEvent): PaceeEvent {
  const coords = EVENT_COORDS[event.id];
  return coords ? { ...event, ...coords } : { ...event };
}

export function getEvents(): PaceeEvent[] {
  return EVENTS.map(withCoords);
}

export function getEventById(id: string): PaceeEvent | undefined {
  const event = EVENTS.find((item) => item.id === id);
  return event ? withCoords(event) : undefined;
}

export function filterEventsByType(type: EventTypeId | "all" | ""): PaceeEvent[] {
  if (!type || type === "all") return getEvents();
  return getEvents().filter((event) => event.type === type);
}

export function normalizeCityKey(city: string): string {
  const key = city.trim().toLowerCase();
  if (key === "bangalore" || key === "bengaluru") return "bengaluru";
  return key;
}

export function citiesMatch(a: string, b: string): boolean {
  return normalizeCityKey(a) === normalizeCityKey(b);
}

export type EventDiscoverFilters = {
  type?: EventTypeId | "all" | "";
  city?: string | null;
  sport?: string | null;
  /** "all" | "upcoming" | "this-week" */
  dateMode?: "all" | "upcoming" | "this-week";
  /** User GPS; when set, results sort by distance */
  userCoords?: { lat: number; lng: number } | null;
  /** Optional max distance in km when userCoords present */
  maxDistanceKm?: number | null;
};

function eventDistanceKm(
  event: PaceeEvent,
  user: { lat: number; lng: number },
): number | null {
  if (event.lat == null || event.lng == null) return null;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(event.lat - user.lat);
  const dLng = toRad(event.lng - user.lng);
  const lat1 = toRad(user.lat);
  const lat2 = toRad(event.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function startOfTodayLocal(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function endOfWeekLocal(): Date {
  const start = startOfTodayLocal();
  const end = new Date(start);
  end.setDate(end.getDate() + (7 - start.getDay()));
  end.setHours(23, 59, 59, 999);
  return end;
}

export type PaceeEventWithDistance = PaceeEvent & { distanceKm?: number | null };

export function discoverEvents(filters: EventDiscoverFilters = {}): PaceeEventWithDistance[] {
  const {
    type = "all",
    city = null,
    sport = null,
    dateMode = "all",
    userCoords = null,
    maxDistanceKm = null,
  } = filters;

  let list: PaceeEventWithDistance[] = getEvents().map((event) => {
    const distanceKm = userCoords ? eventDistanceKm(event, userCoords) : null;
    return { ...event, distanceKm };
  });

  if (type && type !== "all") {
    list = list.filter((event) => event.type === type);
  }
  if (city?.trim()) {
    list = list.filter((event) => citiesMatch(event.city, city));
  }
  if (sport?.trim()) {
    list = list.filter((event) => event.sport.toLowerCase() === sport.trim().toLowerCase());
  }
  if (dateMode === "upcoming" || dateMode === "this-week") {
    const today = startOfTodayLocal();
    list = list.filter((event) => {
      const day = new Date(`${event.date}T00:00:00`);
      if (Number.isNaN(day.getTime()) || day < today) return false;
      if (dateMode === "this-week") return day <= endOfWeekLocal();
      return true;
    });
  }
  if (userCoords && maxDistanceKm != null && maxDistanceKm > 0) {
    list = list.filter(
      (event) => event.distanceKm != null && event.distanceKm <= maxDistanceKm,
    );
  }

  if (userCoords) {
    list.sort((a, b) => {
      const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const db = b.distanceKm ?? Number.POSITIVE_INFINITY;
      if (da !== db) return da - db;
      return a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
    });
  } else {
    list.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }

  return list;
}

export function listEventCities(): string[] {
  return [...new Set(getEvents().map((event) => event.city))].sort((a, b) => a.localeCompare(b));
}

export function listEventSports(): string[] {
  return [...new Set(getEvents().map((event) => event.sport))].sort((a, b) => a.localeCompare(b));
}

export function eventTypeLabel(type: EventTypeId): string {
  return EVENT_TYPE_LABELS[type];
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

export function formatStatus(status: EventStatus): string {
  if (status === "open") return "Open";
  if (status === "full") return "Full";
  if (status === "cancelled") return "Cancelled";
  return "Closed";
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
  // Google Calendar dates use local floating times when TZ is omitted in template;
  // we pass Asia/Kolkata explicitly via ctz.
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
  { label: "All Events", value: "all" },
  ...EVENT_TYPES.map((type) => ({
    label: EVENT_TYPE_LABELS[type],
    value: type,
  })),
] as const;
