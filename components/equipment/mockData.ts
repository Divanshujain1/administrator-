export type EquipmentCondition = "Good" | "Inspection due" | "Damaged";

export type EquipmentItem = {
  id: string;
  name: string;
  category: string;
  inventory: number;
  available: number;
  issued: number;
  rental: number;
  deposit: number;
  condition: EquipmentCondition;
  lastService: string;
};

export const EQUIPMENT_CATEGORIES = [
  "Racquet",
  "Team kit",
  "Bat",
  "Gloves",
  "Float",
  "Ball",
  "Other",
] as const;

export const EQUIPMENT_CONDITIONS: EquipmentCondition[] = [
  "Good",
  "Inspection due",
  "Damaged",
];

export function nextEquipmentId(items: EquipmentItem[]): string {
  const nums = items
    .map((e) => parseInt(e.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `EQ-${String(max + 1).padStart(2, "0")}`;
}

const SEED: EquipmentItem[] = [
  {
    id: "EQ-01",
    name: "Badminton Racquet",
    category: "Racquet",
    inventory: 12,
    available: 7,
    issued: 5,
    rental: 100,
    deposit: 500,
    condition: "Good",
    lastService: "2026-09-01",
  },
  {
    id: "EQ-02",
    name: "Football Bib Set",
    category: "Team kit",
    inventory: 8,
    available: 5,
    issued: 3,
    rental: 150,
    deposit: 300,
    condition: "Good",
    lastService: "2026-08-20",
  },
  {
    id: "EQ-03",
    name: "Cricket Bat",
    category: "Bat",
    inventory: 6,
    available: 2,
    issued: 4,
    rental: 180,
    deposit: 800,
    condition: "Inspection due",
    lastService: "2026-07-15",
  },
  {
    id: "EQ-04",
    name: "Goalkeeper Gloves",
    category: "Gloves",
    inventory: 4,
    available: 4,
    issued: 0,
    rental: 80,
    deposit: 400,
    condition: "Good",
    lastService: "2026-09-10",
  },
  {
    id: "EQ-05",
    name: "Padel Racquet",
    category: "Racquet",
    inventory: 6,
    available: 3,
    issued: 3,
    rental: 200,
    deposit: 1000,
    condition: "Good",
    lastService: "2026-09-05",
  },
  {
    id: "EQ-06",
    name: "Swimming Kickboard",
    category: "Float",
    inventory: 20,
    available: 18,
    issued: 2,
    rental: 50,
    deposit: 200,
    condition: "Good",
    lastService: "2026-09-12",
  },
  {
    id: "EQ-07",
    name: "Basketball",
    category: "Ball",
    inventory: 5,
    available: 2,
    issued: 3,
    rental: 60,
    deposit: 300,
    condition: "Damaged",
    lastService: "2026-06-10",
  },
];

export function getEquipmentData(): EquipmentItem[] {
  return SEED.map((item) => ({ ...item }));
}
