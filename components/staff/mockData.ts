import type { VenueId } from "@/components/operate/VenueContext";
import { OPERATE_VENUES } from "@/components/operate/VenueContext";

export type StaffStatus = "Active" | "On shift" | "Off duty" | "Inactive" | "Invited";

export type StaffMember = {
  id: string;
  name: string;
  role: string;
  access: string;
  shift: string;
  phone: string;
  email: string;
  status: StaffStatus;
  avatar: string;
  permissions: string[];
};

export const STAFF_ROLES = [
  "Organisation Owner",
  "Venue Manager",
  "Receptionist",
  "Maintenance Staff",
  "Security",
  "Coach",
] as const;

export const STAFF_STATUSES: StaffStatus[] = [
  "Active",
  "On shift",
  "Off duty",
  "Inactive",
  "Invited",
];

export const STAFF_PERMISSIONS = [
  { id: "calendar", label: "Calendar" },
  { id: "bookings", label: "Bookings" },
  { id: "payments", label: "Payments" },
  { id: "staff", label: "Staff" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
] as const;

export function defaultPermissionsForRole(role: string): string[] {
  switch (role) {
    case "Organisation Owner":
      return STAFF_PERMISSIONS.map((p) => p.id);
    case "Venue Manager":
      return ["calendar", "bookings", "payments", "staff", "reports"];
    case "Receptionist":
      return ["calendar", "bookings", "payments"];
    case "Maintenance Staff":
      return ["calendar"];
    case "Security":
      return ["calendar"];
    case "Coach":
      return ["calendar", "bookings"];
    default:
      return ["calendar", "bookings"];
  }
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function nextStaffId(staff: StaffMember[]): string {
  const nums = staff
    .map((s) => parseInt(s.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `STF-${String(max + 1).padStart(2, "0")}`;
}

const SEED: StaffMember[] = [
  {
    id: "STF-01",
    name: "Hemant Bhatia",
    role: "Organisation Owner",
    access: "All venues",
    shift: "Flexible",
    phone: "+91 98765 00001",
    email: "hemant@venueos.app",
    status: "Active",
    avatar: "HB",
    permissions: defaultPermissionsForRole("Organisation Owner"),
  },
  {
    id: "STF-02",
    name: "Amit Jadhav",
    role: "Venue Manager",
    access: "Arena 45 Sports Hub",
    shift: "2 PM–11 PM",
    phone: "+91 98765 00002",
    email: "amit@venueos.app",
    status: "On shift",
    avatar: "AJ",
    permissions: defaultPermissionsForRole("Venue Manager"),
  },
  {
    id: "STF-03",
    name: "Neha Patil",
    role: "Receptionist",
    access: "Arena 45 Sports Hub",
    shift: "6 AM–3 PM",
    phone: "+91 98765 00003",
    email: "neha@venueos.app",
    status: "On shift",
    avatar: "NP",
    permissions: defaultPermissionsForRole("Receptionist"),
  },
  {
    id: "STF-04",
    name: "Rakesh More",
    role: "Maintenance Staff",
    access: "Arena 45 Sports Hub",
    shift: "9 AM–6 PM",
    phone: "+91 98765 00004",
    email: "rakesh@venueos.app",
    status: "Active",
    avatar: "RM",
    permissions: defaultPermissionsForRole("Maintenance Staff"),
  },
  {
    id: "STF-05",
    name: "Sunita Kamble",
    role: "Receptionist",
    access: "Arena 45 Sports Hub",
    shift: "3 PM–11 PM",
    phone: "+91 98765 00005",
    email: "sunita@venueos.app",
    status: "Off duty",
    avatar: "SK",
    permissions: defaultPermissionsForRole("Receptionist"),
  },
  {
    id: "STF-06",
    name: "Deepak Nair",
    role: "Security",
    access: "Arena 45 Sports Hub",
    shift: "10 PM–6 AM",
    phone: "+91 98765 00006",
    email: "deepak@venueos.app",
    status: "On shift",
    avatar: "DN",
    permissions: defaultPermissionsForRole("Security"),
  },
];

export function getStaffData(venueId: VenueId): StaffMember[] {
  const venue = OPERATE_VENUES.find((v) => v.id === venueId) ?? OPERATE_VENUES[0];
  return SEED.map((s) => ({
    ...s,
    access: s.access === "All venues" ? "All venues" : venue.name,
    permissions: [...s.permissions],
  }));
}
