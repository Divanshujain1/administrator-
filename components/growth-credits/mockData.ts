import type { VenueId } from "@/components/operate/VenueContext";

export type CreditTxnType = "Used" | "Added" | "Refunded" | "Expired";

export type CreditUsageRow = {
  id: string;
  activity: string;
  credits: number;
  date: string;
  status: "Completed" | "Pending" | "Failed";
};

export type CreditHistoryRow = {
  id: string;
  date: string;
  activity: string;
  type: CreditTxnType;
  credits: number;
  balance: number;
  status: "Completed" | "Pending" | "Failed";
};

export type GrowthCreditsData = {
  available: number;
  usedThisMonth: number;
  expiringSoon: number;
  usage: CreditUsageRow[];
  history: CreditHistoryRow[];
};

const CREDITS_BY_VENUE: Record<VenueId, GrowthCreditsData> = {
  "arena-45": {
    available: 520,
    usedThisMonth: 180,
    expiringSoon: 60,
    usage: [
      {
        id: "a45-u1",
        activity: "Campaign promotion",
        credits: 80,
        date: "2026-09-20",
        status: "Completed",
      },
      {
        id: "a45-u2",
        activity: "Open Match promotion",
        credits: 40,
        date: "2026-09-18",
        status: "Completed",
      },
      {
        id: "a45-u3",
        activity: "Customer reactivation",
        credits: 60,
        date: "2026-09-12",
        status: "Completed",
      },
    ],
    history: [
      {
        id: "a45-h1",
        date: "2026-09-20",
        activity: "Friday Football Push",
        type: "Used",
        credits: -80,
        balance: 520,
        status: "Completed",
      },
      {
        id: "a45-h2",
        date: "2026-09-18",
        activity: "Saturday Badminton Mixer",
        type: "Used",
        credits: -40,
        balance: 600,
        status: "Completed",
      },
      {
        id: "a45-h3",
        date: "2026-09-15",
        activity: "Monthly top-up",
        type: "Added",
        credits: 200,
        balance: 640,
        status: "Completed",
      },
      {
        id: "a45-h4",
        date: "2026-09-12",
        activity: "Quiet Tuesday Reactivation",
        type: "Used",
        credits: -60,
        balance: 440,
        status: "Completed",
      },
      {
        id: "a45-h5",
        date: "2026-09-08",
        activity: "Unused Night Cup hold",
        type: "Refunded",
        credits: 25,
        balance: 500,
        status: "Completed",
      },
      {
        id: "a45-h6",
        date: "2026-09-01",
        activity: "Q2 promo credits",
        type: "Expired",
        credits: -30,
        balance: 475,
        status: "Completed",
      },
    ],
  },
  "apex-sports-pune": {
    available: 380,
    usedThisMonth: 145,
    expiringSoon: 40,
    usage: [
      {
        id: "pune-u1",
        activity: "Campaign promotion",
        credits: 70,
        date: "2026-09-19",
        status: "Completed",
      },
      {
        id: "pune-u2",
        activity: "Customer reactivation",
        credits: 45,
        date: "2026-09-14",
        status: "Completed",
      },
      {
        id: "pune-u3",
        activity: "Open Match promotion",
        credits: 30,
        date: "2026-09-10",
        status: "Completed",
      },
    ],
    history: [
      {
        id: "pune-h1",
        date: "2026-09-19",
        activity: "Weeknight Box Cricket",
        type: "Used",
        credits: -70,
        balance: 380,
        status: "Completed",
      },
      {
        id: "pune-h2",
        date: "2026-09-14",
        activity: "Academy Parent Return",
        type: "Used",
        credits: -45,
        balance: 450,
        status: "Completed",
      },
      {
        id: "pune-h3",
        date: "2026-09-10",
        activity: "Sunday Social Squash",
        type: "Used",
        credits: -30,
        balance: 495,
        status: "Completed",
      },
      {
        id: "pune-h4",
        date: "2026-09-05",
        activity: "Partner credit grant",
        type: "Added",
        credits: 150,
        balance: 525,
        status: "Completed",
      },
      {
        id: "pune-h5",
        date: "2026-09-02",
        activity: "Partial campaign refund",
        type: "Refunded",
        credits: 20,
        balance: 375,
        status: "Completed",
      },
      {
        id: "pune-h6",
        date: "2026-08-28",
        activity: "Summer pack leftover",
        type: "Expired",
        credits: -25,
        balance: 355,
        status: "Completed",
      },
    ],
  },
  "urban-play-mumbai": {
    available: 640,
    usedThisMonth: 210,
    expiringSoon: 75,
    usage: [
      {
        id: "mum-u1",
        activity: "Campaign promotion",
        credits: 95,
        date: "2026-09-21",
        status: "Completed",
      },
      {
        id: "mum-u2",
        activity: "Open Match promotion",
        credits: 55,
        date: "2026-09-17",
        status: "Completed",
      },
      {
        id: "mum-u3",
        activity: "Customer reactivation",
        credits: 60,
        date: "2026-09-11",
        status: "Completed",
      },
    ],
    history: [
      {
        id: "mum-h1",
        date: "2026-09-21",
        activity: "Lunchtime Padél Push",
        type: "Used",
        credits: -95,
        balance: 640,
        status: "Completed",
      },
      {
        id: "mum-h2",
        date: "2026-09-17",
        activity: "Friday Night Social",
        type: "Used",
        credits: -55,
        balance: 735,
        status: "Completed",
      },
      {
        id: "mum-h3",
        date: "2026-09-11",
        activity: "Quiet Regulars Return",
        type: "Used",
        credits: -60,
        balance: 790,
        status: "Completed",
      },
      {
        id: "mum-h4",
        date: "2026-09-06",
        activity: "Venue growth pack",
        type: "Added",
        credits: 250,
        balance: 850,
        status: "Completed",
      },
      {
        id: "mum-h5",
        date: "2026-09-03",
        activity: "Underspent Open Day",
        type: "Refunded",
        credits: 40,
        balance: 600,
        status: "Completed",
      },
      {
        id: "mum-h6",
        date: "2026-08-30",
        activity: "Launch bonus lapse",
        type: "Expired",
        credits: -35,
        balance: 560,
        status: "Completed",
      },
    ],
  },
};

export function getGrowthCreditsData(venueId: VenueId): GrowthCreditsData {
  return CREDITS_BY_VENUE[venueId] || CREDITS_BY_VENUE["arena-45"];
}
