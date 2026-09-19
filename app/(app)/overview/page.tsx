import OverviewDashboard from "@/components/operate/overview/OverviewDashboard";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Overview — PACEE VenueOS",
  description: "Live venue operations, today schedule, metrics and alerts.",
};

export default function OverviewPage() {
  return <OverviewDashboard />;
}
