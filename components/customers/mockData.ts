export type CustomerStatus = "Active" | "At Risk" | "VIP" | "Churned";

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  totalSpend: number;
  lastVisit: string;
  status: CustomerStatus;
  sport?: string;
  skillLevel?: string;
};

export const CUSTOMER_STATUSES: CustomerStatus[] = ["Active", "At Risk", "VIP", "Churned"];

export const CUSTOMER_SPORTS = [
  "Badminton",
  "Football",
  "Cricket",
  "Padel",
  "Tennis",
  "Multi-sport",
] as const;

export const CUSTOMER_SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export function nextCustomerId(customers: Customer[]): string {
  const nums = customers
    .map((c) => parseInt(c.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `CUS-${String(max + 1).padStart(3, "0")}`;
}

const SEED: Customer[] = [
  {
    id: "CUS-001",
    name: "Rohan Mehta",
    phone: "+91 9876543210",
    email: "rohan@example.com",
    totalSpend: 14500,
    lastVisit: "2026-09-20",
    status: "Active",
    sport: "Football",
    skillLevel: "Intermediate",
  },
  {
    id: "CUS-002",
    name: "Ananya Kulkarni",
    phone: "+91 9123456789",
    email: "ananya.k@example.com",
    totalSpend: 3200,
    lastVisit: "2026-09-15",
    status: "At Risk",
    sport: "Badminton",
    skillLevel: "Beginner",
  },
  {
    id: "CUS-003",
    name: "BluePeak Tech (Corporate)",
    phone: "+91 9988776655",
    email: "admin@bluepeak.com",
    totalSpend: 124000,
    lastVisit: "2026-09-18",
    status: "VIP",
    sport: "Multi-sport",
    skillLevel: "Advanced",
  },
  {
    id: "CUS-004",
    name: "Vikram Singhania",
    phone: "+91 9754321098",
    email: "vikram.s@example.com",
    totalSpend: 800,
    lastVisit: "2026-08-01",
    status: "Churned",
    sport: "Cricket",
    skillLevel: "Intermediate",
  },
  {
    id: "CUS-005",
    name: "Priya Sharma",
    phone: "+91 9665544332",
    email: "priya1990@example.com",
    totalSpend: 8900,
    lastVisit: "2026-09-21",
    status: "Active",
    sport: "Badminton",
    skillLevel: "Advanced",
  },
];

export function getCustomersData(): Customer[] {
  return SEED.map((c) => ({ ...c }));
}

export function customerNameOptions(customers: Customer[]): string[] {
  return customers.map((c) => c.name);
}
