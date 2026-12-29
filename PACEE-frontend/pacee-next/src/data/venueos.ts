/** VenueOS marketing copy for `/business`. Swap enquire.href when sales contact is confirmed. */

export const venueOsEnquire = {
  href: "mailto:hello@pacee.in?subject=VenueOS%20enquiry",
  label: "Enquire About VenueOS",
  note: "Beta — contact details may change.",
} as const;

export const venueOsSections = {
  capabilities: "capabilities",
  multiVenue: "multi-venue",
  pacee: "pacee",
  enquire: "enquire",
} as const;

export type VenueOsCapability = {
  id: string;
  title: string;
  body: string;
  /** Featured items render in the lead strip; others in the staggered list. */
  featured?: boolean;
};

export type VenueOsDemoTabId = "memberships" | "staff" | "events" | "setup";

export type VenueOsDemoRow = {
  id: string;
  label: string;
  status: string;
};

export type VenueOsDemoTab = {
  id: VenueOsDemoTabId;
  label: string;
  panelTitle: string;
  rows: VenueOsDemoRow[];
  context: { org: string; role: string; access: string };
};

/** Local interactive preview data for the business hero — not live VenueOS. */
export const venueOsDemoTabs: VenueOsDemoTab[] = [
  {
    id: "memberships",
    label: "Memberships",
    panelTitle: "Membership desk",
    rows: [
      { id: "m1", label: "Gold annual — Ravi K.", status: "Active" },
      { id: "m2", label: "Day pass — Walk-in", status: "Issued" },
      { id: "m3", label: "Family plan — renewal", status: "Due" },
    ],
    context: { org: "Multi-venue", role: "Manager", access: "Venue-scoped" },
  },
  {
    id: "staff",
    label: "Staff",
    panelTitle: "Staff & permissions",
    rows: [
      { id: "s1", label: "Invite — Staff", status: "Pending" },
      { id: "s2", label: "Priya · Manager", status: "Active" },
      { id: "s3", label: "Finance team · Venue B", status: "Scoped" },
    ],
    context: { org: "Multi-venue", role: "Owner", access: "Org-wide" },
  },
  {
    id: "events",
    label: "Events",
    panelTitle: "Events desk",
    rows: [
      { id: "e1", label: "Weekend padel mixer", status: "Open" },
      { id: "e2", label: "Junior academy cup", status: "Draft" },
      { id: "e3", label: "Corporate tournament", status: "Full" },
    ],
    context: { org: "Multi-venue", role: "Manager", access: "Venue-scoped" },
  },
  {
    id: "setup",
    label: "Setup",
    panelTitle: "Venue setup",
    rows: [
      { id: "u1", label: "Operating hours", status: "Configured" },
      { id: "u2", label: "Court facilities", status: "3 courts" },
      { id: "u3", label: "Banking details", status: "Review" },
    ],
    context: { org: "Single org", role: "Owner", access: "Full" },
  },
];

export const venueOsCapabilities: VenueOsCapability[] = [
  {
    id: "memberships",
    title: "Customers and memberships",
    body: "Customer records, membership plans, issued memberships, renewals, and passbooks — one of the more complete areas of the desk today.",
    featured: true,
  },
  {
    id: "staff",
    title: "Staff and permissions",
    body: "Invite staff to specific venues, assign roles, and manage permissions scoped to their venue assignments.",
    featured: true,
  },
  {
    id: "bookings",
    title: "Bookings and facilities",
    body: "Manage bookings, walk-ins, facilities, and venue availability. Calendar tools are in progress — not a full real-time scheduling engine yet.",
  },
  {
    id: "academies",
    title: "Academies and coaching",
    body: "Run academies, coaching batches, and rosters. Attendance and fee automation are not claimed as complete.",
  },
  {
    id: "events",
    title: "Events and tournaments",
    body: "Create and manage events, registrations, and related operations from the same workspace.",
  },
  {
    id: "payments",
    title: "Payments and financial operations",
    body: "Work with payments, invoices, and settlements as operational areas. End-to-end booking-to-settlement automation is not assumed.",
  },
  {
    id: "setup",
    title: "Venue setup",
    body: "Configure venue details, operating hours, policies, facilities, and banking information.",
  },
  {
    id: "growth",
    title: "Growth and reporting",
    body: "Campaigns, growth credits, and operational reports. No guaranteed growth or advanced analytics claims.",
  },
];
