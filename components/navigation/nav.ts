export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: string;
  section: string;
};

export type NavGroup = {
  section: string;
  items: NavItem[];
};

/** Exact labels, icons, and order from VenueOS Netlify reference. */
export const NAV_GROUPS: NavGroup[] = [
  {
    section: "Operate",
    items: [
      { id: "overview", label: "Overview", href: "/overview", icon: "⌂", section: "Operate" },
      { id: "calendar", label: "Calendar", href: "/calendar", icon: "▦", section: "Operate" },
      { id: "bookings", label: "Bookings", href: "/bookings", icon: "◫", section: "Operate" },
      { id: "bulk", label: "Bulk Bookings", href: "/bulk", icon: "▤", section: "Operate" },
      { id: "facilities", label: "Facilities", href: "/facilities", icon: "▥", section: "Operate" },
      { id: "open-matches", label: "Open Matches", href: "/open-matches", icon: "⚽", section: "Operate" },
    ],
  },
  {
    section: "Customers",
    items: [
      { id: "customers", label: "Customers", href: "/customers", icon: "♙", section: "Customers" },
      { id: "memberships", label: "Memberships", href: "/memberships", icon: "◇", section: "Customers" },
      { id: "academies", label: "Academies & Coaching", href: "/academies", icon: "◎", section: "Customers" },
    ],
  },
  {
    section: "Money",
    items: [
      { id: "payments", label: "Payments", href: "/payments", icon: "₹", section: "Money" },
      { id: "invoices", label: "Invoices", href: "/invoices", icon: "▧", section: "Money" },
      { id: "settlements", label: "Settlements", href: "/settlements", icon: "⇄", section: "Money" },
      { id: "pricing", label: "Pricing", href: "/pricing", icon: "％", section: "Money" },
    ],
  },
  {
    section: "Operations",
    items: [
      { id: "staff", label: "Staff", href: "/staff", icon: "♟", section: "Operations" },
      { id: "equipment", label: "Equipment", href: "/equipment", icon: "⌁", section: "Operations" },
      { id: "maintenance", label: "Maintenance", href: "/maintenance", icon: "⚙", section: "Operations" },
      { id: "events", label: "Events & Tournaments", href: "/events", icon: "◉", section: "Operations" },
    ],
  },
  {
    section: "Grow",
    items: [
      { id: "growth", label: "Growth Studio", href: "/growth", icon: "↗", section: "Grow" },
      { id: "campaigns", label: "Campaigns", href: "/campaigns", icon: "◈", section: "Grow" },
      { id: "credits", label: "Growth Credits", href: "/credits", icon: "✦", section: "Grow" },
      { id: "ad-wallet", label: "Ad Wallet", href: "/ad-wallet", icon: "▣", section: "Grow" },
      { id: "reviews", label: "Reviews", href: "/reviews", icon: "★", section: "Grow" },
    ],
  },
  {
    section: "Control",
    items: [
      { id: "reports", label: "Reports", href: "/reports", icon: "▥", section: "Control" },
      { id: "venue-setup", label: "Venue Setup", href: "/venue-setup", icon: "⌘", section: "Control" },
      { id: "integrations", label: "Integrations", href: "/integrations", icon: "⛓", section: "Control" },
      { id: "audit", label: "Audit Logs", href: "/audit", icon: "☷", section: "Control" },
      { id: "support", label: "Support", href: "/support", icon: "?", section: "Control" },
      { id: "settings", label: "Settings", href: "/settings", icon: "⚙", section: "Control" },
    ],
  },
];

export const NAV_SUBTITLES: Record<string, string> = {
  overview: "Live operations and business performance",
  calendar: "Real-time facility inventory and scheduling",
  bookings: "Online, offline, walk-in and recurring reservations",
  bulk: "Commercial agreements across dates, facilities and venues",
  facilities: "Courts, turfs, dependencies and availability rules",
  "open-matches": "Turn empty inventory into successful community matches",
  customers: "Sports CRM, consent and player value",
  memberships: "Passbooks, usage, renewals and retention",
  academies: "Coaching batches, attendance and fee tracking",
  payments: "Online, offline and split-payment reconciliation",
  invoices: "GST-ready invoices, receipts and credit notes",
  settlements: "Payouts, commissions and reconciliation",
  pricing: "Time, sport, demand and customer-based pricing",
  staff: "Roles, shifts, permissions and accountability",
  equipment: "Reservations, issue, return, damage and deposits",
  maintenance: "Assets, preventive work and venue downtime",
  events: "Tournaments, corporate days and registrations",
  growth: "Objective-first venue marketing services",
  campaigns: "Production, approval, distribution and attribution",
  credits: "Transparent marketing-service consumption ledger",
  "ad-wallet": "External media expenditure in Indian rupees",
  reviews: "Verified feedback and venue quality",
  reports: "Operational, financial and growth intelligence",
  "venue-setup": "Business, location, facilities and policies",
  integrations: "Payments, messaging, accounting and APIs",
  audit: "Immutable record of sensitive actions",
  support: "Issues, onboarding and service requests",
  settings: "Organisation preferences and defaults",
};

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function findNavItemByHref(pathname: string): NavItem | undefined {
  if (pathname === "/overview" || pathname === "/dashboard") {
    return ALL_NAV_ITEMS.find((i) => i.id === "overview");
  }
  return ALL_NAV_ITEMS.find(
    (i) => i.href === pathname || pathname.startsWith(`${i.href}/`),
  );
}

/** Old Operate & dashboard URLs → flat app routes */
export const OPERATE_REDIRECTS: { source: string; destination: string }[] = [
  { source: "/operate", destination: "/overview" },
  { source: "/dashboard", destination: "/overview" },
  { source: "/operate/calendar", destination: "/calendar" },
  { source: "/operate/bookings", destination: "/bookings" },
  { source: "/operate/bulk-bookings", destination: "/bulk" },
  { source: "/operate/facilities", destination: "/facilities" },
  { source: "/operate/open-matches", destination: "/open-matches" },
];
