export type OperateNavItem = {
  label: string;
  href: string;
};

export const OPERATE_NAV: OperateNavItem[] = [
  { label: "Overview", href: "/operate" },
  { label: "Calendar", href: "/operate/calendar" },
  { label: "Bookings", href: "/operate/bookings" },
  { label: "Bulk Bookings", href: "/operate/bulk-bookings" },
  { label: "Facilities", href: "/operate/facilities" },
  { label: "Open Matches", href: "/operate/open-matches" },
];
