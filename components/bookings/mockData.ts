import type { VenueId } from "@/components/operate/VenueContext";

export type BookingStatus =
  | "Draft"
  | "Hold"
  | "Pending"
  | "Confirmed"
  | "Checked In"
  | "In Progress"
  | "Completed"
  | "Cancelled"
  | "No Show";

export type PaymentStatus = "Paid" | "Partially Paid" | "Pending" | "Refunded";

export type BookingSource = "Walk-in" | "Website" | "Staff" | "Member App" | "Phone";

export type BookingCustomer = {
  name: string;
  phone: string;
  email: string;
};

export type BookingFacility = {
  id: string;
  name: string;
  sport: string;
};

export type Booking = {
  id: string;
  venueId: VenueId;
  customer: BookingCustomer;
  facilityId: string;
  facilityName: string;
  sport: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  activityType: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  paidAmount: number;
  players: number;
  source: BookingSource;
  notes?: string;
  createdAt: string;
  createdBy: string;
};

export type DatePreset = "today" | "tomorrow" | "week" | "custom";

export type BookingFiltersState = {
  search: string;
  datePreset: DatePreset;
  customDate: string;
  status: string;
  payment: string;
  facilityId: string;
  activity: string;
  source: string;
};

export const EMPTY_BOOKING_FILTERS: BookingFiltersState = {
  search: "",
  datePreset: "today",
  customDate: "",
  status: "",
  payment: "",
  facilityId: "",
  activity: "",
  source: "",
};

export const BOOKING_STATUSES: BookingStatus[] = [
  "Draft",
  "Hold",
  "Pending",
  "Confirmed",
  "Checked In",
  "In Progress",
  "Completed",
  "Cancelled",
  "No Show",
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "Paid",
  "Partially Paid",
  "Pending",
  "Refunded",
];

export const BOOKING_SOURCES: BookingSource[] = [
  "Walk-in",
  "Website",
  "Staff",
  "Member App",
  "Phone",
];

export const FACILITIES_BY_VENUE: Record<VenueId, BookingFacility[]> = {
  "arena-45": [
    { id: "a45-f1", name: "Full Football Turf", sport: "Football" },
    { id: "a45-f2", name: "Half Turf A", sport: "Football" },
    { id: "a45-f3", name: "Badminton Court 1", sport: "Badminton" },
    { id: "a45-f4", name: "Badminton Court 2", sport: "Badminton" },
    { id: "a45-f5", name: "Table Tennis Bay", sport: "Table Tennis" },
  ],
  "apex-sports-pune": [
    { id: "pune-f1", name: "Box Cricket Cage", sport: "Cricket" },
    { id: "pune-f2", name: "Squash Court", sport: "Squash" },
    { id: "pune-f3", name: "Multi-purpose Hall", sport: "Football" },
    { id: "pune-f4", name: "Badminton Court A", sport: "Badminton" },
    { id: "pune-f5", name: "Badminton Court B", sport: "Badminton" },
  ],
  "urban-play-mumbai": [
    { id: "mum-f1", name: "Rooftop Padél 1", sport: "Padél" },
    { id: "mum-f2", name: "Rooftop Padél 2", sport: "Padél" },
    { id: "mum-f3", name: "Indoor Futsal", sport: "Football" },
    { id: "mum-f4", name: "Table Tennis Lounge", sport: "Table Tennis" },
    { id: "mum-f5", name: "Recovery Studio", sport: "Wellness" },
  ],
};

