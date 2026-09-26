export type EventStatus =
  | "Registration open"
  | "Confirmed"
  | "Upcoming"
  | "Completed"
  | "Cancelled";

export type VenueEvent = {
  id: string;
  name: string;
  sport: string;
  type: string;
  venue: string;
  date: string;
  time: string;
  teams: string;
  capacity: number;
  registered: number;
  revenue: number;
  status: EventStatus;
};

export const EVENT_STATUSES: EventStatus[] = [
  "Registration open",
  "Confirmed",
  "Upcoming",
  "Completed",
  "Cancelled",
];

export const EVENT_SPORTS = [
  "Football",
  "Badminton",
  "Box Cricket",
  "Padel",
  "Multi-sport",
  "Gym",
] as const;

export const EVENT_TYPES = [
  "Open Match Tournament",
  "Corporate Day",
  "Player Tournament",
  "Private Booking",
  "Internal Challenge",
] as const;

export function nextEventId(events: VenueEvent[]): string {
  const nums = events
    .map((e) => parseInt(e.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 100;
  return `EV-${max + 1}`;
}

const SEED: VenueEvent[] = [
  {
    id: "EV-101",
    name: "Friday Night Football League",
    sport: "Football",
    type: "Open Match Tournament",
    venue: "Turf A",
    date: "2026-09-20",
    time: "19:00",
    teams: "8 teams · 80 players",
    capacity: 80,
    registered: 74,
    revenue: 28000,
    status: "Registration open",
  },
  {
    id: "EV-102",
    name: "Corporate Badminton Challenge",
    sport: "Badminton",
    type: "Corporate Day",
    venue: "Courts 1–3",
    date: "2026-09-21",
    time: "09:00",
    teams: "12 pairs",
    capacity: 24,
    registered: 20,
    revenue: 16800,
    status: "Confirmed",
  },
  {
    id: "EV-103",
    name: "Super-Over Weekend Bash",
    sport: "Box Cricket",
    type: "Player Tournament",
    venue: "Cricket Arena",
    date: "2026-09-28",
    time: "18:00",
    teams: "12 teams · 144 players",
    capacity: 144,
    registered: 96,
    revenue: 57600,
    status: "Registration open",
  },
  {
    id: "EV-104",
    name: "School Sports Day — St. Xavier's",
    sport: "Multi-sport",
    type: "Private Booking",
    venue: "Full Venue",
    date: "2026-10-02",
    time: "08:00",
    teams: "220 students",
    capacity: 220,
    registered: 220,
    revenue: 44000,
    status: "Confirmed",
  },
  {
    id: "EV-105",
    name: "Padel Doubles Open",
    sport: "Padel",
    type: "Open Match Tournament",
    venue: "Padel Court 1",
    date: "2026-10-12",
    time: "10:00",
    teams: "16 pairs",
    capacity: 32,
    registered: 8,
    revenue: 9600,
    status: "Upcoming",
  },
  {
    id: "EV-106",
    name: "Monthly Gym Challenge",
    sport: "Gym",
    type: "Internal Challenge",
    venue: "Fitness Centre",
    date: "2026-09-30",
    time: "07:00",
    teams: "Open to members",
    capacity: 50,
    registered: 31,
    revenue: 0,
    status: "Upcoming",
  },
];

export function getEventsData(): VenueEvent[] {
  return SEED.map((event) => ({ ...event }));
}
