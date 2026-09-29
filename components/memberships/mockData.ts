export type MembershipStatus = "Active" | "Expiring soon" | "Expired";

export type Membership = {
  id: string;
  customer: string;
  plan: string;
  status: MembershipStatus;
  startDate: string;
  expires: string;
  usage: string;
};

export const MEMBERSHIP_STATUSES: MembershipStatus[] = ["Active", "Expiring soon", "Expired"];

export const MEMBERSHIP_PLANS = [
  { name: "Gold Annual", days: 365, usage: "0 / 100 hrs" },
  { name: "Silver Monthly", days: 30, usage: "0 / 10 hrs" },
  { name: "Weekend Pass", days: 30, usage: "0 / 10 hrs" },
] as const;

export function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function nextMembershipId(items: Membership[]): string {
  const nums = items
    .map((m) => parseInt(m.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `MEM-${String(max + 1).padStart(3, "0")}`;
}

const SEED: Membership[] = [
  {
    id: "MEM-001",
    customer: "Rohan Mehta",
    plan: "Gold Annual",
    status: "Active",
    startDate: "2026-09-20",
    expires: "2027-09-20",
    usage: "45 / 100 hrs",
  },
  {
    id: "MEM-002",
    customer: "Ananya Kulkarni",
    plan: "Silver Monthly",
    status: "Expiring soon",
    startDate: "2026-08-31",
    expires: "2026-09-30",
    usage: "8 / 10 hrs",
  },
  {
    id: "MEM-003",
    customer: "Vikram Singhania",
    plan: "Weekend Pass",
    status: "Expired",
    startDate: "2026-07-02",
    expires: "2026-08-01",
    usage: "10 / 10 hrs",
  },
  {
    id: "MEM-004",
    customer: "Priya Sharma",
    plan: "Gold Annual",
    status: "Active",
    startDate: "2026-01-15",
    expires: "2027-01-15",
    usage: "12 / 100 hrs",
  },
];

export function getMembershipsData(): Membership[] {
  return SEED.map((m) => ({ ...m }));
}
