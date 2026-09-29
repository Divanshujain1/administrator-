import type { VenueId } from "@/components/operate/VenueContext";

export type FacilityType = "Court" | "Field" | "Pitch" | "Other";
export type FacilityEnvironment = "Indoor" | "Outdoor";
export type FacilityStatus = "Open" | "Closed" | "Maintenance" | "Archived";

export type FacilityClosure = {
  id: string;
  facilityId: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
};

export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type DayHours = { open: string; close: string } | "Closed";

export type Facility = {
  id: string;
  code: string;
  venueId: VenueId;
  name: string;
  sport: string;
  type: FacilityType;
  environment: FacilityEnvironment;
  status: FacilityStatus;
  capacity: number;
  description: string;
  operatingHours: Record<Weekday, DayHours>;
  basePrice: number;
  peakPrice: number;
  offPeakPrice: number;
  todayClosure?: boolean;
};

export type FacilityFiltersState = {
  search: string;
  sport: string;
  status: string;
  type: string;
  availability: string;
};

export const EMPTY_FACILITY_FILTERS: FacilityFiltersState = {
  search: "",
  sport: "",
  status: "",
  type: "",
  availability: "",
};

export const FACILITY_TYPES: FacilityType[] = ["Court", "Field", "Pitch", "Other"];
export const FACILITY_STATUSES: FacilityStatus[] = [
  "Open",
  "Closed",
  "Maintenance",
  "Archived",
];

