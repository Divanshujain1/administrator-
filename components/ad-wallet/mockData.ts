import type { VenueId } from "@/components/operate/VenueContext";

export type WalletTxnType =
  | "Added"
  | "Spent"
  | "Reserved"
  | "Released"
  | "Refunded";

export type WalletTxnStatus = "Completed" | "Pending" | "Refunded";

export type WalletTransaction = {
  id: string;
  venueId: VenueId;
  date: string;
  label: string;
  campaign: string;
  type: WalletTxnType;
  amount: number;
  balanceAfter: number;
  status: WalletTxnStatus;
};

export type CampaignWalletUsage = {
  id: string;
  campaignName: string;
  spent: number;
  revenue: number;
  bookings: number;
};

export type AdWalletData = {
  venueId: VenueId;
  availableBalance: number;
  reservedBalance: number;
  totalAdded: number;
  spentThisMonth: number;
  transactions: WalletTransaction[];
  campaignUsage: CampaignWalletUsage[];
};

export type WalletFiltersState = {
  search: string;
  type: "" | WalletTxnType;
  datePreset: "" | "week" | "month" | "custom";
  customFrom: string;
  customTo: string;
  campaign: string;
  status: "" | WalletTxnStatus;
};

export const EMPTY_WALLET_FILTERS: WalletFiltersState = {
  search: "",
  type: "",
  datePreset: "",
  customFrom: "",
  customTo: "",
  campaign: "",
  status: "",
};

export const TXN_TYPES: WalletTxnType[] = [
  "Added",
  "Spent",
  "Reserved",
  "Released",
  "Refunded",
];

export const TXN_STATUSES: WalletTxnStatus[] = [
  "Completed",
  "Pending",
  "Refunded",
];

export function formatInr(amount: number): string {
  return `₹${Math.abs(amount).toLocaleString("en-IN")}`;
}

export function formatSignedInr(amount: number): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "−" : "";
  return `${sign}${formatInr(amount)}`;
}

export function computeRoas(revenue: number, spent: number): number {
  if (spent <= 0) return 0;
  return Math.round((revenue / spent) * 10) / 10;
}

export function computeWalletPerformance(data: AdWalletData) {
  const spent = data.campaignUsage.reduce((s, c) => s + c.spent, 0);
  const revenue = data.campaignUsage.reduce((s, c) => s + c.revenue, 0);
  return {
    campaignsUsingWallet: data.campaignUsage.length,
    revenueAttributed: revenue,
    roas: computeRoas(revenue, spent || data.spentThisMonth),
  };
}

