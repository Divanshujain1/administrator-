import type { VenueId } from "@/components/operate/VenueContext";

export type OpportunityAction =
  | "create-campaign"
  | "promote-open-match"
  | "view-customers"
  | "view-calendar"
  | "coming-soon";

export type GrowthOpportunity = {
  id: string;
  title: string;
  explanation: string;
  impact: string;
  actionLabel: string;
  action: OpportunityAction;
};

export type GrowthActivityItem = {
  id: string;
  kind: "campaign" | "open-match" | "credits" | "reactivation";
  title: string;
  detail: string;
  result: string;
  at: string;
};

export type GrowthStudioMetrics = {
  occupancyPct: number;
  revenue: number;
  newCustomers: number;
  repeatRatePct: number;
  creditBalance: number;
  bookedSlots: number;
  availableSlots: number;
};

export type GrowthStudioData = {
  metrics: GrowthStudioMetrics;
  opportunities: GrowthOpportunity[];
  activity: GrowthActivityItem[];
};

const STUDIO_BY_VENUE: Record<VenueId, GrowthStudioData> = {
  "arena-45": {
    metrics: {
      bookedSlots: 186,
      availableSlots: 240,
      occupancyPct: 78,
      revenue: 842000,
      newCustomers: 31,
      repeatRatePct: 62,
      creditBalance: 520,
    },
    opportunities: [
      {
        id: "a45-o1",
        title: "Friday evening has unused capacity",
        explanation: "4 slots available between 6–9 PM on the main turf.",
        impact: "₹3,600 additional revenue",
        actionLabel: "Create Campaign",
        action: "create-campaign",
      },
      {
        id: "a45-o2",
        title: "Badminton demand is rising",
        explanation: "Court searches up 28% week-over-week with evening gaps still open.",
        impact: "+12 bookings this week",
        actionLabel: "View Calendar",
        action: "view-calendar",
      },
      {
        id: "a45-o3",
        title: "3 customers haven't returned in 30 days",
        explanation: "High-value weekday players with strong past attendance.",
        impact: "₹4,800 recoverable revenue",
        actionLabel: "View Customers",
        action: "view-customers",
      },
      {
        id: "a45-o4",
        title: "Weekend football occupancy is below target",
        explanation: "Saturday 4–8 PM sitting at 54% vs 75% target.",
        impact: "Fill 6 open slots",
        actionLabel: "Promote Open Match",
        action: "promote-open-match",
      },
    ],
    activity: [
      {
        id: "a45-a1",
        kind: "campaign",
        title: "Campaign launched",
        detail: "Friday Football Push",
        result: "+12 bookings",
        at: "2h ago",
      },
      {
        id: "a45-a2",
        kind: "open-match",
        title: "Open Match promoted",
        detail: "Saturday Badminton Mixer",
        result: "+4 players",
        at: "5h ago",
      },
      {
        id: "a45-a3",
        kind: "credits",
        title: "Growth credits used",
        detail: "Weekend campaign boost",
        result: "−80 credits",
        at: "Yesterday",
      },
      {
        id: "a45-a4",
        kind: "reactivation",
        title: "Customer reactivated",
        detail: "3 previous customers returned",
        result: "+₹2,400",
        at: "2 days ago",
      },
    ],
  },
  "apex-sports-pune": {
    metrics: {
      bookedSlots: 142,
      availableSlots: 200,
      occupancyPct: 71,
      revenue: 612000,
      newCustomers: 24,
      repeatRatePct: 58,
      creditBalance: 380,
    },
    opportunities: [
      {
        id: "pune-o1",
        title: "Box cricket evenings are soft",
        explanation: "Tue–Thu 7–10 PM averaging 48% fill on the cage.",
        impact: "₹5,200 upside this week",
        actionLabel: "Create Campaign",
        action: "create-campaign",
      },
      {
        id: "pune-o2",
        title: "Squash intro demand spike",
        explanation: "App searches for beginner squash up 41% in Baner catchment.",
        impact: "+8 trial bookings",
        actionLabel: "View Calendar",
        action: "view-calendar",
      },
      {
        id: "pune-o3",
        title: "5 academy parents went quiet",
        explanation: "No bookings in 45 days after consistent winter attendance.",
        impact: "₹6,000 recoverable",
        actionLabel: "View Customers",
        action: "view-customers",
      },
      {
        id: "pune-o4",
        title: "Sunday open match needs players",
        explanation: "Mixed badminton sitting at 3/8 with 18 hours to start.",
        impact: "Fill 5 spots",
        actionLabel: "Promote Open Match",
        action: "promote-open-match",
      },
    ],
    activity: [
      {
        id: "pune-a1",
        kind: "campaign",
        title: "Campaign launched",
        detail: "Weeknight Box Cricket",
        result: "+9 bookings",
        at: "3h ago",
      },
      {
        id: "pune-a2",
        kind: "credits",
        title: "Growth credits used",
        detail: "Reactivation blast",
        result: "−45 credits",
        at: "Yesterday",
      },
      {
        id: "pune-a3",
        kind: "open-match",
        title: "Open Match promoted",
        detail: "Sunday Social Squash",
        result: "+3 players",
        at: "Yesterday",
      },
      {
        id: "pune-a4",
        kind: "reactivation",
        title: "Customer reactivated",
        detail: "2 academy families booked again",
        result: "+₹1,800",
        at: "3 days ago",
      },
    ],
  },
  "urban-play-mumbai": {
    metrics: {
      bookedSlots: 168,
      availableSlots: 210,
      occupancyPct: 80,
      revenue: 918000,
      newCustomers: 41,
      repeatRatePct: 67,
      creditBalance: 640,
    },
    opportunities: [
      {
        id: "mum-o1",
        title: "Rooftop padél lunch slots empty",
        explanation: "Weekday 12–3 PM regularly under 40% on both courts.",
        impact: "₹7,200 additional revenue",
        actionLabel: "Create Campaign",
        action: "create-campaign",
      },
      {
        id: "mum-o2",
        title: "Futsal corporate interest rising",
        explanation: "Bandra offices searching midweek evening blocks.",
        impact: "+10 team bookings",
        actionLabel: "View Calendar",
        action: "view-calendar",
      },
      {
        id: "mum-o3",
        title: "4 padél regulars missed two weeks",
        explanation: "High-frequency evening players with open loyalty credits.",
        impact: "₹3,600 recoverable",
        actionLabel: "View Customers",
        action: "view-customers",
      },
      {
        id: "mum-o4",
        title: "Friday night open match undersold",
        explanation: "Mixed padél social at 4/10 with strong historical fill.",
        impact: "Fill 6 spots",
        actionLabel: "Promote Open Match",
        action: "promote-open-match",
      },
    ],
    activity: [
      {
        id: "mum-a1",
        kind: "campaign",
        title: "Campaign launched",
        detail: "Lunchtime Padél Push",
        result: "+15 bookings",
        at: "1h ago",
      },
      {
        id: "mum-a2",
        kind: "open-match",
        title: "Open Match promoted",
        detail: "Friday Night Social",
        result: "+6 players",
        at: "4h ago",
      },
      {
        id: "mum-a3",
        kind: "credits",
        title: "Growth credits used",
        detail: "Corporate futsal promo",
        result: "−95 credits",
        at: "Yesterday",
      },
      {
        id: "mum-a4",
        kind: "reactivation",
        title: "Customer reactivated",
        detail: "4 padél regulars returned",
        result: "+₹4,800",
        at: "2 days ago",
      },
    ],
  },
};

export function getGrowthStudioData(venueId: VenueId): GrowthStudioData {
  return STUDIO_BY_VENUE[venueId] || STUDIO_BY_VENUE["arena-45"];
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