export const MOCK_CUSTOMERS: BookingCustomer[] = [
  { name: "Rohan Mehta", phone: "+91 98765 43210", email: "rohan.m@email.com" },
  { name: "Ananya Kulkarni", phone: "+91 98220 11884", email: "ananya.k@email.com" },
  { name: "BluePeak Technologies", phone: "+91 80 4123 9988", email: "ops@bluepeak.in" },
  { name: "Meera Shah", phone: "+91 99001 22334", email: "meera.shah@email.com" },
  { name: "Suresh Iyer", phone: "+91 98450 77665", email: "suresh.i@email.com" },
  { name: "Kedar Joshi", phone: "+91 97654 00112", email: "kedar.j@email.com" },
  { name: "Neha Patil", phone: "+91 98810 44556", email: "neha.p@email.com" },
  { name: "Deccan Warriors FC", phone: "+91 20 2553 4411", email: "bookings@deccanfc.in" },
  { name: "Ishaan Kapoor", phone: "+91 98111 90909", email: "ishaan.k@email.com" },
  { name: "Bandra United", phone: "+91 22 2640 7788", email: "play@bandraunited.in" },
  { name: "Sara D'Souza", phone: "+91 98201 33445", email: "sara.d@email.com" },
  { name: "Priya Nair", phone: "+91 97411 55667", email: "priya.n@email.com" },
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

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function durationMinutes(start: string, end: string): number {
  return Math.max(timeToMinutes(end) - timeToMinutes(start), 0);
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function outstandingAmount(b: Booking): number {
  return Math.max(b.totalAmount - b.paidAmount, 0);
}

type SeedRow = {
  id: string;
  customer: BookingCustomer;
  facilityId: string;
  dayOffset: number;
  start: string;
  end: string;
  activityType: string;
  status: BookingStatus;
  payment: PaymentStatus;
  total: number;
  paid: number;
  players: number;
  source: BookingSource;
  notes?: string;
  createdBy: string;
};

function buildBookings(
  venueId: VenueId,
  rows: SeedRow[],
  today: Date,
): Booking[] {
  const facilities = FACILITIES_BY_VENUE[venueId];
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const todayKey = formatDateKey(today);

  return rows.map((row) => {
    const facility = facilityMap.get(row.facilityId)!;
    const date = addDays(todayKey, row.dayOffset);
    return {
      id: row.id,
      venueId,
      customer: row.customer,
      facilityId: facility.id,
      facilityName: facility.name,
      sport: facility.sport,
      date,
      startTime: row.start,
      endTime: row.end,
      durationMinutes: durationMinutes(row.start, row.end),
      activityType: row.activityType,
      status: row.status,
      paymentStatus: row.payment,
      totalAmount: row.total,
      paidAmount: row.paid,
      players: row.players,
      source: row.source,
      notes: row.notes,
      createdAt: `${addDays(todayKey, Math.min(row.dayOffset, 0) - 1)}T10:00:00`,
      createdBy: row.createdBy,
    };
  });
}

function arenaRows(): SeedRow[] {
  const c = MOCK_CUSTOMERS;
  return [
    { id: "BK-1048", customer: c[0], facilityId: "a45-f1", dayOffset: 0, start: "18:00", end: "19:00", activityType: "Standard", status: "Confirmed", payment: "Paid", total: 3500, paid: 3500, players: 12, source: "Member App", createdBy: "Front desk" },
    { id: "BK-1049", customer: c[1], facilityId: "a45-f3", dayOffset: 0, start: "19:00", end: "20:00", activityType: "Standard", status: "Checked In", payment: "Paid", total: 800, paid: 800, players: 4, source: "Staff", createdBy: "Ankit" },
    { id: "BK-1050", customer: c[2], facilityId: "a45-f2", dayOffset: 0, start: "20:00", end: "22:00", activityType: "Corporate", status: "Confirmed", payment: "Partially Paid", total: 5600, paid: 2800, players: 16, source: "Website", notes: "Invoice pending", createdBy: "Sales" },
    { id: "BK-1051", customer: c[3], facilityId: "a45-f5", dayOffset: 0, start: "21:00", end: "22:00", activityType: "Standard", status: "Pending", payment: "Pending", total: 600, paid: 0, players: 4, source: "Walk-in", createdBy: "Front desk" },
    { id: "BK-1052", customer: c[4], facilityId: "a45-f3", dayOffset: 0, start: "16:00", end: "17:00", activityType: "Standard", status: "Cancelled", payment: "Refunded", total: 800, paid: 0, players: 2, source: "Member App", notes: "Customer cancelled", createdBy: "System" },
    { id: "BK-1053", customer: c[11], facilityId: "a45-f5", dayOffset: 0, start: "10:00", end: "11:00", activityType: "Membership", status: "Hold", payment: "Pending", total: 500, paid: 0, players: 2, source: "Member App", createdBy: "Front desk" },
    { id: "BK-1054", customer: c[5], facilityId: "a45-f1", dayOffset: 0, start: "12:00", end: "13:00", activityType: "Standard", status: "Completed", payment: "Paid", total: 3500, paid: 3500, players: 10, source: "Phone", createdBy: "Ankit" },
    { id: "BK-1055", customer: c[6], facilityId: "a45-f4", dayOffset: 0, start: "17:00", end: "18:00", activityType: "Standard", status: "In Progress", payment: "Paid", total: 800, paid: 800, players: 4, source: "Staff", createdBy: "Ankit" },
    { id: "BK-1056", customer: c[0], facilityId: "a45-f2", dayOffset: 1, start: "18:00", end: "19:00", activityType: "Open match", status: "Confirmed", payment: "Paid", total: 2000, paid: 2000, players: 10, source: "Member App", createdBy: "System" },
    { id: "BK-1057", customer: c[1], facilityId: "a45-f3", dayOffset: 1, start: "09:00", end: "10:00", activityType: "Class", status: "Confirmed", payment: "Paid", total: 1200, paid: 1200, players: 8, source: "Staff", createdBy: "Academy" },
    { id: "BK-1058", customer: c[7], facilityId: "a45-f1", dayOffset: 2, start: "16:00", end: "18:00", activityType: "Tournament", status: "Pending", payment: "Partially Paid", total: 12000, paid: 6000, players: 24, source: "Website", createdBy: "Events" },
    { id: "BK-1059", customer: c[3], facilityId: "a45-f5", dayOffset: -1, start: "19:00", end: "20:00", activityType: "Standard", status: "Completed", payment: "Paid", total: 600, paid: 600, players: 4, source: "Walk-in", createdBy: "Front desk" },
    { id: "BK-1060", customer: c[4], facilityId: "a45-f3", dayOffset: -1, start: "18:00", end: "19:00", activityType: "Standard", status: "No Show", payment: "Paid", total: 800, paid: 800, players: 2, source: "Member App", createdBy: "System" },
    { id: "BK-1061", customer: c[2], facilityId: "a45-f2", dayOffset: 0, start: "08:00", end: "09:00", activityType: "Corporate", status: "Draft", payment: "Pending", total: 2800, paid: 0, players: 12, source: "Website", createdBy: "Sales" },
    { id: "BK-1062", customer: c[11], facilityId: "a45-f1", dayOffset: 3, start: "19:00", end: "20:00", activityType: "Standard", status: "Confirmed", payment: "Pending", total: 3500, paid: 0, players: 14, source: "Phone", createdBy: "Front desk" },
    { id: "BK-1063", customer: c[6], facilityId: "a45-f4", dayOffset: 1, start: "20:00", end: "21:00", activityType: "Standard", status: "Confirmed", payment: "Paid", total: 800, paid: 800, players: 4, source: "Member App", createdBy: "System" },
    { id: "BK-1064", customer: c[5], facilityId: "a45-f5", dayOffset: 0, start: "14:00", end: "15:00", activityType: "Standard", status: "Confirmed", payment: "Partially Paid", total: 600, paid: 300, players: 2, source: "Staff", createdBy: "Ankit" },
    { id: "BK-1065", customer: c[8], facilityId: "a45-f3", dayOffset: 4, start: "11:00", end: "12:00", activityType: "Standard", status: "Hold", payment: "Pending", total: 800, paid: 0, players: 4, source: "Website", createdBy: "Front desk" },
  ];
}

function puneRows(): SeedRow[] {
  const c = MOCK_CUSTOMERS;
  return [
    { id: "BK-2101", customer: c[5], facilityId: "pune-f1", dayOffset: 0, start: "17:30", end: "18:30", activityType: "Standard", status: "Checked In", payment: "Paid", total: 1500, paid: 1500, players: 10, source: "Member App", createdBy: "Front desk" },
    { id: "BK-2102", customer: c[6], facilityId: "pune-f2", dayOffset: 0, start: "18:30", end: "19:30", activityType: "Standard", status: "Confirmed", payment: "Pending", total: 900, paid: 0, players: 2, source: "Staff", createdBy: "Riya" },
    { id: "BK-2103", customer: c[7], facilityId: "pune-f3", dayOffset: 0, start: "19:30", end: "21:00", activityType: "Corporate", status: "Confirmed", payment: "Partially Paid", total: 9000, paid: 4500, players: 18, source: "Website", createdBy: "Sales" },
    { id: "BK-2104", customer: c[1], facilityId: "pune-f4", dayOffset: 0, start: "07:00", end: "08:00", activityType: "Recurring", status: "Completed", payment: "Paid", total: 700, paid: 700, players: 4, source: "Member App", createdBy: "System" },
    { id: "BK-2105", customer: c[0], facilityId: "pune-f1", dayOffset: 0, start: "12:00", end: "13:00", activityType: "Private event", status: "Confirmed", payment: "Paid", total: 2000, paid: 2000, players: 8, source: "Phone", createdBy: "Riya" },
    { id: "BK-2106", customer: c[3], facilityId: "pune-f4", dayOffset: 1, start: "18:00", end: "19:00", activityType: "Standard", status: "Pending", payment: "Pending", total: 700, paid: 0, players: 4, source: "Walk-in", createdBy: "Front desk" },
    { id: "BK-2107", customer: c[4], facilityId: "pune-f2", dayOffset: 1, start: "09:00", end: "10:00", activityType: "Class", status: "Confirmed", payment: "Paid", total: 1100, paid: 1100, players: 6, source: "Staff", createdBy: "Academy" },
    { id: "BK-2108", customer: c[7], facilityId: "pune-f3", dayOffset: 3, start: "15:00", end: "18:00", activityType: "Tournament", status: "Confirmed", payment: "Partially Paid", total: 15000, paid: 7500, players: 32, source: "Website", createdBy: "Events" },
    { id: "BK-2109", customer: c[11], facilityId: "pune-f1", dayOffset: -1, start: "20:00", end: "21:00", activityType: "Standard", status: "Completed", payment: "Paid", total: 1500, paid: 1500, players: 10, source: "Member App", createdBy: "System" },
    { id: "BK-2110", customer: c[6], facilityId: "pune-f5", dayOffset: 0, start: "16:00", end: "17:00", activityType: "Standard", status: "Cancelled", payment: "Refunded", total: 700, paid: 0, players: 2, source: "Phone", createdBy: "Riya" },
    { id: "BK-2111", customer: c[2], facilityId: "pune-f3", dayOffset: 0, start: "10:00", end: "11:00", activityType: "Corporate", status: "Draft", payment: "Pending", total: 3000, paid: 0, players: 12, source: "Website", createdBy: "Sales" },
    { id: "BK-2112", customer: c[5], facilityId: "pune-f2", dayOffset: 2, start: "19:00", end: "20:00", activityType: "Standard", status: "Hold", payment: "Pending", total: 900, paid: 0, players: 2, source: "Member App", createdBy: "Front desk" },
    { id: "BK-2113", customer: c[1], facilityId: "pune-f4", dayOffset: 0, start: "20:00", end: "21:00", activityType: "Standard", status: "In Progress", payment: "Paid", total: 700, paid: 700, players: 4, source: "Staff", createdBy: "Riya" },
    { id: "BK-2114", customer: c[0], facilityId: "pune-f1", dayOffset: 4, start: "18:00", end: "19:00", activityType: "Open match", status: "Confirmed", payment: "Paid", total: 1800, paid: 1800, players: 12, source: "Member App", createdBy: "System" },
    { id: "BK-2115", customer: c[3], facilityId: "pune-f4", dayOffset: -2, start: "17:00", end: "18:00", activityType: "Standard", status: "No Show", payment: "Paid", total: 700, paid: 700, players: 2, source: "Walk-in", createdBy: "Front desk" },
    { id: "BK-2116", customer: c[11], facilityId: "pune-f3", dayOffset: 1, start: "11:00", end: "12:00", activityType: "Standard", status: "Confirmed", payment: "Partially Paid", total: 3000, paid: 1000, players: 10, source: "Phone", createdBy: "Riya" },
  ];
}

function mumbaiRows(): SeedRow[] {
  const c = MOCK_CUSTOMERS;
  return [
    { id: "BK-3201", customer: c[8], facilityId: "mum-f1", dayOffset: 0, start: "16:00", end: "17:00", activityType: "Standard", status: "Checked In", payment: "Paid", total: 1400, paid: 1400, players: 4, source: "Member App", createdBy: "Front desk" },
    { id: "BK-3202", customer: c[9], facilityId: "mum-f3", dayOffset: 0, start: "17:00", end: "18:00", activityType: "Standard", status: "Confirmed", payment: "Pending", total: 3200, paid: 0, players: 12, source: "Phone", createdBy: "Neel" },
    { id: "BK-3203", customer: c[10], facilityId: "mum-f2", dayOffset: 0, start: "18:00", end: "19:00", activityType: "Standard", status: "Confirmed", payment: "Paid", total: 1400, paid: 1400, players: 4, source: "Staff", createdBy: "Neel" },
    { id: "BK-3204", customer: c[2], facilityId: "mum-f3", dayOffset: 0, start: "19:00", end: "20:00", activityType: "Corporate", status: "Confirmed", payment: "Partially Paid", total: 4800, paid: 3000, players: 14, source: "Website", createdBy: "Sales" },
    { id: "BK-3205", customer: c[4], facilityId: "mum-f4", dayOffset: 0, start: "14:00", end: "15:00", activityType: "Standard", status: "Cancelled", payment: "Pending", total: 400, paid: 0, players: 2, source: "Walk-in", createdBy: "Front desk" },
    { id: "BK-3206", customer: c[3], facilityId: "mum-f4", dayOffset: 1, start: "11:00", end: "12:00", activityType: "Standard", status: "Confirmed", payment: "Paid", total: 400, paid: 400, players: 2, source: "Member App", createdBy: "System" },
    { id: "BK-3207", customer: c[8], facilityId: "mum-f1", dayOffset: -2, start: "19:00", end: "20:00", activityType: "Private event", status: "Completed", payment: "Paid", total: 2800, paid: 2800, players: 16, source: "Staff", createdBy: "Events" },
    { id: "BK-3208", customer: c[9], facilityId: "mum-f2", dayOffset: 0, start: "14:00", end: "15:00", activityType: "Standard", status: "Hold", payment: "Pending", total: 1400, paid: 0, players: 4, source: "Website", notes: "Monsoon hold watch", createdBy: "Front desk" },
    { id: "BK-3209", customer: c[10], facilityId: "mum-f3", dayOffset: 2, start: "18:00", end: "19:00", activityType: "Open match", status: "Pending", payment: "Pending", total: 2800, paid: 0, players: 12, source: "Member App", createdBy: "System" },
    { id: "BK-3210", customer: c[1], facilityId: "mum-f4", dayOffset: 0, start: "09:00", end: "10:00", activityType: "Class", status: "Completed", payment: "Paid", total: 900, paid: 900, players: 6, source: "Staff", createdBy: "Academy" },
    { id: "BK-3211", customer: c[0], facilityId: "mum-f1", dayOffset: 0, start: "20:00", end: "21:00", activityType: "Standard", status: "In Progress", payment: "Paid", total: 1400, paid: 1400, players: 4, source: "Walk-in", createdBy: "Neel" },
    { id: "BK-3212", customer: c[5], facilityId: "mum-f2", dayOffset: 3, start: "17:00", end: "18:00", activityType: "Standard", status: "Confirmed", payment: "Partially Paid", total: 1400, paid: 700, players: 4, source: "Phone", createdBy: "Front desk" },
    { id: "BK-3213", customer: c[6], facilityId: "mum-f3", dayOffset: 1, start: "10:00", end: "11:00", activityType: "Corporate", status: "Draft", payment: "Pending", total: 3200, paid: 0, players: 10, source: "Website", createdBy: "Sales" },
    { id: "BK-3214", customer: c[11], facilityId: "mum-f1", dayOffset: 4, start: "16:00", end: "17:00", activityType: "Standard", status: "Confirmed", payment: "Paid", total: 1400, paid: 1400, players: 4, source: "Member App", createdBy: "System" },
    { id: "BK-3215", customer: c[8], facilityId: "mum-f4", dayOffset: -1, start: "18:00", end: "19:00", activityType: "Standard", status: "No Show", payment: "Paid", total: 400, paid: 400, players: 2, source: "Staff", createdBy: "Neel" },
    { id: "BK-3216", customer: c[9], facilityId: "mum-f3", dayOffset: 0, start: "11:00", end: "12:00", activityType: "Standard", status: "Confirmed", payment: "Paid", total: 3200, paid: 3200, players: 12, source: "Website", createdBy: "Front desk" },
  ];
}

export function getBookingsData(venueId: VenueId, today = new Date()) {
  const facilities = FACILITIES_BY_VENUE[venueId] ?? FACILITIES_BY_VENUE["arena-45"];
  let bookings: Booking[];
  switch (venueId) {
    case "apex-sports-pune":
      bookings = buildBookings(venueId, puneRows(), today);
      break;
    case "urban-play-mumbai":
      bookings = buildBookings(venueId, mumbaiRows(), today);
      break;
    default:
      bookings = buildBookings("arena-45", arenaRows(), today);
  }
  return { facilities, bookings };
}

export type BookingMetrics = {
  todaysBookings: number;
  confirmed: number;
  pendingPayment: number;
  checkedIn: number;
  revenueToday: number;
};

export function computeTodayMetrics(bookings: Booking[], todayKey: string): BookingMetrics {
  const today = bookings.filter((b) => b.date === todayKey && b.status !== "Cancelled");
  return {
    todaysBookings: today.length,
    confirmed: today.filter((b) => b.status === "Confirmed").length,
    pendingPayment: today.filter(
      (b) => b.paymentStatus === "Pending" || b.paymentStatus === "Partially Paid",
    ).length,
    checkedIn: today.filter((b) => b.status === "Checked In" || b.status === "In Progress").length,
    revenueToday: today.reduce((sum, b) => sum + b.paidAmount, 0),
  };
}

export function filterBookings(
  bookings: Booking[],
  filters: BookingFiltersState,
  todayKey: string,
): Booking[] {
  const q = filters.search.trim().toLowerCase();
  let weekStart = "";
  let weekEnd = "";
  if (filters.datePreset === "week") {
    weekStart = startOfWeekMonday(todayKey);
    weekEnd = addDays(weekStart, 6);
  }

  return bookings.filter((b) => {
    if (filters.datePreset === "today" && b.date !== todayKey) return false;
    if (filters.datePreset === "tomorrow" && b.date !== addDays(todayKey, 1)) return false;
    if (filters.datePreset === "week" && (b.date < weekStart || b.date > weekEnd)) return false;
    if (filters.datePreset === "custom" && filters.customDate && b.date !== filters.customDate) {
      return false;
    }
    if (filters.status && b.status !== filters.status) return false;
    if (filters.payment && b.paymentStatus !== filters.payment) return false;
    if (filters.facilityId && b.facilityId !== filters.facilityId) return false;
    if (filters.activity && b.sport !== filters.activity && b.activityType !== filters.activity) {
      return false;
    }
    if (filters.source && b.source !== filters.source) return false;
    if (q) {
      const hay = `${b.id} ${b.customer.name} ${b.customer.phone} ${b.facilityName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type ConflictResult =
  | { available: true }
  | { available: false; conflictStart: string; conflictEnd: string; conflictCount: number };

/** Overlap: newStart < existingEnd && newEnd > existingStart. Excludes Cancelled. */
export function findScheduleConflict(
  bookings: Booking[],
  facilityId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): ConflictResult {
  const newStart = timeToMinutes(startTime);
  const newEnd = timeToMinutes(endTime);
  if (!(newEnd > newStart)) {
    return { available: false, conflictStart: startTime, conflictEnd: endTime, conflictCount: 0 };
  }

  const conflicts = bookings.filter((b) => {
    if (excludeId && b.id === excludeId) return false;
    if (b.status === "Cancelled") return false;
    if (b.facilityId !== facilityId || b.date !== date) return false;
    const s = timeToMinutes(b.startTime);
    const e = timeToMinutes(b.endTime);
    return newStart < e && newEnd > s;
  });

  if (conflicts.length === 0) return { available: true };
  const first = conflicts[0];
  return {
    available: false,
    conflictStart: first.startTime,
    conflictEnd: first.endTime,
    conflictCount: conflicts.length,
  };
}

export function nextBookingId(bookings: Booking[]): string {
  const nums = bookings
    .map((b) => parseInt(b.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 1000;
  return `BK-${max + 1}`;
}
