import type { VenueId } from "@/components/operate/VenueContext";

export type OperatingStatus = "Open" | "Closed" | "Temporarily closed" | "Modified hours";

export type BookingStatus = "Confirmed" | "Checked in" | "Cancelled" | "Completed";
export type PaymentStatus = "Paid" | "Pending" | "Partial";
export type FacilityStatus = "Available" | "Occupied" | "Maintenance" | "Closed" | "Reserved";
export type AlertSeverity = "critical" | "warning" | "info";

export type VenueInfo = {
  id: VenueId;
  name: string;
  city: string;
  operatingStatus: OperatingStatus;
  hoursLabel: string;
};

export type OverviewMetric = {
  id: string;
  label: string;
  value: string;
  context: string;
  tone?: "default" | "warning" | "positive";
};

export type TodayBooking = {
  id: string;
  startTime: string;
  endTime: string;
  facilityName: string;
  customer: string;
  players: number;
  source: string;
  status: BookingStatus;
  payment: PaymentStatus;
  amountDue?: number;
};

export type OperationalAlert = {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  ctaLabel: string;
  href: string;
  dismissible: boolean;
};

export type FacilitySnapshot = {
  id: string;
  name: string;
  sport: string;
  status: FacilityStatus;
};

export type VenueOverviewData = {
  venue: VenueInfo;
  metrics: OverviewMetric[];
  bookings: TodayBooking[];
  facilities: FacilitySnapshot[];
  alerts: OperationalAlert[];
};

