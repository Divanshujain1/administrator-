export type AgreementStatus = "Active" | "Confirmed" | "Draft";
export type AgreementType = "Recurring" | "Event";

export type BulkAgreement = {
  id: string;
  client: string;
  type: AgreementType;
  dates: string;
  courts: string;
  amount: number;
  status: AgreementStatus;
  startDate: string;
  endDate: string;
  time: string;
};

export const AGREEMENT_TYPES: AgreementType[] = ["Recurring", "Event"];
export const AGREEMENT_STATUSES: AgreementStatus[] = ["Active", "Confirmed", "Draft"];
export const AGREEMENT_FACILITIES = [
  "Turf A",
  "Turf B",
  "Turf C",
  "All Courts",
  "Turf A, Turf B",
] as const;

export function formatAgreementDates(startDate: string, endDate: string, time: string): string {
  if (startDate && endDate && startDate !== endDate) {
    return time ? `${startDate} to ${endDate} · ${time}` : `${startDate} to ${endDate}`;
  }
  return time ? `${startDate} · ${time}` : startDate;
}

export function nextAgreementId(items: BulkAgreement[]): string {
  const nums = items
    .map((b) => parseInt(b.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 1000;
  return `BLK-${max + 1}`;
}

const SEED: BulkAgreement[] = [
  {
    id: "BLK-1001",
    client: "Mumbai FC Academy",
    type: "Recurring",
    dates: "Every Mon/Wed (3mo)",
    courts: "Turf A, Turf B",
    amount: 45000,
    status: "Active",
    startDate: "2026-09-01",
    endDate: "2026-11-30",
    time: "17:00",
  },
  {
    id: "BLK-1002",
    client: "TechCorp Annual Sports",
    type: "Event",
    dates: "2026-10-15 to 2026-10-16",
    courts: "All Courts",
    amount: 120000,
    status: "Confirmed",
    startDate: "2026-10-15",
    endDate: "2026-10-16",
    time: "09:00",
  },
  {
    id: "BLK-1003",
    client: "Local League Qualifiers",
    type: "Event",
    dates: "2026-11-01",
    courts: "Turf C",
    amount: 15000,
    status: "Draft",
    startDate: "2026-11-01",
    endDate: "2026-11-01",
    time: "16:00",
  },
];

export function getAgreementsData(): BulkAgreement[] {
  return SEED.map((b) => ({ ...b }));
}
