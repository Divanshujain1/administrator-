import type { VenueId } from "@/components/operate/VenueContext";

export type MatchStatus =
  | "Draft"
  | "Open"
  | "Full"
  | "Live"
  | "Completed"
  | "Cancelled";

export type DisplayMatchStatus = MatchStatus | "Filling Fast";

export type MatchLevel = "Beginner" | "Intermediate" | "Advanced" | "Mixed";

export type PlayerPaymentStatus = "Pending" | "Paid";

export type FacilityOpStatus = "Open" | "Closed" | "Maintenance";

export type MatchPlayer = {
  id: string;
  name: string;
  paymentStatus: PlayerPaymentStatus;
  joinedAt: string;
  checkedIn?: boolean;
};

export type MatchFacility = {
  id: string;
  name: string;
  sport: string;
  status: FacilityOpStatus;
};

export type OpenMatch = {
  id: string;
  venueId: VenueId;
  title: string;
  sport: string;
  facilityId: string;
  facilityName: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  level: MatchLevel;
  capacity: number;
  pricePerPlayer: number;
  status: MatchStatus;
  host: string;
  source: string;
  description: string;
  notes: string;
  players: MatchPlayer[];
  createdAt: string;
};

export type OpenMatchFiltersState = {
  search: string;
  sport: string;
  status: string;
  date: string;
  level: string;
  facility: string;
  customFrom: string;
  customTo: string;
};

export const EMPTY_OPEN_MATCH_FILTERS: OpenMatchFiltersState = {
  search: "",
  sport: "",
  status: "",
  date: "",
  level: "",
  facility: "",
  customFrom: "",
  customTo: "",
};

export const MATCH_LEVELS: MatchLevel[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Mixed",
];

export const LIFECYCLE_STATUSES: MatchStatus[] = [
  "Draft",
  "Open",
  "Full",
  "Live",
  "Completed",
  "Cancelled",
];

export const FILTER_STATUS_OPTIONS: DisplayMatchStatus[] = [
  "Draft",
  "Open",
  "Filling Fast",
  "Full",
  "Live",
  "Completed",
  "Cancelled",
];

export type MockCustomer = { id: string; name: string };

export const MOCK_CUSTOMERS: MockCustomer[] = [
  { id: "c1", name: "Aarav Shah" },
  { id: "c2", name: "Rohan Mehta" },
  { id: "c3", name: "Neha Patil" },
  { id: "c4", name: "Isha Kapoor" },
  { id: "c5", name: "Kabir Nair" },
  { id: "c6", name: "Ananya Rao" },
  { id: "c7", name: "Vikram Desai" },
  { id: "c8", name: "Priya Iyer" },
  { id: "c9", name: "Arjun Malhotra" },
  { id: "c10", name: "Sneha Kulkarni" },
];

export function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, delta: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + delta);
  return formatDateKey(d);
}

