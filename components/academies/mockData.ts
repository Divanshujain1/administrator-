export type AcademyBatch = {
  id: string;
  sport: string;
  group: string;
  timing: string;
  coach: string;
  students: number;
  max: number;
  fee: number;
  days: string;
  startTime: string;
  endTime: string;
  roster: string[];
};

export const BATCH_SPORTS = ["Football", "Badminton", "Cricket", "Padel"] as const;
export const BATCH_COACHES = ["Amit Jadhav", "Neha Patil", "Hemant Bhatia"] as const;
export const BATCH_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function formatTiming(days: string, startTime: string, endTime: string): string {
  const range = startTime && endTime ? `${startTime}–${endTime}` : startTime;
  return days ? `${days} ${range}`.trim() : range;
}

export function nextBatchId(batches: AcademyBatch[]): string {
  const nums = batches
    .map((b) => parseInt(b.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `BCH-${String(max + 1).padStart(2, "0")}`;
}

const SEED: AcademyBatch[] = [
  {
    id: "BCH-01",
    sport: "Football",
    group: "U-14 Boys",
    timing: "Mon/Wed/Fri 17:00–18:00",
    coach: "Amit Jadhav",
    students: 3,
    max: 30,
    fee: 3500,
    days: "Mon/Wed/Fri",
    startTime: "17:00",
    endTime: "18:00",
    roster: ["Rohan Mehta", "Vikram Singhania", "Priya Sharma"],
  },
  {
    id: "BCH-02",
    sport: "Badminton",
    group: "Adults Beginner",
    timing: "Tue/Thu 07:00–08:00",
    coach: "Neha Patil",
    students: 2,
    max: 12,
    fee: 2000,
    days: "Tue/Thu",
    startTime: "07:00",
    endTime: "08:00",
    roster: ["Ananya Kulkarni", "Priya Sharma"],
  },
  {
    id: "BCH-03",
    sport: "Cricket",
    group: "U-16 Elite",
    timing: "Sat/Sun 08:00–09:30",
    coach: "Hemant Bhatia",
    students: 2,
    max: 20,
    fee: 4000,
    days: "Sat/Sun",
    startTime: "08:00",
    endTime: "09:30",
    roster: ["Rohan Mehta", "Vikram Singhania"],
  },
];

export function getBatchesData(): AcademyBatch[] {
  return SEED.map((b) => ({ ...b, roster: [...b.roster] }));
}