function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? 6 : day - 1;
  x.setDate(x.getDate() - diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function filtersAreActive(f: WalletFiltersState): boolean {
  return Boolean(
    f.search.trim() ||
      f.type ||
      f.datePreset ||
      f.campaign ||
      f.status ||
      f.customFrom ||
      f.customTo,
  );
}

export function filterTransactions(
  rows: WalletTransaction[],
  filters: WalletFiltersState,
  now = new Date(),
): WalletTransaction[] {
  const q = filters.search.trim().toLowerCase();
  const weekStart = startOfWeek(now).toISOString().slice(0, 10);
  const monthStart = startOfMonth(now).toISOString().slice(0, 10);

  return rows.filter((row) => {
    if (q) {
      const hay = `${row.label} ${row.campaign} ${row.type} ${row.id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.type && row.type !== filters.type) return false;
    if (filters.campaign && row.campaign !== filters.campaign) return false;
    if (filters.status && row.status !== filters.status) return false;

    if (filters.datePreset === "week" && row.date < weekStart) return false;
    if (filters.datePreset === "month" && row.date < monthStart) return false;
    if (filters.datePreset === "custom") {
      if (filters.customFrom && row.date < filters.customFrom) return false;
      if (filters.customTo && row.date > filters.customTo) return false;
    }
    return true;
  });
}

export function campaignOptionsFromTxns(
  rows: WalletTransaction[],
): string[] {
  const set = new Set<string>();
  for (const r of rows) {
    if (r.campaign && r.campaign !== "—" && r.campaign !== "Manual top-up") {
      set.add(r.campaign);
    }
  }
  return Array.from(set).sort();
}

const WALLET_BY_VENUE: Record<VenueId, AdWalletData> = {
  "arena-45": {
    venueId: "arena-45",
    availableBalance: 12500,
    reservedBalance: 3200,
    totalAdded: 25000,
    spentThisMonth: 8750,
    campaignUsage: [
      {
        id: "a45-wu1",
        campaignName: "Friday Football Push",
        spent: 2400,
        revenue: 9600,
        bookings: 16,
      },
      {
        id: "a45-wu2",
        campaignName: "Weekend Badminton Mixer",
        spent: 1800,
        revenue: 5400,
        bookings: 12,
      },
      {
        id: "a45-wu3",
        campaignName: "Quiet Tuesday Reactivation",
        spent: 1200,
        revenue: 3600,
        bookings: 9,
      },
      {
        id: "a45-wu4",
        campaignName: "Night Cup Awareness",
        spent: 2100,
        revenue: 8400,
        bookings: 14,
      },
      {
        id: "a45-wu5",
        campaignName: "New Player Welcome Week",
        spent: 1250,
        revenue: 3750,
        bookings: 8,
      },
    ],
    transactions: [
      {
        id: "a45-t1",
        venueId: "arena-45",
        date: "2026-09-22",
        label: "Campaign spend",
        campaign: "Friday Football Push",
        type: "Spent",
        amount: -1200,
        balanceAfter: 12500,
        status: "Completed",
      },
      {
        id: "a45-t2",
        venueId: "arena-45",
        date: "2026-09-21",
        label: "Wallet top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 5000,
        balanceAfter: 13700,
        status: "Completed",
      },
      {
        id: "a45-t3",
        venueId: "arena-45",
        date: "2026-09-20",
        label: "Budget reservation",
        campaign: "Weekend Badminton Mixer",
        type: "Reserved",
        amount: -2000,
        balanceAfter: 8700,
        status: "Pending",
      },
      {
        id: "a45-t4",
        venueId: "arena-45",
        date: "2026-09-19",
        label: "Campaign spend",
        campaign: "Quiet Tuesday Reactivation",
        type: "Spent",
        amount: -900,
        balanceAfter: 10700,
        status: "Completed",
      },
      {
        id: "a45-t5",
        venueId: "arena-45",
        date: "2026-09-18",
        label: "Hold released",
        campaign: "Half Turf Flash Fill",
        type: "Released",
        amount: 800,
        balanceAfter: 11600,
        status: "Completed",
      },
      {
        id: "a45-t6",
        venueId: "arena-45",
        date: "2026-09-17",
        label: "Campaign spend",
        campaign: "Night Cup Awareness",
        type: "Spent",
        amount: -1500,
        balanceAfter: 10800,
        status: "Completed",
      },
      {
        id: "a45-t7",
        venueId: "arena-45",
        date: "2026-09-15",
        label: "Budget reservation",
        campaign: "New Player Welcome Week",
        type: "Reserved",
        amount: -1200,
        balanceAfter: 12300,
        status: "Pending",
      },
      {
        id: "a45-t8",
        venueId: "arena-45",
        date: "2026-09-14",
        label: "Partial refund",
        campaign: "Monsoon Midweek Offer",
        type: "Refunded",
        amount: 450,
        balanceAfter: 13500,
        status: "Refunded",
      },
      {
        id: "a45-t9",
        venueId: "arena-45",
        date: "2026-09-12",
        label: "Campaign spend",
        campaign: "Weekend Badminton Mixer",
        type: "Spent",
        amount: -1800,
        balanceAfter: 13050,
        status: "Completed",
      },
      {
        id: "a45-t10",
        venueId: "arena-45",
        date: "2026-09-10",
        label: "Wallet top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 10000,
        balanceAfter: 14850,
        status: "Completed",
      },
      {
        id: "a45-t11",
        venueId: "arena-45",
        date: "2026-09-08",
        label: "Campaign spend",
        campaign: "Friday Football Push",
        type: "Spent",
        amount: -1200,
        balanceAfter: 4850,
        status: "Completed",
      },
      {
        id: "a45-t12",
        venueId: "arena-45",
        date: "2026-09-05",
        label: "Opening top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 10000,
        balanceAfter: 6050,
        status: "Completed",
      },
    ],
  },
  "apex-sports-pune": {
    venueId: "apex-sports-pune",
    availableBalance: 9800,
    reservedBalance: 2500,
    totalAdded: 20000,
    spentThisMonth: 7200,
    campaignUsage: [
      {
        id: "pune-wu1",
        campaignName: "Weeknight Box Cricket",
        spent: 2200,
        revenue: 8800,
        bookings: 18,
      },
      {
        id: "pune-wu2",
        campaignName: "Sunday Social Squash",
        spent: 1600,
        revenue: 4800,
        bookings: 10,
      },
      {
        id: "pune-wu3",
        campaignName: "Badminton Doubles Night",
        spent: 1900,
        revenue: 6650,
        bookings: 14,
      },
      {
        id: "pune-wu4",
        campaignName: "Student Peak Discount",
        spent: 1500,
        revenue: 4500,
        bookings: 20,
      },
    ],
    transactions: [
      {
        id: "pune-t1",
        venueId: "apex-sports-pune",
        date: "2026-09-22",
        label: "Campaign spend",
        campaign: "Weeknight Box Cricket",
        type: "Spent",
        amount: -1100,
        balanceAfter: 9800,
        status: "Completed",
      },
      {
        id: "pune-t2",
        venueId: "apex-sports-pune",
        date: "2026-09-21",
        label: "Budget reservation",
        campaign: "Sunday Social Squash",
        type: "Reserved",
        amount: -1500,
        balanceAfter: 10900,
        status: "Pending",
      },
      {
        id: "pune-t3",
        venueId: "apex-sports-pune",
        date: "2026-09-20",
        label: "Wallet top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 4000,
        balanceAfter: 12400,
        status: "Completed",
      },
      {
        id: "pune-t4",
        venueId: "apex-sports-pune",
        date: "2026-09-18",
        label: "Campaign spend",
        campaign: "Badminton Doubles Night",
        type: "Spent",
        amount: -950,
        balanceAfter: 8400,
        status: "Completed",
      },
      {
        id: "pune-t5",
        venueId: "apex-sports-pune",
        date: "2026-09-16",
        label: "Hold released",
        campaign: "Student Peak Discount",
        type: "Released",
        amount: 600,
        balanceAfter: 9350,
        status: "Completed",
      },
      {
        id: "pune-t6",
        venueId: "apex-sports-pune",
        date: "2026-09-14",
        label: "Campaign spend",
        campaign: "Weeknight Box Cricket",
        type: "Spent",
        amount: -1100,
        balanceAfter: 8750,
        status: "Completed",
      },
      {
        id: "pune-t7",
        venueId: "apex-sports-pune",
        date: "2026-09-12",
        label: "Partial refund",
        campaign: "Sunday Social Squash",
        type: "Refunded",
        amount: 350,
        balanceAfter: 9850,
        status: "Refunded",
      },
      {
        id: "pune-t8",
        venueId: "apex-sports-pune",
        date: "2026-09-10",
        label: "Budget reservation",
        campaign: "Badminton Doubles Night",
        type: "Reserved",
        amount: -1000,
        balanceAfter: 9500,
        status: "Pending",
      },
      {
        id: "pune-t9",
        venueId: "apex-sports-pune",
        date: "2026-09-08",
        label: "Campaign spend",
        campaign: "Student Peak Discount",
        type: "Spent",
        amount: -1500,
        balanceAfter: 10500,
        status: "Completed",
      },
      {
        id: "pune-t10",
        venueId: "apex-sports-pune",
        date: "2026-09-05",
        label: "Wallet top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 8000,
        balanceAfter: 12000,
        status: "Completed",
      },
      {
        id: "pune-t11",
        venueId: "apex-sports-pune",
        date: "2026-09-02",
        label: "Opening top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 8000,
        balanceAfter: 4000,
        status: "Completed",
      },
    ],
  },
  "urban-play-mumbai": {
    venueId: "urban-play-mumbai",
    availableBalance: 15200,
    reservedBalance: 4100,
    totalAdded: 30000,
    spentThisMonth: 9800,
    campaignUsage: [
      {
        id: "mum-wu1",
        campaignName: "Lunchtime Padél Push",
        spent: 2800,
        revenue: 11200,
        bookings: 22,
      },
      {
        id: "mum-wu2",
        campaignName: "Friday Night Social",
        spent: 2400,
        revenue: 9600,
        bookings: 18,
      },
      {
        id: "mum-wu3",
        campaignName: "Rooftop Sunrise Sessions",
        spent: 1600,
        revenue: 4800,
        bookings: 11,
      },
      {
        id: "mum-wu4",
        campaignName: "Corporate Futsal Blocks",
        spent: 3000,
        revenue: 15000,
        bookings: 8,
      },
    ],
    transactions: [
      {
        id: "mum-t1",
        venueId: "urban-play-mumbai",
        date: "2026-09-22",
        label: "Campaign spend",
        campaign: "Lunchtime Padél Push",
        type: "Spent",
        amount: -1400,
        balanceAfter: 15200,
        status: "Completed",
      },
      {
        id: "mum-t2",
        venueId: "urban-play-mumbai",
        date: "2026-09-21",
        label: "Wallet top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 7500,
        balanceAfter: 16600,
        status: "Completed",
      },
      {
        id: "mum-t3",
        venueId: "urban-play-mumbai",
        date: "2026-09-20",
        label: "Budget reservation",
        campaign: "Friday Night Social",
        type: "Reserved",
        amount: -2500,
        balanceAfter: 9100,
        status: "Pending",
      },
      {
        id: "mum-t4",
        venueId: "urban-play-mumbai",
        date: "2026-09-19",
        label: "Campaign spend",
        campaign: "Corporate Futsal Blocks",
        type: "Spent",
        amount: -2000,
        balanceAfter: 11600,
        status: "Completed",
      },
      {
        id: "mum-t5",
        venueId: "urban-play-mumbai",
        date: "2026-09-17",
        label: "Hold released",
        campaign: "Rooftop Sunrise Sessions",
        type: "Released",
        amount: 900,
        balanceAfter: 13600,
        status: "Completed",
      },
      {
        id: "mum-t6",
        venueId: "urban-play-mumbai",
        date: "2026-09-15",
        label: "Campaign spend",
        campaign: "Friday Night Social",
        type: "Spent",
        amount: -1200,
        balanceAfter: 12700,
        status: "Completed",
      },
      {
        id: "mum-t7",
        venueId: "urban-play-mumbai",
        date: "2026-09-13",
        label: "Partial refund",
        campaign: "Lunchtime Padél Push",
        type: "Refunded",
        amount: 500,
        balanceAfter: 13900,
        status: "Refunded",
      },
      {
        id: "mum-t8",
        venueId: "urban-play-mumbai",
        date: "2026-09-11",
        label: "Budget reservation",
        campaign: "Corporate Futsal Blocks",
        type: "Reserved",
        amount: -1600,
        balanceAfter: 13400,
        status: "Pending",
      },
      {
        id: "mum-t9",
        venueId: "urban-play-mumbai",
        date: "2026-09-09",
        label: "Campaign spend",
        campaign: "Rooftop Sunrise Sessions",
        type: "Spent",
        amount: -800,
        balanceAfter: 15000,
        status: "Completed",
      },
      {
        id: "mum-t10",
        venueId: "urban-play-mumbai",
        date: "2026-09-07",
        label: "Wallet top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 10000,
        balanceAfter: 15800,
        status: "Completed",
      },
      {
        id: "mum-t11",
        venueId: "urban-play-mumbai",
        date: "2026-09-04",
        label: "Campaign spend",
        campaign: "Lunchtime Padél Push",
        type: "Spent",
        amount: -1400,
        balanceAfter: 5800,
        status: "Completed",
      },
      {
        id: "mum-t12",
        venueId: "urban-play-mumbai",
        date: "2026-09-01",
        label: "Opening top-up",
        campaign: "Manual top-up",
        type: "Added",
        amount: 12500,
        balanceAfter: 7200,
        status: "Completed",
      },
    ],
  },
};

export function getAdWalletData(venueId: VenueId): AdWalletData {
  const seed = WALLET_BY_VENUE[venueId] || WALLET_BY_VENUE["arena-45"];
  return {
    ...seed,
    transactions: seed.transactions.map((t) => ({ ...t })),
    campaignUsage: seed.campaignUsage.map((c) => ({ ...c })),
  };
}

export function formatTxnDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}
