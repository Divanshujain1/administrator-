import type { VenueId } from "@/components/operate/VenueContext";

export type CampaignStatus =
  | "Draft"
  | "Scheduled"
  | "Active"
  | "Paused"
  | "Completed"
  | "Cancelled";

export type CampaignChannel = "Venue Network" | "Social" | "WhatsApp" | "Email";

export type CampaignObjective =
  | "Fill Empty Slots"
  | "Promote Open Match"
  | "Re-engage Customers"
  | "New Customers"
  | "Event Promotion";

export type DatePreset = "" | "week" | "month";

export type Campaign = {
  id: string;
  code: string;
  venueId: VenueId;
  name: string;
  status: CampaignStatus;
  objective: CampaignObjective;
  channel: CampaignChannel;
  audience: string;
  description: string;
  startDate: string;
  endDate: string;
  budgetCredits: number;
  reach: number;
  bookings: number;
  revenue: number;
  creditsSpent: number;
};

export type CampaignFiltersState = {
  search: string;
  status: string;
  channel: string;
  objective: string;
  datePreset: DatePreset;
};

export type CampaignMetrics = {
  active: number;
  reach: number;
  bookings: number;
  revenue: number;
  creditsSpent: number;
};

export const EMPTY_CAMPAIGN_FILTERS: CampaignFiltersState = {
  search: "",
  status: "",
  channel: "",
  objective: "",
  datePreset: "",
};

export const CAMPAIGN_STATUSES: CampaignStatus[] = [
  "Draft",
  "Scheduled",
  "Active",
  "Paused",
  "Completed",
  "Cancelled",
];

export const CAMPAIGN_CHANNELS: CampaignChannel[] = [
  "Venue Network",
  "Social",
  "WhatsApp",
  "Email",
];

export const CAMPAIGN_OBJECTIVES: CampaignObjective[] = [
  "Fill Empty Slots",
  "Promote Open Match",
  "Re-engage Customers",
  "New Customers",
  "Event Promotion",
];

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function shiftDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return formatDateKey(d);
}