export const OVERVIEW_BY_VENUE: Record<VenueId, VenueOverviewData> = {
  "arena-45": {
    venue: {
      id: "arena-45",
      name: "Arena 45 Sports Hub",
      city: "Bengaluru",
      operatingStatus: "Open",
      hoursLabel: "Today 6:00 AM – 11:00 PM",
    },
    bookings: [
      {
        id: "a45-bk-1",
        startTime: "18:00",
        endTime: "19:00",
        facilityName: "Full Football Turf",
        customer: "Rohan Mehta",
        players: 12,
        source: "Member app",
        status: "Confirmed",
        payment: "Paid",
      },
      {
        id: "a45-bk-2",
        startTime: "19:00",
        endTime: "20:00",
        facilityName: "Badminton Court 1",
        customer: "Ananya Kulkarni",
        players: 4,
        source: "Venue staff",
        status: "Checked in",
        payment: "Paid",
      },
      {
        id: "a45-bk-3",
        startTime: "20:00",
        endTime: "22:00",
        facilityName: "Half Turf A",
        customer: "BluePeak Technologies",
        players: 16,
        source: "Corporate account",
        status: "Confirmed",
        payment: "Partial",
        amountDue: 2800,
      },
      {
        id: "a45-bk-4",
        startTime: "16:00",
        endTime: "17:00",
        facilityName: "Badminton Court 2",
        customer: "Suresh Iyer",
        players: 2,
        source: "Member app",
        status: "Cancelled",
        payment: "Paid",
      },
      {
        id: "a45-bk-5",
        startTime: "21:00",
        endTime: "22:00",
        facilityName: "Table Tennis Bay",
        customer: "Meera Shah",
        players: 4,
        source: "Walk-in",
        status: "Confirmed",
        payment: "Pending",
        amountDue: 600,
      },
    ],
    metrics: [
      {
        id: "bookings",
        label: "Today's bookings",
        value: "5",
        context: "4 active · 1 cancelled",
        tone: "default",
      },
      {
        id: "checked-in",
        label: "Checked in",
        value: "1",
        context: "Session in progress now",
        tone: "positive",
      },
      {
        id: "occupancy",
        label: "Occupancy",
        value: "69%",
        context: "Peak 7 PM – 10 PM",
        tone: "default",
      },
      {
        id: "pending",
        label: "Pending collections",
        value: "₹3,400",
        context: "Requires follow-up",
        tone: "warning",
      },
      {
        id: "upcoming",
        label: "Next 2 hours",
        value: "2",
        context: "Confirmed sessions ahead",
        tone: "default",
      },
    ],
    alerts: [
      {
        id: "a45-al-1",
        severity: "warning",
        title: "Collect ₹3,400 pending",
        detail: "Corporate and walk-in bookings still need payment reconciliation.",
        ctaLabel: "Review bookings",
        href: "/bookings",
        dismissible: false,
      },
      {
        id: "a45-al-2",
        severity: "critical",
        title: "Badminton Court 2 unavailable",
        detail: "Flooring maintenance scheduled — blocked for the rest of today.",
        ctaLabel: "View facilities",
        href: "/facilities",
        dismissible: false,
      },
      {
        id: "a45-al-3",
        severity: "info",
        title: "Turf overlap watch",
        detail: "Half Turf A ends at 22:00 — confirm buffer before late walk-ins.",
        ctaLabel: "Open calendar",
        href: "/calendar",
        dismissible: true,
      },
    ],
    facilities: [
      { id: "a45-f1", name: "Full Football Turf", sport: "Football", status: "Reserved" },
      { id: "a45-f2", name: "Half Turf A", sport: "Football", status: "Reserved" },
      { id: "a45-f3", name: "Badminton Court 1", sport: "Badminton", status: "Occupied" },
      { id: "a45-f4", name: "Badminton Court 2", sport: "Badminton", status: "Maintenance" },
      { id: "a45-f5", name: "Table Tennis Bay", sport: "Table Tennis", status: "Available" },
    ],
  },

  "apex-sports-pune": {
    venue: {
      id: "apex-sports-pune",
      name: "Apex Sports Arena",
      city: "Pune",
      operatingStatus: "Open",
      hoursLabel: "Today 5:30 AM – 10:30 PM",
    },
    bookings: [
      {
        id: "pune-bk-1",
        startTime: "17:30",
        endTime: "18:30",
        facilityName: "Box Cricket Cage",
        customer: "Kedar Joshi",
        players: 10,
        source: "Member app",
        status: "Checked in",
        payment: "Paid",
      },
      {
        id: "pune-bk-2",
        startTime: "18:30",
        endTime: "19:30",
        facilityName: "Squash Court",
        customer: "Neha Patil",
        players: 2,
        source: "Venue staff",
        status: "Confirmed",
        payment: "Pending",
        amountDue: 900,
      },
      {
        id: "pune-bk-3",
        startTime: "19:30",
        endTime: "21:00",
        facilityName: "Multi-purpose Hall",
        customer: "Deccan Warriors FC",
        players: 18,
        source: "Corporate account",
        status: "Confirmed",
        payment: "Partial",
        amountDue: 4500,
      },
      {
        id: "pune-bk-4",
        startTime: "15:00",
        endTime: "16:00",
        facilityName: "Badminton Court A",
        customer: "Aditi Rao",
        players: 4,
        source: "Member app",
        status: "Completed",
        payment: "Paid",
      },
    ],
    metrics: [
      {
        id: "bookings",
        label: "Today's bookings",
        value: "4",
        context: "3 upcoming · 1 completed",
        tone: "default",
      },
      {
        id: "checked-in",
        label: "Checked in",
        value: "1",
        context: "Box cricket in progress",
        tone: "positive",
      },
      {
        id: "occupancy",
        label: "Occupancy",
        value: "54%",
        context: "Evening ramp-up underway",
        tone: "default",
      },
      {
        id: "pending",
        label: "Pending collections",
        value: "₹5,400",
        context: "2 invoices open",
        tone: "warning",
      },
      {
        id: "upcoming",
        label: "Next 2 hours",
        value: "2",
        context: "Squash + hall sessions",
        tone: "default",
      },
    ],
    alerts: [
      {
        id: "pune-al-1",
        severity: "warning",
        title: "Collect ₹5,400 pending",
        detail: "Squash walk-up and Deccan Warriors still owe balance.",
        ctaLabel: "Review bookings",
        href: "/bookings",
        dismissible: false,
      },
      {
        id: "pune-al-2",
        severity: "critical",
        title: "AC unit fault — Court B",
        detail: "Badminton Court B is closed until HVAC vendor clears the fault.",
        ctaLabel: "View facilities",
        href: "/facilities",
        dismissible: false,
      },
      {
        id: "pune-al-3",
        severity: "info",
        title: "Academy overlap at 21:00",
        detail: "Multi-purpose Hall ends near junior academy setup — leave a 15-min buffer.",
        ctaLabel: "Open calendar",
        href: "/calendar",
        dismissible: true,
      },
    ],
    facilities: [
      { id: "pune-f1", name: "Box Cricket Cage", sport: "Cricket", status: "Occupied" },
      { id: "pune-f2", name: "Squash Court", sport: "Squash", status: "Reserved" },
      { id: "pune-f3", name: "Multi-purpose Hall", sport: "Football", status: "Reserved" },
      { id: "pune-f4", name: "Badminton Court A", sport: "Badminton", status: "Available" },
      { id: "pune-f5", name: "Badminton Court B", sport: "Badminton", status: "Closed" },
    ],
  },

  "urban-play-mumbai": {
    venue: {
      id: "urban-play-mumbai",
      name: "Urban Play Sports",
      city: "Mumbai",
      operatingStatus: "Modified hours",
      hoursLabel: "Today 7:00 AM – 9:00 PM (monsoon hours)",
    },
    bookings: [
      {
        id: "mum-bk-1",
        startTime: "16:00",
        endTime: "17:00",
        facilityName: "Rooftop Padél 1",
        customer: "Ishaan Kapoor",
        players: 4,
        source: "Member app",
        status: "Checked in",
        payment: "Paid",
      },
      {
        id: "mum-bk-2",
        startTime: "17:00",
        endTime: "18:00",
        facilityName: "Indoor Futsal",
        customer: "Bandra United",
        players: 12,
        source: "WhatsApp",
        status: "Confirmed",
        payment: "Pending",
        amountDue: 3200,
      },
      {
        id: "mum-bk-3",
        startTime: "18:00",
        endTime: "19:00",
        facilityName: "Rooftop Padél 2",
        customer: "Sara D'Souza",
        players: 4,
        source: "Venue staff",
        status: "Confirmed",
        payment: "Paid",
      },
      {
        id: "mum-bk-4",
        startTime: "14:00",
        endTime: "15:00",
        facilityName: "Table Tennis Lounge",
        customer: "Rahul Nair",
        players: 2,
        source: "Walk-in",
        status: "Cancelled",
        payment: "Pending",
        amountDue: 400,
      },
      {
        id: "mum-bk-5",
        startTime: "19:00",
        endTime: "20:00",
        facilityName: "Indoor Futsal",
        customer: "Coastline Logistics",
        players: 14,
        source: "Corporate account",
        status: "Confirmed",
        payment: "Partial",
        amountDue: 1800,
      },
    ],
    metrics: [
      {
        id: "bookings",
        label: "Today's bookings",
        value: "5",
        context: "4 active · 1 cancelled",
        tone: "default",
      },
      {
        id: "checked-in",
        label: "Checked in",
        value: "1",
        context: "Padél court live now",
        tone: "positive",
      },
      {
        id: "occupancy",
        label: "Occupancy",
        value: "81%",
        context: "High evening demand",
        tone: "default",
      },
      {
        id: "pending",
        label: "Pending collections",
        value: "₹5,400",
        context: "Futsal + corporate balances",
        tone: "warning",
      },
      {
        id: "upcoming",
        label: "Next 2 hours",
        value: "3",
        context: "Dense slot stack",
        tone: "default",
      },
    ],
    alerts: [
      {
        id: "mum-al-1",
        severity: "warning",
        title: "Collect ₹5,000+ outstanding",
        detail: "Bandra United and Coastline Logistics still have open balances.",
        ctaLabel: "Review bookings",
        href: "/bookings",
        dismissible: false,
      },
      {
        id: "mum-al-2",
        severity: "critical",
        title: "Monsoon cover check — Padél 2",
        detail: "Roof canopy sealant curing; keep spill mats ready if showers return.",
        ctaLabel: "View facilities",
        href: "/facilities",
        dismissible: false,
      },
      {
        id: "mum-al-3",
        severity: "info",
        title: "Back-to-back futsal at 19:00",
        detail: "Confirm turnaround time between Bandra United and Coastline Logistics.",
        ctaLabel: "Open calendar",
        href: "/calendar",
        dismissible: true,
      },
    ],
    facilities: [
      { id: "mum-f1", name: "Rooftop Padél 1", sport: "Padél", status: "Occupied" },
      { id: "mum-f2", name: "Rooftop Padél 2", sport: "Padél", status: "Reserved" },
      { id: "mum-f3", name: "Indoor Futsal", sport: "Football", status: "Reserved" },
      { id: "mum-f4", name: "Table Tennis Lounge", sport: "Table Tennis", status: "Available" },
      { id: "mum-f5", name: "Recovery Studio", sport: "Wellness", status: "Maintenance" },
    ],
  },
};

export function getOverviewData(venueId: VenueId): VenueOverviewData & {
  liveSchedule: TodayBooking[];
} {
  const data = OVERVIEW_BY_VENUE[venueId] ?? OVERVIEW_BY_VENUE["arena-45"];
  return {
    ...data,
    liveSchedule: data.bookings.filter((b) => b.status !== "Cancelled"),
  };
}
