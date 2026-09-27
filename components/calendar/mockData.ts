import type { VenueId } from "@/components/operate/VenueContext";

export type FacilityStatus = "Available" | "Occupied" | "Maintenance" | "Closed" | "Reserved";

export type CalendarItemKind = "booking" | "maintenance" | "block" | "event";

export type BookingLifecycleStatus =
  | "Confirmed"
  | "Checked in"
  | "Hold"
  | "Pending"
  | "Completed"
  | "Cancelled";

export type PaymentStatus = "Paid" | "Pending" | "Partial";

export type ActivityType =
  | "Standard"
  | "Recurring"
  | "Open match"
  | "Corporate"
  | "Membership"
  | "Tournament"
  | "Class"
  | "Maintenance"
  | "Blocking"
  | "Private event";

export type CalendarFacility = {
  id: string;
  name: string;
  sport: string;
  status: FacilityStatus;
};

export type CalendarItem = {
  id: string;
  facilityId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;
  kind: CalendarItemKind;
  title: string;
  customer?: string;
  activityType: ActivityType;
  status?: BookingLifecycleStatus;
  payment?: PaymentStatus;
  players?: number;
  source?: string;
  note?: string;
};

export type VenueCalendarData = {
  facilities: CalendarFacility[];
  items: CalendarItem[];
};

/** Hours shown on the grid (matches reference: 05:00–22:00). */
export const CALENDAR_HOURS = Array.from({ length: 18 }, (_, i) => i + 5);

export const ACTIVITY_FILTER_OPTIONS: ActivityType[] = [
  "Standard",
  "Recurring",
  "Open match",
  "Corporate",
  "Membership",
  "Tournament",
  "Class",
  "Maintenance",
  "Blocking",
  "Private event",
];

export const PAYMENT_FILTER_OPTIONS: PaymentStatus[] = ["Paid", "Pending", "Partial"];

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
  const day = d.getDay(); // 0 Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatDateKey(d);
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function startHourFromTime(time: string): number {
  return parseInt(time.slice(0, 2), 10);
}

function offsetDate(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return formatDateKey(d);
}

function buildArenaItems(today: Date): CalendarItem[] {
  const t0 = offsetDate(today, 0);
  const t1 = offsetDate(today, 1);
  const tm1 = offsetDate(today, -1);
  const t2 = offsetDate(today, 2);

  return [
    {
      id: "a45-c1",
      facilityId: "a45-f1",
      date: t0,
      startTime: "18:00",
      endTime: "19:00",
      kind: "booking",
      title: "Rohan Mehta",
      customer: "Rohan Mehta",
      activityType: "Standard",
      status: "Confirmed",
      payment: "Paid",
      players: 12,
      source: "Member app",
    },
    {
      id: "a45-c2",
      facilityId: "a45-f3",
      date: t0,
      startTime: "19:00",
      endTime: "20:00",
      kind: "booking",
      title: "Ananya Kulkarni",
      customer: "Ananya Kulkarni",
      activityType: "Standard",
      status: "Checked in",
      payment: "Paid",
      players: 4,
      source: "Venue staff",
    },
    {
      id: "a45-c3",
      facilityId: "a45-f2",
      date: t0,
      startTime: "20:00",
      endTime: "22:00",
      kind: "booking",
      title: "BluePeak Technologies",
      customer: "BluePeak Technologies",
      activityType: "Corporate",
      status: "Confirmed",
      payment: "Partial",
      players: 16,
      source: "Corporate account",
      note: "Partial balance ₹2,800",
    },
    {
      id: "a45-c4",
      facilityId: "a45-f5",
      date: t0,
      startTime: "21:00",
      endTime: "22:00",
      kind: "booking",
      title: "Meera Shah",
      customer: "Meera Shah",
      activityType: "Standard",
      status: "Pending",
      payment: "Pending",
      players: 4,
      source: "Walk-in",
    },
    {
      id: "a45-c5",
      facilityId: "a45-f4",
      date: t0,
      startTime: "14:00",
      endTime: "18:00",
      kind: "maintenance",
      title: "Flooring maintenance",
      activityType: "Maintenance",
      note: "Court closed for resurfacing",
    },
    {
      id: "a45-c6",
      facilityId: "a45-f1",
      date: t0,
      startTime: "12:00",
      endTime: "13:00",
      kind: "block",
      title: "Owner hold",
      activityType: "Blocking",
    },
    {
      id: "a45-c7",
      facilityId: "a45-f2",
      date: tm1,
      startTime: "17:00",
      endTime: "18:00",
      kind: "booking",
      title: "Weekend Warriors",
      customer: "Weekend Warriors",
      activityType: "Open match",
      status: "Completed",
      payment: "Paid",
      players: 10,
      source: "Member app",
    },
    {
      id: "a45-c8",
      facilityId: "a45-f3",
      date: t1,
      startTime: "18:00",
      endTime: "19:00",
      kind: "booking",
      title: "Junior academy",
      customer: "Arena Academy",
      activityType: "Class",
      status: "Confirmed",
      payment: "Paid",
      players: 8,
      source: "Venue staff",
    },
    {
      id: "a45-c9",
      facilityId: "a45-f1",
      date: t2,
      startTime: "16:00",
      endTime: "19:00",
      kind: "event",
      title: "Inter-corporate 5s",
      customer: "Venue Tournaments",
      activityType: "Tournament",
      status: "Confirmed",
      payment: "Paid",
      players: 40,
      source: "Corporate account",
    },
    {
      id: "a45-c10",
      facilityId: "a45-f5",
      date: t1,
      startTime: "10:00",
      endTime: "11:00",
      kind: "booking",
      title: "Priya Nair",
      customer: "Priya Nair",
      activityType: "Membership",
      status: "Hold",
      payment: "Pending",
      players: 2,
      source: "Member app",
    },
  ];
}