function buildCampaigns(venueId: VenueId, now: Date): Campaign[] {
  const defs: Omit<Campaign, "venueId">[] =
    venueId === "arena-45"
      ? [
          {
            id: "a45-c1",
            code: "CMP-1024",
            name: "Friday Football Push",
            status: "Active",
            objective: "Fill Empty Slots",
            channel: "Venue Network",
            audience: "Football players · 5 km · Intermediate+",
            description: "Fill Friday 6–9 PM turf gaps with community matchmakers.",
            startDate: shiftDays(now, -5),
            endDate: shiftDays(now, 9),
            budgetCredits: 120,
            reach: 1840,
            bookings: 12,
            revenue: 10800,
            creditsSpent: 80,
          },
          {
            id: "a45-c2",
            code: "CMP-1025",
            name: "Weekend Badminton Mixer",
            status: "Active",
            objective: "Promote Open Match",
            channel: "WhatsApp",
            audience: "Badminton · Beginner–Intermediate",
            description: "Promote Saturday social courts to nearby venue players.",
            startDate: shiftDays(now, -2),
            endDate: shiftDays(now, 5),
            budgetCredits: 60,
            reach: 920,
            bookings: 8,
            revenue: 4800,
            creditsSpent: 40,
          },
          {
            id: "a45-c3",
            code: "CMP-1018",
            name: "Quiet Tuesday Reactivation",
            status: "Paused",
            objective: "Re-engage Customers",
            channel: "Email",
            audience: "Inactive 30+ days · prior 3+ bookings",
            description: "Bring back weekday regulars with a limited offer.",
            startDate: shiftDays(now, -12),
            endDate: shiftDays(now, 2),
            budgetCredits: 90,
            reach: 640,
            bookings: 5,
            revenue: 3600,
            creditsSpent: 55,
          },
          {
            id: "a45-c4",
            code: "CMP-1030",
            name: "New Player Welcome Week",
            status: "Scheduled",
            objective: "New Customers",
            channel: "Social",
            audience: "New community players · Bengaluru South",
            description: "First-booking incentive for new venue guests.",
            startDate: shiftDays(now, 3),
            endDate: shiftDays(now, 17),
            budgetCredits: 150,
            reach: 0,
            bookings: 0,
            revenue: 0,
            creditsSpent: 0,
          },
          {
            id: "a45-c5",
            code: "CMP-1009",
            name: "Night Cup Awareness",
            status: "Completed",
            objective: "Event Promotion",
            channel: "Venue Network",
            audience: "Football squads · Citywide",
            description: "Drive entries for the Night Football Cup.",
            startDate: shiftDays(now, -28),
            endDate: shiftDays(now, -7),
            budgetCredits: 200,
            reach: 4200,
            bookings: 34,
            revenue: 30600,
            creditsSpent: 200,
          },
          {
            id: "a45-c6",
            code: "CMP-1031",
            name: "Table Tennis Lunch Lanes",
            status: "Draft",
            objective: "Fill Empty Slots",
            channel: "Email",
            audience: "Office clusters · HSR / Koramangala",
            description: "Draft campaign for midday TT bay utilization.",
            startDate: shiftDays(now, 7),
            endDate: shiftDays(now, 21),
            budgetCredits: 40,
            reach: 0,
            bookings: 0,
            revenue: 0,
            creditsSpent: 0,
          },
          {
            id: "a45-c7",
            code: "CMP-1012",
            name: "Half Turf Flash Fill",
            status: "Completed",
            objective: "Fill Empty Slots",
            channel: "WhatsApp",
            audience: "5-a-side regulars",
            description: "Last-minute fill for cancelled corporate block.",
            startDate: shiftDays(now, -18),
            endDate: shiftDays(now, -16),
            budgetCredits: 35,
            reach: 510,
            bookings: 6,
            revenue: 5400,
            creditsSpent: 35,
          },
          {
            id: "a45-c8",
            code: "CMP-1028",
            name: "Women's Badminton Night",
            status: "Active",
            objective: "Promote Open Match",
            channel: "Venue Network",
            audience: "Women players · Intermediate",
            description: "Boost Thursday women-first open match.",
            startDate: shiftDays(now, -1),
            endDate: shiftDays(now, 6),
            budgetCredits: 70,
            reach: 760,
            bookings: 7,
            revenue: 4200,
            creditsSpent: 30,
          },
          {
            id: "a45-c9",
            code: "CMP-1015",
            name: "Monsoon Midweek Offer",
            status: "Cancelled",
            objective: "New Customers",
            channel: "Social",
            audience: "Lookalike · Football interest",
            description: "Paused permanently after weather disruption.",
            startDate: shiftDays(now, -40),
            endDate: shiftDays(now, -25),
            budgetCredits: 100,
            reach: 210,
            bookings: 1,
            revenue: 900,
            creditsSpent: 20,
          },
          {
            id: "a45-c10",
            code: "CMP-1032",
            name: "Academy Sibling Trial",
            status: "Scheduled",
            objective: "New Customers",
            channel: "Email",
            audience: "Academy parent contacts",
            description: "Invite siblings for trial slots next month.",
            startDate: shiftDays(now, 10),
            endDate: shiftDays(now, 24),
            budgetCredits: 55,
            reach: 0,
            bookings: 0,
            revenue: 0,
            creditsSpent: 0,
          },
        ]
      : venueId === "apex-sports-pune"
        ? [
            {
              id: "pune-c1",
              code: "CMP-2201",
              name: "Weeknight Box Cricket",
              status: "Active",
              objective: "Fill Empty Slots",
              channel: "Venue Network",
              audience: "Cricket · 8 km · Evening",
              description: "Fill Tue–Thu cage gaps with local squads.",
              startDate: shiftDays(now, -4),
              endDate: shiftDays(now, 10),
              budgetCredits: 110,
              reach: 1520,
              bookings: 9,
              revenue: 8100,
              creditsSpent: 70,
            },
            {
              id: "pune-c2",
              code: "CMP-2202",
              name: "Sunday Social Squash",
              status: "Active",
              objective: "Promote Open Match",
              channel: "WhatsApp",
              audience: "Squash beginners",
              description: "Promote open court social for new players.",
              startDate: shiftDays(now, -1),
              endDate: shiftDays(now, 4),
              budgetCredits: 45,
              reach: 480,
              bookings: 4,
              revenue: 2400,
              creditsSpent: 25,
            },
            {
              id: "pune-c3",
              code: "CMP-2194",
              name: "Academy Parent Return",
              status: "Paused",
              objective: "Re-engage Customers",
              channel: "Email",
              audience: "Inactive academy families",
              description: "Reactivation for parents quiet 45+ days.",
              startDate: shiftDays(now, -15),
              endDate: shiftDays(now, 1),
              budgetCredits: 80,
              reach: 390,
              bookings: 3,
              revenue: 2700,
              creditsSpent: 45,
            },
            {
              id: "pune-c4",
              code: "CMP-2208",
              name: "Baner Newcomer Week",
              status: "Scheduled",
              objective: "New Customers",
              channel: "Social",
              audience: "New residents · Baner / Balewadi",
              description: "Local welcome pack for first bookings.",
              startDate: shiftDays(now, 5),
              endDate: shiftDays(now, 19),
              budgetCredits: 130,
              reach: 0,
              bookings: 0,
              revenue: 0,
              creditsSpent: 0,
            },
            {
              id: "pune-c5",
              code: "CMP-2188",
              name: "Indoor Hall Corporate Cup",
              status: "Completed",
              objective: "Event Promotion",
              channel: "Email",
              audience: "Hinjewadi companies",
              description: "Corporate futsal evening series promo.",
              startDate: shiftDays(now, -30),
              endDate: shiftDays(now, -10),
              budgetCredits: 180,
              reach: 2800,
              bookings: 22,
              revenue: 26400,
              creditsSpent: 180,
            },
            {
              id: "pune-c6",
              code: "CMP-2209",
              name: "Badminton Court A Flash",
              status: "Draft",
              objective: "Fill Empty Slots",
              channel: "WhatsApp",
              audience: "Doubles regulars",
              description: "Draft last-minute fill for Court A.",
              startDate: shiftDays(now, 2),
              endDate: shiftDays(now, 9),
              budgetCredits: 30,
              reach: 0,
              bookings: 0,
              revenue: 0,
              creditsSpent: 0,
            },
            {
              id: "pune-c7",
              code: "CMP-2190",
              name: "Monsoon Early Bird",
              status: "Completed",
              objective: "Fill Empty Slots",
              channel: "Venue Network",
              audience: "Morning players",
              description: "Boost 6–9 AM occupancy during rains.",
              startDate: shiftDays(now, -45),
              endDate: shiftDays(now, -20),
              budgetCredits: 95,
              reach: 1100,
              bookings: 14,
              revenue: 8400,
              creditsSpent: 95,
            },
            {
              id: "pune-c8",
              code: "CMP-2205",
              name: "Women's Squash Intro",
              status: "Active",
              objective: "New Customers",
              channel: "Social",
              audience: "Women · Beginner squash",
              description: "Intro clinics feeding into open play.",
              startDate: shiftDays(now, -3),
              endDate: shiftDays(now, 11),
              budgetCredits: 75,
              reach: 860,
              bookings: 11,
              revenue: 6600,
              creditsSpent: 40,
            },
            {
              id: "pune-c9",
              code: "CMP-2185",
              name: "Diwali Slot Blitz",
              status: "Cancelled",
              objective: "Event Promotion",
              channel: "WhatsApp",
              audience: "Family bookings",
              description: "Cancelled after hall maintenance clash.",
              startDate: shiftDays(now, -60),
              endDate: shiftDays(now, -50),
              budgetCredits: 60,
              reach: 120,
              bookings: 0,
              revenue: 0,
              creditsSpent: 10,
            },
            {
              id: "pune-c10",
              code: "CMP-2210",
              name: "Multi-purpose Hall Evenings",
              status: "Scheduled",
              objective: "Fill Empty Slots",
              channel: "Venue Network",
              audience: "Football / Multi-sport",
              description: "Scheduled push for soft evening blocks.",
              startDate: shiftDays(now, 8),
              endDate: shiftDays(now, 22),
              budgetCredits: 100,
              reach: 0,
              bookings: 0,
              revenue: 0,
              creditsSpent: 0,
            },
          ]
        : [
            {
              id: "mum-c1",
              code: "CMP-3301",
              name: "Lunchtime Padél Push",
              status: "Active",
              objective: "Fill Empty Slots",
              channel: "Venue Network",
              audience: "Padél · Bandra offices",
              description: "Fill weekday 12–3 PM rooftop courts.",
              startDate: shiftDays(now, -6),
              endDate: shiftDays(now, 8),
              budgetCredits: 140,
              reach: 2100,
              bookings: 15,
              revenue: 18000,
              creditsSpent: 95,
            },
            {
              id: "mum-c2",
              code: "CMP-3302",
              name: "Friday Night Social",
              status: "Active",
              objective: "Promote Open Match",
              channel: "WhatsApp",
              audience: "Mixed padél · Intermediate",
              description: "Fill Friday open match to capacity.",
              startDate: shiftDays(now, -2),
              endDate: shiftDays(now, 3),
              budgetCredits: 55,
              reach: 680,
              bookings: 6,
              revenue: 7200,
              creditsSpent: 35,
            },
            {
              id: "mum-c3",
              code: "CMP-3290",
              name: "Quiet Regulars Return",
              status: "Paused",
              objective: "Re-engage Customers",
              channel: "Email",
              audience: "Missed 2+ weeks · high frequency",
              description: "Reactivate rooftop regulars.",
              startDate: shiftDays(now, -10),
              endDate: shiftDays(now, 4),
              budgetCredits: 70,
              reach: 420,
              bookings: 4,
              revenue: 4800,
              creditsSpent: 40,
            },
            {
              id: "mum-c4",
              code: "CMP-3308",
              name: "Corporate Futsal Evenings",
              status: "Scheduled",
              objective: "New Customers",
              channel: "Email",
              audience: "Bandra / Andheri companies",
              description: "Team block offers for indoor futsal.",
              startDate: shiftDays(now, 4),
              endDate: shiftDays(now, 18),
              budgetCredits: 160,
              reach: 0,
              bookings: 0,
              revenue: 0,
              creditsSpent: 0,
            },
            {
              id: "mum-c5",
              code: "CMP-3282",
              name: "Rooftop Open Day",
              status: "Completed",
              objective: "Event Promotion",
              channel: "Social",
              audience: "Citywide padél interest",
              description: "Open day awareness and trial packs.",
              startDate: shiftDays(now, -25),
              endDate: shiftDays(now, -12),
              budgetCredits: 190,
              reach: 5100,
              bookings: 41,
              revenue: 49200,
              creditsSpent: 190,
            },
            {
              id: "mum-c6",
              code: "CMP-3309",
              name: "TT Lounge After-Work",
              status: "Draft",
              objective: "Fill Empty Slots",
              channel: "WhatsApp",
              audience: "Table tennis · Evening",
              description: "Draft push for lounge midweek slots.",
              startDate: shiftDays(now, 6),
              endDate: shiftDays(now, 20),
              budgetCredits: 40,
              reach: 0,
              bookings: 0,
              revenue: 0,
              creditsSpent: 0,
            },
            {
              id: "mum-c7",
              code: "CMP-3288",
              name: "Recovery Studio Bundles",
              status: "Completed",
              objective: "New Customers",
              channel: "Venue Network",
              audience: "Active padél / futsal players",
              description: "Cross-sell recovery slots after matches.",
              startDate: shiftDays(now, -35),
              endDate: shiftDays(now, -14),
              budgetCredits: 85,
              reach: 980,
              bookings: 12,
              revenue: 9600,
              creditsSpent: 85,
            },
            {
              id: "mum-c8",
              code: "CMP-3304",
              name: "Women's Padél Circle",
              status: "Active",
              objective: "Promote Open Match",
              channel: "Venue Network",
              audience: "Women padél · All levels",
              description: "Grow recurring women-first sessions.",
              startDate: shiftDays(now, -3),
              endDate: shiftDays(now, 11),
              budgetCredits: 90,
              reach: 1120,
              bookings: 10,
              revenue: 12000,
              creditsSpent: 50,
            },
            {
              id: "mum-c9",
              code: "CMP-3275",
              name: "Monsoon Roof Closure Promo",
              status: "Cancelled",
              objective: "Fill Empty Slots",
              channel: "Social",
              audience: "Indoor alternatives",
              description: "Cancelled when weather window cleared.",
              startDate: shiftDays(now, -50),
              endDate: shiftDays(now, -40),
              budgetCredits: 50,
              reach: 80,
              bookings: 0,
              revenue: 0,
              creditsSpent: 5,
            },
            {
              id: "mum-c10",
              code: "CMP-3310",
              name: "Weekend Padél Doubles Cup",
              status: "Scheduled",
              objective: "Event Promotion",
              channel: "Venue Network",
              audience: "Intermediate+ doubles",
              description: "Upcoming weekend mini-cup registrations.",
              startDate: shiftDays(now, 9),
              endDate: shiftDays(now, 16),
              budgetCredits: 120,
              reach: 0,
              bookings: 0,
              revenue: 0,
              creditsSpent: 0,
            },
          ];

  return defs.map((c) => ({ ...c, venueId }));
}

