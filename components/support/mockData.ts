export type TicketStatus = "Open" | "In Progress" | "Resolved";
export type TicketPriority = "High" | "Medium" | "Low";

export type SupportTicket = {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  date: string;
  category: string;
  description: string;
  created: string;
};

export type SupportArticle = {
  id: string;
  title: string;
  category: string;
  body: string;
};

export const TICKET_CATEGORIES = ["Payments", "Onboarding", "Technical", "GST", "Other"] as const;
export const TICKET_PRIORITIES: TicketPriority[] = ["High", "Medium", "Low"];
export const TICKET_STATUSES: TicketStatus[] = ["Open", "In Progress", "Resolved"];

export function nextTicketId(tickets: SupportTicket[]): string {
  const nums = tickets
    .map((t) => parseInt(t.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 4000;
  return `TK-${max + 1}`;
}

const TICKET_SEED: SupportTicket[] = [
  {
    id: "TK-4021",
    subject: "WhatsApp OTP not delivering",
    status: "Open",
    priority: "High",
    date: "2 hrs ago",
    category: "Technical",
    description: "Players are not receiving WhatsApp OTPs during login and walk-in confirmation.",
    created: "2026-09-26",
  },
  {
    id: "TK-4020",
    subject: "GST Registration update request",
    status: "In Progress",
    priority: "Medium",
    date: "1 day ago",
    category: "GST",
    description: "Need the GSTIN on VenueOS invoices updated to the new registration.",
    created: "2026-09-25",
  },
  {
    id: "TK-4015",
    subject: "Refund for BK-24012 failed",
    status: "Resolved",
    priority: "High",
    date: "3 days ago",
    category: "Payments",
    description: "Refund attempt for booking BK-24012 did not complete. Ticket was marked resolved after a retry.",
    created: "2026-09-23",
  },
];

export const SUPPORT_ARTICLES: SupportArticle[] = [
  {
    id: "ART-01",
    title: "Set up your venue profile",
    category: "Onboarding",
    body: "Open Venue Setup to add business details, facilities, operating hours, and bank information. Complete each tab so the venue appears correctly across Calendar, Bookings, and Invoices.",
  },
  {
    id: "ART-02",
    title: "Configure GST on invoices",
    category: "GST",
    body: "Use Pricing and Invoices to include GST in published rates. GST breakdowns appear on invoice previews. Update the venue GSTIN from Venue Setup before sending invoices to customers.",
  },
  {
    id: "ART-03",
    title: "Create a walk-in booking",
    category: "Bookings",
    body: "Use + Quick booking from the sidebar or New Booking on the Bookings page. Choose a facility, date, and time, then select a customer. Conflicts are checked against the current mock schedule.",
  },
  {
    id: "ART-04",
    title: "Sell and track memberships",
    category: "Memberships",
    body: "Sell Membership adds a passbook to the local membership list. Use Manage to update status or expiry for that record. Usage shown on the row is mock data for this venue.",
  },
  {
    id: "ART-05",
    title: "Open matches overview",
    category: "Operations",
    body: "Open Matches turns unused slots into community games. Create a match, add players from the existing customer list, and update status from the match drawer. Export and share remain coming soon.",
  },
];

export function getTicketsData(): SupportTicket[] {
  return TICKET_SEED.map((t) => ({ ...t }));
}

export function getArticlesData(): SupportArticle[] {
  return SUPPORT_ARTICLES.map((a) => ({ ...a }));
}