function buildPuneItems(today: Date): CalendarItem[] {
  const t0 = offsetDate(today, 0);
  const t1 = offsetDate(today, 1);
  const t3 = offsetDate(today, 3);

  return [
    {
      id: "pune-c1",
      facilityId: "pune-f1",
      date: t0,
      startTime: "17:30",
      endTime: "18:30",
      kind: "booking",
      title: "Kedar Joshi",
      customer: "Kedar Joshi",
      activityType: "Standard",
      status: "Checked in",
      payment: "Paid",
      players: 10,
      source: "Member app",
    },
    {
      id: "pune-c2",
      facilityId: "pune-f2",
      date: t0,
      startTime: "18:30",
      endTime: "19:30",
      kind: "booking",
      title: "Neha Patil",
      customer: "Neha Patil",
      activityType: "Standard",
      status: "Confirmed",
      payment: "Pending",
      players: 2,
      source: "Venue staff",
    },
    {
      id: "pune-c3",
      facilityId: "pune-f3",
      date: t0,
      startTime: "19:30",
      endTime: "21:00",
      kind: "booking",
      title: "Deccan Warriors FC",
      customer: "Deccan Warriors FC",
      activityType: "Corporate",
      status: "Confirmed",
      payment: "Partial",
      players: 18,
      source: "Corporate account",
    },
    {
      id: "pune-c4",
      facilityId: "pune-f5",
      date: t0,
      startTime: "09:00",
      endTime: "22:00",
      kind: "maintenance",
      title: "HVAC fault — Court B",
      activityType: "Maintenance",
    },
    {
      id: "pune-c5",
      facilityId: "pune-f4",
      date: t1,
      startTime: "07:00",
      endTime: "08:00",
      kind: "booking",
      title: "Morning doubles",
      customer: "Aditi Rao",
      activityType: "Recurring",
      status: "Confirmed",
      payment: "Paid",
      players: 4,
      source: "Member app",
    },
    {
      id: "pune-c6",
      facilityId: "pune-f3",
      date: t3,
      startTime: "15:00",
      endTime: "18:00",
      kind: "event",
      title: "Pune Futsal Night",
      activityType: "Tournament",
      status: "Confirmed",
      payment: "Paid",
      players: 32,
      source: "Venue staff",
    },
    {
      id: "pune-c7",
      facilityId: "pune-f1",
      date: t0,
      startTime: "12:00",
      endTime: "13:00",
      kind: "block",
      title: "Private use",
      activityType: "Private event",
    },
  ];
}

function buildMumbaiItems(today: Date): CalendarItem[] {
  const t0 = offsetDate(today, 0);
  const t1 = offsetDate(today, 1);
  const tm2 = offsetDate(today, -2);

  return [
    {
      id: "mum-c1",
      facilityId: "mum-f1",
      date: t0,
      startTime: "16:00",
      endTime: "17:00",
      kind: "booking",
      title: "Ishaan Kapoor",
      customer: "Ishaan Kapoor",
      activityType: "Standard",
      status: "Checked in",
      payment: "Paid",
      players: 4,
      source: "Member app",
    },
    {
      id: "mum-c2",
      facilityId: "mum-f3",
      date: t0,
      startTime: "17:00",
      endTime: "18:00",
      kind: "booking",
      title: "Bandra United",
      customer: "Bandra United",
      activityType: "Standard",
      status: "Confirmed",
      payment: "Pending",
      players: 12,
      source: "WhatsApp",
    },
    {
      id: "mum-c3",
      facilityId: "mum-f2",
      date: t0,
      startTime: "18:00",
      endTime: "19:00",
      kind: "booking",
      title: "Sara D'Souza",
      customer: "Sara D'Souza",
      activityType: "Standard",
      status: "Confirmed",
      payment: "Paid",
      players: 4,
      source: "Venue staff",
    },
    {
      id: "mum-c4",
      facilityId: "mum-f3",
      date: t0,
      startTime: "19:00",
      endTime: "20:00",
      kind: "booking",
      title: "Coastline Logistics",
      customer: "Coastline Logistics",
      activityType: "Corporate",
      status: "Confirmed",
      payment: "Partial",
      players: 14,
      source: "Corporate account",
    },
    {
      id: "mum-c5",
      facilityId: "mum-f5",
      date: t0,
      startTime: "10:00",
      endTime: "16:00",
      kind: "maintenance",
      title: "Studio deep clean",
      activityType: "Maintenance",
    },
    {
      id: "mum-c6",
      facilityId: "mum-f2",
      date: t0,
      startTime: "14:00",
      endTime: "15:00",
      kind: "block",
      title: "Monsoon weather hold",
      activityType: "Blocking",
      note: "Canopy sealant curing",
    },
    {
      id: "mum-c7",
      facilityId: "mum-f4",
      date: t1,
      startTime: "11:00",
      endTime: "12:00",
      kind: "booking",
      title: "Rahul Nair",
      customer: "Rahul Nair",
      activityType: "Standard",
      status: "Confirmed",
      payment: "Paid",
      players: 2,
      source: "Walk-in",
    },
    {
      id: "mum-c8",
      facilityId: "mum-f1",
      date: tm2,
      startTime: "19:00",
      endTime: "20:00",
      kind: "event",
      title: "Padél social night",
      activityType: "Private event",
      status: "Completed",
      payment: "Paid",
      players: 16,
      source: "Venue staff",
    },
  ];
}

