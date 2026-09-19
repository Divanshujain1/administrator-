import OverviewDashboard from "@/components/operate/overview/OverviewDashboard";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Overview — PACEE VenueOS",
  description: "Live venue operations, today schedule, metrics and alerts.",
};

export default function OverviewPage() {
  return (
    <div className="-mx-[26px] -my-[26px] min-h-[calc(100vh-0px)] bg-black px-8 py-8 text-[var(--cream)]">
      <OverviewDashboard />
    </div>
  );
}