export function getCampaignsData(venueId: VenueId, now = new Date()): Campaign[] {
  return buildCampaigns(venueId, now);
}

export function computeCampaignMetrics(campaigns: Campaign[]): CampaignMetrics {
  return {
    active: campaigns.filter((c) => c.status === "Active").length,
    reach: campaigns.reduce((sum, c) => sum + c.reach, 0),
    bookings: campaigns.reduce((sum, c) => sum + c.bookings, 0),
    revenue: campaigns.reduce((sum, c) => sum + c.revenue, 0),
    creditsSpent: campaigns.reduce((sum, c) => sum + c.creditsSpent, 0),
  };
}

export function filtersAreActive(filters: CampaignFiltersState): boolean {
  return Boolean(
    filters.search.trim() ||
      filters.status ||
      filters.channel ||
      filters.objective ||
      filters.datePreset,
  );
}

export function filterCampaigns(
  campaigns: Campaign[],
  filters: CampaignFiltersState,
  now = new Date(),
): Campaign[] {
  const q = filters.search.trim().toLowerCase();
  const today = formatDateKey(now);
  const weekAgo = shiftDays(now, -7);
  const monthAgo = shiftDays(now, -30);

  return campaigns.filter((c) => {
    if (q) {
      const hay = `${c.name} ${c.code} ${c.objective} ${c.channel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.status && c.status !== filters.status) return false;
    if (filters.channel && c.channel !== filters.channel) return false;
    if (filters.objective && c.objective !== filters.objective) return false;
    if (filters.datePreset === "week") {
      if (c.endDate < weekAgo || c.startDate > today) return false;
    }
    if (filters.datePreset === "month") {
      if (c.endDate < monthAgo || c.startDate > today) return false;
    }
    return true;
  });
}

export function nextCampaignIds(campaigns: Campaign[], venueId: VenueId) {
  const prefix =
    venueId === "arena-45" ? "a45" : venueId === "apex-sports-pune" ? "pune" : "mum";
  const n = campaigns.length + 1;
  const id = `${prefix}-c${n}`;
  const codeNum = 1000 + n + (venueId === "arena-45" ? 0 : venueId === "apex-sports-pune" ? 1200 : 2300);
  return { id, code: `CMP-${codeNum}` };
}

export function statusFromDates(startDate: string, endDate: string, now = new Date()): CampaignStatus {
  const today = formatDateKey(now);
  if (startDate > today) return "Scheduled";
  if (endDate < today) return "Completed";
  return "Active";
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function conversionRate(campaign: Campaign): string {
  if (campaign.reach <= 0) return "—";
  return `${((campaign.bookings / campaign.reach) * 100).toFixed(1)}%`;
}