const FACILITIES: Record<VenueId, CalendarFacility[]> = {
  "arena-45": [
    { id: "a45-f1", name: "Full Football Turf", sport: "Football", status: "Reserved" },
    { id: "a45-f2", name: "Half Turf A", sport: "Football", status: "Reserved" },
    { id: "a45-f3", name: "Badminton Court 1", sport: "Badminton", status: "Occupied" },
    { id: "a45-f4", name: "Badminton Court 2", sport: "Badminton", status: "Maintenance" },
    { id: "a45-f5", name: "Table Tennis Bay", sport: "Table Tennis", status: "Available" },
  ],
  "apex-sports-pune": [
    { id: "pune-f1", name: "Box Cricket Cage", sport: "Cricket", status: "Occupied" },
    { id: "pune-f2", name: "Squash Court", sport: "Squash", status: "Reserved" },
    { id: "pune-f3", name: "Multi-purpose Hall", sport: "Football", status: "Reserved" },
    { id: "pune-f4", name: "Badminton Court A", sport: "Badminton", status: "Available" },
    { id: "pune-f5", name: "Badminton Court B", sport: "Badminton", status: "Closed" },
  ],
  "urban-play-mumbai": [
    { id: "mum-f1", name: "Rooftop Padél 1", sport: "Padél", status: "Occupied" },
    { id: "mum-f2", name: "Rooftop Padél 2", sport: "Padél", status: "Reserved" },
    { id: "mum-f3", name: "Indoor Futsal", sport: "Football", status: "Reserved" },
    { id: "mum-f4", name: "Table Tennis Lounge", sport: "Table Tennis", status: "Available" },
    { id: "mum-f5", name: "Recovery Studio", sport: "Wellness", status: "Maintenance" },
  ],
};

export function getCalendarData(venueId: VenueId, today = new Date()): VenueCalendarData {
  const facilities = FACILITIES[venueId] ?? FACILITIES["arena-45"];
  let items: CalendarItem[];
  switch (venueId) {
    case "apex-sports-pune":
      items = buildPuneItems(today);
      break;
    case "urban-play-mumbai":
      items = buildMumbaiItems(today);
      break;
    default:
      items = buildArenaItems(today);
  }
  return { facilities, items };
}

export type CalendarFiltersState = {
  search: string;
  sport: string;
  facilityId: string;
  activity: string;
  payment: string;
};

export const EMPTY_FILTERS: CalendarFiltersState = {
  search: "",
  sport: "",
  facilityId: "",
  activity: "",
  payment: "",
};

export function filterCalendarItems(
  items: CalendarItem[],
  facilities: CalendarFacility[],
  filters: CalendarFiltersState,
): CalendarItem[] {
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const q = filters.search.trim().toLowerCase();

  return items.filter((item) => {
    const facility = facilityMap.get(item.facilityId);
    if (filters.facilityId && item.facilityId !== filters.facilityId) return false;
    if (filters.sport && facility?.sport !== filters.sport) return false;
    if (filters.activity && item.activityType !== filters.activity) return false;
    if (filters.payment) {
      if (item.kind !== "booking") return false;
      if (item.payment !== filters.payment) return false;
    }
    if (q) {
      const hay = [
        item.title,
        item.customer,
        item.note,
        item.activityType,
        item.status,
        facility?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function hasSlotConflict(
  items: CalendarItem[],
  facilityId: string,
  date: string,
  startHour: number,
  excludeId?: string,
): boolean {
  return items.some((item) => {
    if (excludeId && item.id === excludeId) return false;
    if (item.status === "Cancelled") return false;
    if (item.facilityId !== facilityId || item.date !== date) return false;
    return startHourFromTime(item.startTime) === startHour;
  });
}

export function nextCalendarId(items: CalendarItem[]): string {
  let max = 0;
  for (const item of items) {
    const match = item.id.match(/(\d+)$/);
    if (match) max = Math.max(max, parseInt(match[1], 10));
  }
  return `cal-${max + 1}`;
}
