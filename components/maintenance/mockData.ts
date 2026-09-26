export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus = "Open" | "Scheduled" | "In progress" | "Completed";

export type MaintenanceTask = {
  id: string;
  asset: string;
  priority: TaskPriority;
  due: string;
  assignee: string;
  status: TaskStatus;
  notes: string;
};

export const TASK_PRIORITIES: TaskPriority[] = ["High", "Medium", "Low"];
export const TASK_STATUSES: TaskStatus[] = ["Open", "Scheduled", "In progress", "Completed"];

export const TASK_ASSIGNEES = [
  "Rakesh More",
  "Neha Patil",
  "Amit Jadhav",
  "Hemant Bhatia",
] as const;

export function nextTaskId(tasks: MaintenanceTask[]): string {
  const nums = tasks
    .map((t) => parseInt(t.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 80;
  return `MT-${max + 1}`;
}

const SEED: MaintenanceTask[] = [
  {
    id: "MT-81",
    asset: "Badminton Court 2 flooring",
    priority: "High",
    due: "2026-09-19",
    assignee: "Rakesh More",
    status: "In progress",
    notes: "Surface bubbling near baseline, player safety risk.",
  },
  {
    id: "MT-82",
    asset: "Floodlight bank B",
    priority: "Medium",
    due: "2026-09-22",
    assignee: "Rakesh More",
    status: "Scheduled",
    notes: "3 of 8 bulbs at 70% lux output.",
  },
  {
    id: "MT-83",
    asset: "First-aid inventory",
    priority: "Low",
    due: "2026-09-25",
    assignee: "Neha Patil",
    status: "Open",
    notes: "Restock bandages and antiseptic spray.",
  },
  {
    id: "MT-84",
    asset: "HVAC — Sports Hall",
    priority: "High",
    due: "2026-09-20",
    assignee: "Amit Jadhav",
    status: "Open",
    notes: "Cooling capacity dropped by ~30% — service call booked.",
  },
  {
    id: "MT-85",
    asset: "Swimming pool pump filter",
    priority: "Medium",
    due: "2026-09-28",
    assignee: "Rakesh More",
    status: "Scheduled",
    notes: "Monthly filter replacement due.",
  },
  {
    id: "MT-80",
    asset: "Gym treadmill #3",
    priority: "Low",
    due: "2026-09-15",
    assignee: "Neha Patil",
    status: "Completed",
    notes: "Belt replaced and motor lubricated.",
  },
];

export function getMaintenanceData(): MaintenanceTask[] {
  return SEED.map((task) => ({ ...task }));
}
