"use client";

import { useEffect, useMemo, useState } from "react";
import OverviewHeader from "@/components/operate/overview/OverviewHeader";
import OverviewMetrics from "@/components/operate/overview/OverviewMetrics";
import TodaySchedule from "@/components/operate/overview/TodaySchedule";
import AlertsPanel from "@/components/operate/overview/AlertsPanel";
import FacilityStatusStrip from "@/components/operate/overview/FacilityStatusStrip";
import { getOverviewData } from "@/components/operate/overview/mockData";
import { useVenue } from "@/components/operate/VenueContext";

function getGreeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning, Venue Team";
  if (hour < 17) return "Good afternoon, Venue Team";
  return "Good evening, Venue Team";
}

function getDateLabel(now = new Date()) {
  return now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function OverviewDashboard() {
  const { selectedVenueId } = useVenue();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  const greeting = useMemo(() => getGreeting(), []);
  const dateLabel = useMemo(() => getDateLabel(), []);
  const overview = useMemo(() => getOverviewData(selectedVenueId), [selectedVenueId]);

  useEffect(() => {
    setDismissedIds([]);
    setSelectedBookingId(null);
  }, [selectedVenueId]);

  const alerts = overview.alerts.filter((a) => !dismissedIds.includes(a.id));

  return (
    <div className="mx-auto max-w-[1700px]">
      <OverviewHeader venue={overview.venue} dateLabel={dateLabel} greeting={greeting} />
      <OverviewMetrics metrics={overview.metrics} />

      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_1fr]">
        <TodaySchedule
          bookings={overview.liveSchedule}
          selectedId={selectedBookingId}
          onSelect={setSelectedBookingId}
        />
        <AlertsPanel
          alerts={alerts}
          onDismiss={(id) => setDismissedIds((prev) => [...prev, id])}
        />
      </div>

      <FacilityStatusStrip facilities={overview.facilities} />
    </div>
  );
}