export function startOfWeekMonday(key: string): string {
  const d = parseDateKey(key);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatDateKey(d);
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatDisplayDate(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTime12(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  let h = Number(hStr);
  const m = mStr ?? "00";
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

export function durationMinutes(start: string, end: string): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function joinedCount(m: OpenMatch): number {
  return m.players.length;
}

export function remainingSpots(m: OpenMatch): number {
  return Math.max(m.capacity - m.players.length, 0);
}

export function isFillingFast(m: OpenMatch): boolean {
  if (m.status !== "Open") return false;
  const rem = remainingSpots(m);
  if (rem <= 0) return false;
  return rem <= Math.ceil(m.capacity * 0.25);
}

export function displayStatus(m: OpenMatch): DisplayMatchStatus {
  if (
    m.status === "Cancelled" ||
    m.status === "Completed" ||
    m.status === "Draft" ||
    m.status === "Live"
  ) {
    return m.status;
  }
  if (m.status === "Full" || remainingSpots(m) === 0) return "Full";
  if (isFillingFast(m)) return "Filling Fast";
  return "Open";
}

export function joinedRevenue(m: OpenMatch): number {
  return m.players.filter((p) => p.paymentStatus === "Paid").length * m.pricePerPlayer;
}

export function potentialRevenue(m: OpenMatch): number {
  return remainingSpots(m) * m.pricePerPlayer;
}

export function timesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return timeToMinutes(aStart) < timeToMinutes(bEnd) && timeToMinutes(aEnd) > timeToMinutes(bStart);
}

export function isActiveForConflict(m: OpenMatch): boolean {
  return m.status !== "Cancelled" && m.status !== "Completed";
}

export function findFacilityConflict(
  matches: OpenMatch[],
  facilityId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): OpenMatch | null {
  for (const m of matches) {
    if (excludeId && m.id === excludeId) continue;
    if (m.facilityId !== facilityId) continue;
    if (m.date !== date) continue;
    if (!isActiveForConflict(m)) continue;
    if (timesOverlap(startTime, endTime, m.startTime, m.endTime)) return m;
  }
  return null;
}

export function isFacilityUnavailable(f: MatchFacility): boolean {
  return f.status === "Closed" || f.status === "Maintenance";
}

export type OpenMatchMetrics = {
  upcoming: number;
  live: number;
  openSpots: number;
  fillingFast: number;
  revenuePotential: number;
};

function matchStartMs(m: OpenMatch): number {
  const [h, min] = m.startTime.split(":").map(Number);
  const d = parseDateKey(m.date);
  d.setHours(h, min, 0, 0);
  return d.getTime();
}

function matchEndMs(m: OpenMatch): number {
  const [h, min] = m.endTime.split(":").map(Number);
  const d = parseDateKey(m.date);
  d.setHours(h, min, 0, 0);
  return d.getTime();
}

export function isUpcoming(m: OpenMatch, now = new Date()): boolean {
  if (m.status === "Cancelled" || m.status === "Completed" || m.status === "Draft") {
    return false;
  }
  return matchStartMs(m) > now.getTime();
}

export function isLiveNow(m: OpenMatch, now = new Date()): boolean {
  if (m.status === "Live") return true;
  if (m.status === "Cancelled" || m.status === "Completed" || m.status === "Draft") {
    return false;
  }
  const t = now.getTime();
  return matchStartMs(m) <= t && t < matchEndMs(m);
}

export function computeOpenMatchMetrics(
  matches: OpenMatch[],
  now = new Date(),
): OpenMatchMetrics {
  const live = matches.filter((m) => isLiveNow(m, now) || m.status === "Live");
  const openPool = matches.filter(
    (m) =>
      m.status === "Open" ||
      m.status === "Full" ||
      m.status === "Live" ||
      (displayStatus(m) === "Full" && m.status !== "Cancelled"),
  );
  const filling = matches.filter(isFillingFast);

  return {
    upcoming: matches.filter((m) => isUpcoming(m, now)).length,
    live: live.length,
    openSpots: openPool
      .filter((m) => m.status !== "Completed" && m.status !== "Cancelled")
      .reduce((sum, m) => sum + remainingSpots(m), 0),
    fillingFast: filling.length,
    revenuePotential: matches
      .filter(
        (m) =>
          m.status === "Open" ||
          m.status === "Full" ||
          m.status === "Live" ||
          displayStatus(m) === "Filling Fast",
      )
      .filter((m) => m.status !== "Cancelled" && m.status !== "Completed")
      .reduce((sum, m) => sum + potentialRevenue(m), 0),
  };
}

export function filtersAreActive(f: OpenMatchFiltersState): boolean {
  return Boolean(
    f.search ||
      f.sport ||
      f.status ||
      f.date ||
      f.level ||
      f.facility ||
      f.customFrom ||
      f.customTo,
  );
}

export function filterOpenMatches(
  matches: OpenMatch[],
  filters: OpenMatchFiltersState,
  todayKey = formatDateKey(new Date()),
): OpenMatch[] {
  const q = filters.search.trim().toLowerCase();
  const weekStart = startOfWeekMonday(todayKey);
  const weekEnd = addDays(weekStart, 6);

  return matches.filter((m) => {
    if (q) {
      const hay = `${m.title} ${m.id} ${m.facilityName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.sport && m.sport !== filters.sport) return false;
    if (filters.level && m.level !== filters.level) return false;
    if (filters.facility && m.facilityId !== filters.facility) return false;
    if (filters.status) {
      const ds = displayStatus(m);
      if (filters.status === "Filling Fast") {
        if (!isFillingFast(m)) return false;
      } else if (filters.status === "Full") {
        if (ds !== "Full") return false;
      } else if (filters.status === "Open") {
        if (ds !== "Open") return false;
      } else if (m.status !== filters.status && ds !== filters.status) {
        return false;
      }
    }
    if (filters.date === "Today" && m.date !== todayKey) return false;
    if (filters.date === "Tomorrow" && m.date !== addDays(todayKey, 1)) return false;
    if (filters.date === "This Week" && (m.date < weekStart || m.date > weekEnd)) {
      return false;
    }
    if (filters.date === "Upcoming" && !isUpcoming(m)) return false;
    if (filters.date === "Custom") {
      if (filters.customFrom && m.date < filters.customFrom) return false;
      if (filters.customTo && m.date > filters.customTo) return false;
    }
    return true;
  });
}

export function nextMatchId(existing: OpenMatch[]): string {
  let max = 1000;
  for (const m of existing) {
    const n = parseInt(m.id.replace(/\D/g, ""), 10);
    if (!Number.isNaN(n)) max = Math.max(max, n);
  }
  return `OM-${max + 1}`;
}

function player(
  id: string,
  name: string,
  paymentStatus: PlayerPaymentStatus,
  joinedAt: string,
): MatchPlayer {
  return { id, name, paymentStatus, joinedAt };
}

const FACILITIES: Record<VenueId, MatchFacility[]> = {
  "arena-45": [
    { id: "a45-f1", name: "Full Football Turf", sport: "Football", status: "Open" },
    { id: "a45-f2", name: "Half Turf A", sport: "Football", status: "Open" },
    { id: "a45-f3", name: "Badminton Court 1", sport: "Badminton", status: "Open" },
    { id: "a45-f4", name: "Badminton Court 2", sport: "Badminton", status: "Maintenance" },
    { id: "a45-f5", name: "Table Tennis Bay", sport: "Table Tennis", status: "Open" },
    { id: "a45-f7", name: "Pickleball Court", sport: "Pickleball", status: "Closed" },
  ],
  "apex-sports-pune": [
    { id: "pune-f1", name: "Box Cricket Cage", sport: "Cricket", status: "Open" },
    { id: "pune-f2", name: "Squash Court", sport: "Squash", status: "Open" },
    { id: "pune-f3", name: "Multi-purpose Hall", sport: "Multi-sport", status: "Open" },
    { id: "pune-f4", name: "Badminton Court A", sport: "Badminton", status: "Open" },
    { id: "pune-f5", name: "Badminton Court B", sport: "Badminton", status: "Closed" },
    { id: "pune-f7", name: "Basketball Court", sport: "Basketball", status: "Maintenance" },
  ],
  "urban-play-mumbai": [
    { id: "mum-f1", name: "Rooftop Padél 1", sport: "Padél", status: "Open" },
    { id: "mum-f2", name: "Rooftop Padél 2", sport: "Padél", status: "Open" },
    { id: "mum-f3", name: "Indoor Futsal", sport: "Futsal", status: "Open" },
    { id: "mum-f4", name: "Table Tennis Lounge", sport: "Table Tennis", status: "Open" },
    { id: "mum-f5", name: "Recovery Studio", sport: "Wellness", status: "Maintenance" },
    { id: "mum-f6", name: "Basketball Half-Court", sport: "Basketball", status: "Closed" },
  ],
};

export function getMatchFacilities(venueId: VenueId): MatchFacility[] {
  return FACILITIES[venueId] ?? FACILITIES["arena-45"];
}

export function getFacilityById(
  venueId: VenueId,
  facilityId: string,
): MatchFacility | undefined {
  return getMatchFacilities(venueId).find((f) => f.id === facilityId);
}

type SeedDef = {
  id: string;
  title: string;
  facilityId: string;
  dayOffset: number;
  startTime: string;
  endTime: string;
  level: MatchLevel;
  capacity: number;
  pricePerPlayer: number;
  status: MatchStatus;
  description: string;
  notes: string;
  playerNames: { name: string; payment: PlayerPaymentStatus }[];
};

function buildPlayers(
  matchId: string,
  date: string,
  rows: { name: string; payment: PlayerPaymentStatus }[],
): MatchPlayer[] {
  return rows.map((r, i) =>
    player(
      `${matchId}-p${i + 1}`,
      r.name,
      r.payment,
      `${date}T${String(10 + i).padStart(2, "0")}:15:00.000Z`,
    ),
  );
}

function buildVenueMatches(
  venueId: VenueId,
  todayKey: string,
  defs: SeedDef[],
): OpenMatch[] {
  const facilities = getMatchFacilities(venueId);
  return defs.map((def) => {
    const fac = facilities.find((f) => f.id === def.facilityId)!;
    const date = addDays(todayKey, def.dayOffset);
    const players = buildPlayers(def.id, date, def.playerNames);
    return {
      id: def.id,
      venueId,
      title: def.title,
      sport: fac.sport,
      facilityId: fac.id,
      facilityName: fac.name,
      date,
      startTime: def.startTime,
      endTime: def.endTime,
      durationMinutes: durationMinutes(def.startTime, def.endTime),
      level: def.level,
      capacity: def.capacity,
      pricePerPlayer: def.pricePerPlayer,
      status: def.status,
      host: "Venue",
      source: "VenueOS",
      description: def.description,
      notes: def.notes,
      players,
      createdAt: `${addDays(todayKey, Math.min(def.dayOffset, 0))}T08:00:00.000Z`,
    };
  });
}

const ARENA_DEFS: SeedDef[] = [
  {
    id: "OM-1024",
    title: "Saturday Evening Badminton",
    facilityId: "a45-f3",
    dayOffset: 0,
    startTime: "19:00",
    endTime: "20:30",
    level: "Intermediate",
    capacity: 8,
    pricePerPlayer: 180,
    status: "Open",
    description: "Social doubles evening — all skill levels welcome within Intermediate.",
    notes: "Bring your own grip tape if preferred.",
    playerNames: [
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
      { name: "Neha Patil", payment: "Pending" },
      { name: "Isha Kapoor", payment: "Paid" },
      { name: "Kabir Nair", payment: "Paid" },
      { name: "Ananya Rao", payment: "Paid" },
    ],
  },
  {
    id: "OM-1025",
    title: "Morning Football Scrimmage",
    facilityId: "a45-f1",
    dayOffset: 0,
    startTime: "07:00",
    endTime: "08:30",
    level: "Mixed",
    capacity: 14,
    pricePerPlayer: 250,
    status: "Live",
    description: "7-a-side open play on full turf.",
    notes: "",
    playerNames: [
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Priya Iyer", payment: "Paid" },
      { name: "Arjun Malhotra", payment: "Paid" },
      { name: "Sneha Kulkarni", payment: "Paid" },
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Pending" },
      { name: "Kabir Nair", payment: "Paid" },
      { name: "Neha Patil", payment: "Paid" },
    ],
  },
  {
    id: "OM-1026",
    title: "Lunchtime Table Tennis",
    facilityId: "a45-f5",
    dayOffset: 0,
    startTime: "12:30",
    endTime: "13:30",
    level: "Beginner",
    capacity: 4,
    pricePerPlayer: 120,
    status: "Open",
    description: "Quick rotate games — paddles available.",
    notes: "",
    playerNames: [
      { name: "Isha Kapoor", payment: "Paid" },
      { name: "Ananya Rao", payment: "Paid" },
      { name: "Priya Iyer", payment: "Paid" },
    ],
  },
  {
    id: "OM-1027",
    title: "Half Turf Kickabout",
    facilityId: "a45-f2",
    dayOffset: 1,
    startTime: "18:00",
    endTime: "19:30",
    level: "Beginner",
    capacity: 10,
    pricePerPlayer: 200,
    status: "Open",
    description: "Casual football for beginners.",
    notes: "Boots recommended.",
    playerNames: [
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Pending" },
    ],
  },
  {
    id: "OM-1028",
    title: "Full Court Badminton",
    facilityId: "a45-f3",
    dayOffset: 2,
    startTime: "20:00",
    endTime: "21:30",
    level: "Advanced",
    capacity: 8,
    pricePerPlayer: 220,
    status: "Open",
    description: "Competitive doubles — prior experience required.",
    notes: "",
    playerNames: [
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Arjun Malhotra", payment: "Paid" },
      { name: "Kabir Nair", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
      { name: "Neha Patil", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Paid" },
      { name: "Ananya Rao", payment: "Paid" },
      { name: "Priya Iyer", payment: "Paid" },
    ],
  },
  {
    id: "OM-1029",
    title: "Weekend Football Cup Warmup",
    facilityId: "a45-f1",
    dayOffset: 3,
    startTime: "09:00",
    endTime: "10:30",
    level: "Intermediate",
    capacity: 16,
    pricePerPlayer: 280,
    status: "Open",
    description: "Open spots for weekend league warmup.",
    notes: "",
    playerNames: [
      { name: "Sneha Kulkarni", payment: "Paid" },
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Kabir Nair", payment: "Pending" },
    ],
  },
  {
    id: "OM-1030",
    title: "Yesterday Night TT",
    facilityId: "a45-f5",
    dayOffset: -1,
    startTime: "20:00",
    endTime: "21:00",
    level: "Mixed",
    capacity: 4,
    pricePerPlayer: 100,
    status: "Completed",
    description: "Completed evening session.",
    notes: "",
    playerNames: [
      { name: "Neha Patil", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
      { name: "Priya Iyer", payment: "Paid" },
    ],
  },
  {
    id: "OM-1031",
    title: "Cancelled Pickleball Social",
    facilityId: "a45-f3",
    dayOffset: 4,
    startTime: "17:00",
    endTime: "18:00",
    level: "Beginner",
    capacity: 6,
    pricePerPlayer: 150,
    status: "Cancelled",
    description: "Cancelled due to low interest.",
    notes: "Refunds processed offline.",
    playerNames: [{ name: "Ananya Rao", payment: "Paid" }],
  },
  {
    id: "OM-1032",
    title: "Draft: Corporate Badminton",
    facilityId: "a45-f3",
    dayOffset: 5,
    startTime: "16:00",
    endTime: "17:30",
    level: "Mixed",
    capacity: 8,
    pricePerPlayer: 200,
    status: "Draft",
    description: "Corporate block — not published yet.",
    notes: "Awaiting client confirmation.",
    playerNames: [],
  },
  {
    id: "OM-1033",
    title: "Midweek Turf Mix",
    facilityId: "a45-f2",
    dayOffset: 6,
    startTime: "19:30",
    endTime: "21:00",
    level: "Mixed",
    capacity: 12,
    pricePerPlayer: 220,
    status: "Open",
    description: "Open half-turf session.",
    notes: "",
    playerNames: [
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Sneha Kulkarni", payment: "Pending" },
      { name: "Arjun Malhotra", payment: "Paid" },
    ],
  },
];

const PUNE_DEFS: SeedDef[] = [
  {
    id: "OM-2101",
    title: "Evening Box Cricket",
    facilityId: "pune-f1",
    dayOffset: 0,
    startTime: "20:00",
    endTime: "21:30",
    level: "Intermediate",
    capacity: 12,
    pricePerPlayer: 300,
    status: "Open",
    description: "Cage cricket open match.",
    notes: "",
    playerNames: [
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
      { name: "Kabir Nair", payment: "Paid" },
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Arjun Malhotra", payment: "Paid" },
      { name: "Neha Patil", payment: "Pending" },
      { name: "Priya Iyer", payment: "Paid" },
      { name: "Ananya Rao", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Paid" },
    ],
  },
  {
    id: "OM-2102",
    title: "Squash Ladder Live",
    facilityId: "pune-f2",
    dayOffset: 0,
    startTime: "07:30",
    endTime: "08:30",
    level: "Advanced",
    capacity: 4,
    pricePerPlayer: 350,
    status: "Live",
    description: "Morning ladder matches in progress.",
    notes: "",
    playerNames: [
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Arjun Malhotra", payment: "Paid" },
      { name: "Kabir Nair", payment: "Paid" },
    ],
  },
  {
    id: "OM-2103",
    title: "Badminton Court A Open",
    facilityId: "pune-f4",
    dayOffset: 1,
    startTime: "18:00",
    endTime: "19:30",
    level: "Beginner",
    capacity: 8,
    pricePerPlayer: 160,
    status: "Open",
    description: "Beginner-friendly doubles.",
    notes: "",
    playerNames: [
      { name: "Neha Patil", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Pending" },
    ],
  },
  {
    id: "OM-2104",
    title: "Hall Multi-sport Mix",
    facilityId: "pune-f3",
    dayOffset: 2,
    startTime: "17:00",
    endTime: "18:30",
    level: "Mixed",
    capacity: 16,
    pricePerPlayer: 140,
    status: "Open",
    description: "Rotate volleyball and badminton.",
    notes: "",
    playerNames: [
      { name: "Sneha Kulkarni", payment: "Paid" },
      { name: "Priya Iyer", payment: "Paid" },
      { name: "Ananya Rao", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
    ],
  },
  {
    id: "OM-2105",
    title: "Full Badminton Session",
    facilityId: "pune-f4",
    dayOffset: 0,
    startTime: "21:00",
    endTime: "22:00",
    level: "Intermediate",
    capacity: 6,
    pricePerPlayer: 180,
    status: "Open",
    description: "Late evening court A.",
    notes: "",
    playerNames: [
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
      { name: "Neha Patil", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Paid" },
      { name: "Kabir Nair", payment: "Paid" },
      { name: "Ananya Rao", payment: "Paid" },
    ],
  },
  {
    id: "OM-2106",
    title: "Completed Squash Clinic",
    facilityId: "pune-f2",
    dayOffset: -1,
    startTime: "19:00",
    endTime: "20:00",
    level: "Beginner",
    capacity: 4,
    pricePerPlayer: 300,
    status: "Completed",
    description: "Intro clinic finished.",
    notes: "",
    playerNames: [
      { name: "Priya Iyer", payment: "Paid" },
      { name: "Sneha Kulkarni", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Paid" },
    ],
  },
  {
    id: "OM-2107",
    title: "Cancelled Cage Night",
    facilityId: "pune-f1",
    dayOffset: 3,
    startTime: "21:00",
    endTime: "22:30",
    level: "Mixed",
    capacity: 12,
    pricePerPlayer: 280,
    status: "Cancelled",
    description: "Weather-related cancel.",
    notes: "",
    playerNames: [],
  },
  {
    id: "OM-2108",
    title: "Draft: Academy Showcase",
    facilityId: "pune-f3",
    dayOffset: 7,
    startTime: "10:00",
    endTime: "12:00",
    level: "Advanced",
    capacity: 20,
    pricePerPlayer: 100,
    status: "Draft",
    description: "Internal draft only.",
    notes: "",
    playerNames: [],
  },
  {
    id: "OM-2109",
    title: "Weekend Cricket Open",
    facilityId: "pune-f1",
    dayOffset: 5,
    startTime: "08:00",
    endTime: "10:00",
    level: "Intermediate",
    capacity: 14,
    pricePerPlayer: 320,
    status: "Open",
    description: "Saturday morning cage.",
    notes: "",
    playerNames: [
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Arjun Malhotra", payment: "Paid" },
    ],
  },
];

const MUM_DEFS: SeedDef[] = [
  {
    id: "OM-3201",
    title: "Rooftop Padél Social",
    facilityId: "mum-f1",
    dayOffset: 0,
    startTime: "18:30",
    endTime: "20:00",
    level: "Intermediate",
    capacity: 8,
    pricePerPlayer: 400,
    status: "Open",
    description: "Sunset padél on court 1.",
    notes: "Rackets available for rent.",
    playerNames: [
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Neha Patil", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Pending" },
      { name: "Ananya Rao", payment: "Paid" },
      { name: "Priya Iyer", payment: "Paid" },
    ],
  },
  {
    id: "OM-3202",
    title: "Futsal Live Block",
    facilityId: "mum-f3",
    dayOffset: 0,
    startTime: "07:00",
    endTime: "08:00",
    level: "Mixed",
    capacity: 10,
    pricePerPlayer: 220,
    status: "Live",
    description: "Morning futsal in progress.",
    notes: "",
    playerNames: [
      { name: "Kabir Nair", payment: "Paid" },
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Arjun Malhotra", payment: "Paid" },
      { name: "Sneha Kulkarni", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
    ],
  },
  {
    id: "OM-3203",
    title: "Padél Court 2 Open",
    facilityId: "mum-f2",
    dayOffset: 1,
    startTime: "19:00",
    endTime: "20:30",
    level: "Beginner",
    capacity: 8,
    pricePerPlayer: 380,
    status: "Open",
    description: "Intro session for new players.",
    notes: "",
    playerNames: [
      { name: "Priya Iyer", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Pending" },
    ],
  },
  {
    id: "OM-3204",
    title: "TT Lounge Rotate",
    facilityId: "mum-f4",
    dayOffset: 2,
    startTime: "12:00",
    endTime: "13:00",
    level: "Mixed",
    capacity: 6,
    pricePerPlayer: 90,
    status: "Open",
    description: "Lunch rotate.",
    notes: "",
    playerNames: [
      { name: "Ananya Rao", payment: "Paid" },
      { name: "Neha Patil", payment: "Paid" },
      { name: "Aarav Shah", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
      { name: "Kabir Nair", payment: "Paid" },
    ],
  },
  {
    id: "OM-3205",
    title: "Full Padél Night",
    facilityId: "mum-f1",
    dayOffset: 3,
    startTime: "21:00",
    endTime: "22:30",
    level: "Advanced",
    capacity: 4,
    pricePerPlayer: 450,
    status: "Open",
    description: "Competitive night slot.",
    notes: "",
    playerNames: [
      { name: "Vikram Desai", payment: "Paid" },
      { name: "Arjun Malhotra", payment: "Paid" },
      { name: "Kabir Nair", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
    ],
  },
  {
    id: "OM-3206",
    title: "Completed Futsal",
    facilityId: "mum-f3",
    dayOffset: -1,
    startTime: "20:00",
    endTime: "21:00",
    level: "Intermediate",
    capacity: 10,
    pricePerPlayer: 200,
    status: "Completed",
    description: "Yesterday evening finished.",
    notes: "",
    playerNames: [
      { name: "Sneha Kulkarni", payment: "Paid" },
      { name: "Priya Iyer", payment: "Paid" },
      { name: "Neha Patil", payment: "Paid" },
      { name: "Isha Kapoor", payment: "Paid" },
    ],
  },
  {
    id: "OM-3207",
    title: "Cancelled Rooftop",
    facilityId: "mum-f2",
    dayOffset: 4,
    startTime: "17:00",
    endTime: "18:00",
    level: "Mixed",
    capacity: 8,
    pricePerPlayer: 350,
    status: "Cancelled",
    description: "High wind cancel.",
    notes: "",
    playerNames: [{ name: "Aarav Shah", payment: "Pending" }],
  },
  {
    id: "OM-3208",
    title: "Draft: Brand Night",
    facilityId: "mum-f1",
    dayOffset: 8,
    startTime: "19:00",
    endTime: "21:00",
    level: "Mixed",
    capacity: 12,
    pricePerPlayer: 0,
    status: "Draft",
    description: "Sponsored draft event.",
    notes: "Do not publish.",
    playerNames: [],
  },
  {
    id: "OM-3209",
    title: "Weekend Futsal Open",
    facilityId: "mum-f3",
    dayOffset: 6,
    startTime: "09:00",
    endTime: "10:30",
    level: "Beginner",
    capacity: 12,
    pricePerPlayer: 180,
    status: "Open",
    description: "Weekend morning open play.",
    notes: "",
    playerNames: [
      { name: "Ananya Rao", payment: "Paid" },
      { name: "Rohan Mehta", payment: "Paid" },
      { name: "Kabir Nair", payment: "Pending" },
    ],
  },
];

export function getOpenMatchesData(
  venueId: VenueId,
  today = new Date(),
): { facilities: MatchFacility[]; matches: OpenMatch[] } {
  const todayKey = formatDateKey(today);
  const facilities = getMatchFacilities(venueId);
  const defs =
    venueId === "apex-sports-pune"
      ? PUNE_DEFS
      : venueId === "urban-play-mumbai"
        ? MUM_DEFS
        : ARENA_DEFS;
  const matches = buildVenueMatches(venueId, todayKey, defs).map((m) => ({
    ...m,
    players: m.players.map((p) => ({ ...p })),
  }));
  return { facilities, matches };
}
