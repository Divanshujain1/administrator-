/** @deprecated Homepage pulse loads live data in ActivityTabs — kept for type-only imports if any remain. */
export type ActivityItem = {
  demo?: boolean;
  tone: "" | "orange" | "green" | "light";
  tag: string;
  title: string;
  meta: string;
  foot: string;
  action: string;
  href?: string;
};