export function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function nextClosureId(existing: FacilityClosure[]): string {
  return `CL-${existing.length + 1}`;
}
export const WEEKDAYS: Weekday[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatDayHours(hours: DayHours): string {
  if (hours === "Closed") return "Closed";
  return `${hours.open} – ${hours.close}`;
}

export function todayWeekday(date = new Date()): Weekday {
  const map: Weekday[] = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  return map[date.getDay()];
}

export function isAvailableToday(f: Facility): boolean {
  return f.status === "Open" && !f.todayClosure;
}

export function todayAvailabilityLabel(f: Facility): string {
  if (f.status === "Archived") return "Archived";
  if (f.status === "Maintenance") return "Maintenance";
  if (f.status === "Closed" || f.todayClosure) return "Closed today";
  return "Available";
}

function weekHours(
  open: string,
  close: string,
  sunday?: DayHours,
): Record<Weekday, DayHours> {
  const day: DayHours = { open, close };
  return {
    monday: day,
    tuesday: day,
    wednesday: day,
    thursday: day,
    friday: day,
    saturday: day,
    sunday: sunday ?? day,
  };
}

const ARENA: Facility[] = [
  {
    id: "a45-f1",
    code: "FAC-001",
    venueId: "arena-45",
    name: "Full Football Turf",
    sport: "Football",
    type: "Field",
    environment: "Outdoor",
    status: "Open",
    capacity: 22,
    description: "Full-size artificial turf for matches and corporate bookings.",
    operatingHours: weekHours("06:00", "23:00"),
    basePrice: 3500,
    peakPrice: 4500,
    offPeakPrice: 2800,
  },
  {
    id: "a45-f2",
    code: "FAC-002",
    venueId: "arena-45",
    name: "Half Turf A",
    sport: "Football",
    type: "Field",
    environment: "Outdoor",
    status: "Open",
    capacity: 12,
    description: "Half-pitch turf for smaller groups and training.",
    operatingHours: weekHours("06:00", "23:00"),
    basePrice: 2000,
    peakPrice: 2600,
    offPeakPrice: 1600,
  },
  {
    id: "a45-f3",
    code: "FAC-003",
    venueId: "arena-45",
    name: "Badminton Court 1",
    sport: "Badminton",
    type: "Court",
    environment: "Indoor",
    status: "Open",
    capacity: 4,
    description: "Indoor synthetic court with LED lighting.",
    operatingHours: weekHours("05:30", "22:30"),
    basePrice: 800,
    peakPrice: 1000,
    offPeakPrice: 600,
  },
  {
    id: "a45-f4",
    code: "FAC-004",
    venueId: "arena-45",
    name: "Badminton Court 2",
    sport: "Badminton",
    type: "Court",
    environment: "Indoor",
    status: "Maintenance",
    capacity: 4,
    description: "Indoor court — flooring maintenance in progress.",
    operatingHours: weekHours("05:30", "22:30"),
    basePrice: 800,
    peakPrice: 1000,
    offPeakPrice: 600,
    todayClosure: true,
  },
  {
    id: "a45-f5",
    code: "FAC-005",
    venueId: "arena-45",
    name: "Table Tennis Bay",
    sport: "Table Tennis",
    type: "Other",
    environment: "Indoor",
    status: "Open",
    capacity: 8,
    description: "Two competition tables with seating for spectators.",
    operatingHours: weekHours("07:00", "22:00"),
    basePrice: 600,
    peakPrice: 750,
    offPeakPrice: 450,
  },
  {
    id: "a45-f6",
    code: "FAC-006",
    venueId: "arena-45",
    name: "Cricket Nets",
    sport: "Cricket",
    type: "Pitch",
    environment: "Outdoor",
    status: "Open",
    capacity: 6,
    description: "Two net lanes with bowling machine access.",
    operatingHours: weekHours("06:00", "21:00", "Closed"),
    basePrice: 900,
    peakPrice: 1200,
    offPeakPrice: 700,
  },
  {
    id: "a45-f7",
    code: "FAC-007",
    venueId: "arena-45",
    name: "Pickleball Court",
    sport: "Pickleball",
    type: "Court",
    environment: "Outdoor",
    status: "Closed",
    capacity: 4,
    description: "Marked pickleball court — temporarily closed for resurfacing.",
    operatingHours: weekHours("06:00", "22:00"),
    basePrice: 700,
    peakPrice: 900,
    offPeakPrice: 550,
    todayClosure: true,
  },
];

const PUNE: Facility[] = [
  {
    id: "pune-f1",
    code: "FAC-101",
    venueId: "apex-sports-pune",
    name: "Box Cricket Cage",
    sport: "Cricket",
    type: "Other",
    environment: "Indoor",
    status: "Open",
    capacity: 12,
    description: "Enclosed box cricket with netting and scoreboard.",
    operatingHours: weekHours("06:00", "23:00"),
    basePrice: 1500,
    peakPrice: 1900,
    offPeakPrice: 1200,
  },
  {
    id: "pune-f2",
    code: "FAC-102",
    venueId: "apex-sports-pune",
    name: "Squash Court",
    sport: "Squash",
    type: "Court",
    environment: "Indoor",
    status: "Open",
    capacity: 2,
    description: "Glass-back squash court.",
    operatingHours: weekHours("06:00", "22:00"),
    basePrice: 900,
    peakPrice: 1100,
    offPeakPrice: 700,
  },
  {
    id: "pune-f3",
    code: "FAC-103",
    venueId: "apex-sports-pune",
    name: "Multi-purpose Hall",
    sport: "Football",
    type: "Field",
    environment: "Indoor",
    status: "Open",
    capacity: 20,
    description: "Indoor hall for futsal, events, and academy batches.",
    operatingHours: weekHours("05:30", "22:30"),
    basePrice: 3000,
    peakPrice: 3800,
    offPeakPrice: 2400,
  },
  {
    id: "pune-f4",
    code: "FAC-104",
    venueId: "apex-sports-pune",
    name: "Badminton Court A",
    sport: "Badminton",
    type: "Court",
    environment: "Indoor",
    status: "Open",
    capacity: 4,
    description: "Premium indoor court with AC.",
    operatingHours: weekHours("06:00", "22:00"),
    basePrice: 700,
    peakPrice: 900,
    offPeakPrice: 550,
  },
  {
    id: "pune-f5",
    code: "FAC-105",
    venueId: "apex-sports-pune",
    name: "Badminton Court B",
    sport: "Badminton",
    type: "Court",
    environment: "Indoor",
    status: "Closed",
    capacity: 4,
    description: "Closed due to HVAC fault.",
    operatingHours: weekHours("06:00", "22:00"),
    basePrice: 700,
    peakPrice: 900,
    offPeakPrice: 550,
    todayClosure: true,
  },
  {
    id: "pune-f6",
    code: "FAC-106",
    venueId: "apex-sports-pune",
    name: "Tennis Court 1",
    sport: "Tennis",
    type: "Court",
    environment: "Outdoor",
    status: "Open",
    capacity: 4,
    description: "Hard court with floodlights.",
    operatingHours: weekHours("06:00", "21:00"),
    basePrice: 1200,
    peakPrice: 1500,
    offPeakPrice: 900,
  },
  {
    id: "pune-f7",
    code: "FAC-107",
    venueId: "apex-sports-pune",
    name: "Basketball Court",
    sport: "Basketball",
    type: "Court",
    environment: "Outdoor",
    status: "Maintenance",
    capacity: 10,
    description: "Outdoor half-court — hoop replacement underway.",
    operatingHours: weekHours("06:00", "22:00"),
    basePrice: 1000,
    peakPrice: 1300,
    offPeakPrice: 800,
    todayClosure: true,
  },
];

const MUMBAI: Facility[] = [
  {
    id: "mum-f1",
    code: "FAC-201",
    venueId: "urban-play-mumbai",
    name: "Rooftop Padél 1",
    sport: "Padél",
    type: "Court",
    environment: "Outdoor",
    status: "Open",
    capacity: 4,
    description: "Rooftop padél court with canopy cover.",
    operatingHours: weekHours("07:00", "21:00"),
    basePrice: 1400,
    peakPrice: 1800,
    offPeakPrice: 1100,
  },
  {
    id: "mum-f2",
    code: "FAC-202",
    venueId: "urban-play-mumbai",
    name: "Rooftop Padél 2",
    sport: "Padél",
    type: "Court",
    environment: "Outdoor",
    status: "Open",
    capacity: 4,
    description: "Second rooftop padél court.",
    operatingHours: weekHours("07:00", "21:00"),
    basePrice: 1400,
    peakPrice: 1800,
    offPeakPrice: 1100,
    todayClosure: true,
  },
  {
    id: "mum-f3",
    code: "FAC-203",
    venueId: "urban-play-mumbai",
    name: "Indoor Futsal",
    sport: "Football",
    type: "Field",
    environment: "Indoor",
    status: "Open",
    capacity: 14,
    description: "Indoor futsal pitch for leagues and corporates.",
    operatingHours: weekHours("06:00", "23:00"),
    basePrice: 3200,
    peakPrice: 4000,
    offPeakPrice: 2600,
  },
  {
    id: "mum-f4",
    code: "FAC-204",
    venueId: "urban-play-mumbai",
    name: "Table Tennis Lounge",
    sport: "Table Tennis",
    type: "Other",
    environment: "Indoor",
    status: "Open",
    capacity: 8,
    description: "Lounge-style TT area with three tables.",
    operatingHours: weekHours("08:00", "22:00"),
    basePrice: 400,
    peakPrice: 550,
    offPeakPrice: 300,
  },
  {
    id: "mum-f5",
    code: "FAC-205",
    venueId: "urban-play-mumbai",
    name: "Recovery Studio",
    sport: "Wellness",
    type: "Other",
    environment: "Indoor",
    status: "Maintenance",
    capacity: 6,
    description: "Recovery / physio studio — deep clean in progress.",
    operatingHours: weekHours("08:00", "20:00"),
    basePrice: 800,
    peakPrice: 1000,
    offPeakPrice: 650,
    todayClosure: true,
  },
  {
    id: "mum-f6",
    code: "FAC-206",
    venueId: "urban-play-mumbai",
    name: "Basketball Half-Court",
    sport: "Basketball",
    type: "Court",
    environment: "Outdoor",
    status: "Closed",
    capacity: 8,
    description: "Outdoor half-court currently closed.",
    operatingHours: weekHours("06:00", "21:00"),
    basePrice: 900,
    peakPrice: 1100,
    offPeakPrice: 700,
    todayClosure: true,
  },
];

const BY_VENUE: Record<VenueId, Facility[]> = {
  "arena-45": ARENA,
  "apex-sports-pune": PUNE,
  "urban-play-mumbai": MUMBAI,
};

export type ClosureImpact = {
  upcomingBookings: number;
  openMatches: number;
  paidValue: number;
};

const MOCK_IMPACT: Record<string, ClosureImpact> = {
  "a45-f1": { upcomingBookings: 3, openMatches: 1, paidValue: 7200 },
  "a45-f2": { upcomingBookings: 2, openMatches: 0, paidValue: 2800 },
  "a45-f3": { upcomingBookings: 4, openMatches: 0, paidValue: 2400 },
  "a45-f4": { upcomingBookings: 0, openMatches: 0, paidValue: 0 },
  "a45-f5": { upcomingBookings: 2, openMatches: 0, paidValue: 900 },
  "a45-f6": { upcomingBookings: 1, openMatches: 0, paidValue: 900 },
  "a45-f7": { upcomingBookings: 0, openMatches: 0, paidValue: 0 },
  "pune-f1": { upcomingBookings: 2, openMatches: 1, paidValue: 3300 },
  "pune-f2": { upcomingBookings: 2, openMatches: 0, paidValue: 900 },
  "pune-f3": { upcomingBookings: 3, openMatches: 0, paidValue: 12000 },
  "pune-f4": { upcomingBookings: 3, openMatches: 0, paidValue: 2100 },
  "pune-f5": { upcomingBookings: 0, openMatches: 0, paidValue: 0 },
  "pune-f6": { upcomingBookings: 1, openMatches: 0, paidValue: 1200 },
  "pune-f7": { upcomingBookings: 0, openMatches: 0, paidValue: 0 },
  "mum-f1": { upcomingBookings: 3, openMatches: 0, paidValue: 4200 },
  "mum-f2": { upcomingBookings: 1, openMatches: 0, paidValue: 1400 },
  "mum-f3": { upcomingBookings: 4, openMatches: 1, paidValue: 9200 },
  "mum-f4": { upcomingBookings: 2, openMatches: 0, paidValue: 800 },
  "mum-f5": { upcomingBookings: 0, openMatches: 0, paidValue: 0 },
  "mum-f6": { upcomingBookings: 0, openMatches: 0, paidValue: 0 },
};

export function getFacilitiesData(venueId: VenueId): Facility[] {
  return (BY_VENUE[venueId] ?? ARENA).map((f) => ({
    ...f,
    operatingHours: { ...f.operatingHours },
  }));
}

export function getMockClosureImpact(facilityId: string): ClosureImpact {
  return (
    MOCK_IMPACT[facilityId] ?? {
      upcomingBookings: 1,
      openMatches: 0,
      paidValue: 500,
    }
  );
}

export type FacilityMetrics = {
  total: number;
  open: number;
  closed: number;
  maintenance: number;
  availableToday: number;
};

export function computeFacilityMetrics(facilities: Facility[]): FacilityMetrics {
  return {
    total: facilities.length,
    open: facilities.filter((f) => f.status === "Open").length,
    closed: facilities.filter((f) => f.status === "Closed").length,
    maintenance: facilities.filter((f) => f.status === "Maintenance").length,
    availableToday: facilities.filter(isAvailableToday).length,
  };
}

export function filterFacilities(
  facilities: Facility[],
  filters: FacilityFiltersState,
): Facility[] {
  const q = filters.search.trim().toLowerCase();
  return facilities.filter((f) => {
    if (q) {
      const hay = `${f.name} ${f.id} ${f.code}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.sport && f.sport !== filters.sport) return false;
    if (filters.status && f.status !== filters.status) return false;
    if (filters.type && f.type !== filters.type) return false;
    if (filters.availability === "available" && !isAvailableToday(f)) return false;
    if (filters.availability === "unavailable" && isAvailableToday(f)) return false;
    return true;
  });
}

export function filtersAreActive(filters: FacilityFiltersState): boolean {
  return Boolean(
    filters.search ||
      filters.sport ||
      filters.status ||
      filters.type ||
      filters.availability,
  );
}

export function nextFacilityIds(
  existing: Facility[],
  venueId: VenueId,
): { id: string; code: string } {
  const prefix =
    venueId === "arena-45" ? "a45-f" : venueId === "apex-sports-pune" ? "pune-f" : "mum-f";
  let max = 0;
  for (const f of existing) {
    const m = f.id.match(/(\d+)$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  const next = max + 1;
  const codePrefix =
    venueId === "arena-45" ? "FAC-" : venueId === "apex-sports-pune" ? "FAC-1" : "FAC-2";
  return {
    id: `${prefix}${next}`,
    code: `${codePrefix}${String(existing.length + 1).padStart(2, "0")}`,
  };
}

export function defaultWeekHours(
  open = "06:00",
  close = "22:00",
): Record<Weekday, DayHours> {
  return weekHours(open, close);
}
