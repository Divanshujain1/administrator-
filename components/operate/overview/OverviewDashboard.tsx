"use client";

import { useEffect, useMemo, useState } from "react";
import OverviewHeader from "@/components/operate/overview/OverviewHeader";
import OverviewMetrics from "@/components/operate/overview/OverviewMetrics";
import TodaySchedule from "@/components/operate/overview/TodaySchedule";
import AlertsPanel from "@/components/operate/overview/AlertsPanel";
import FacilityStatusStrip from "@/components/operate/overview/FacilityStatusStrip";
import { getOverviewData } from "@/components/operate/overview/mockData";
import { useVenue } from "@/components/operate/VenueContext";

import { fetchOverview, fetchFacilities, fetchBookings } from "@/lib/api";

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
  const [liveMetrics, setLiveMetrics] = useState<{
    todayBookings: number;
    todayRevenue: number;
    totalCustomers: number;
    averageRating: number;
  } | null>(null);
  const [liveFacilities, setLiveFacilities] = useState<any[]>([]);
  const [liveBookings, setLiveBookings] = useState<any[]>([]);

  const greeting = useMemo(() => getGreeting(), []);
  const dateLabel = useMemo(() => getDateLabel(), []);
  const baseOverview = useMemo(() => getOverviewData(selectedVenueId), [selectedVenueId]);

  useEffect(() => {
    setDismissedIds([]);
    setSelectedBookingId(null);

    let cancelled = false;
    async function loadStats() {
      try {
        const [res, facRes, bkRes] = await Promise.all([
          fetchOverview().catch(() => null),
          fetchFacilities().catch(() => null),
          fetchBookings().catch(() => null),
        ]);
        if (!cancelled && res?.overview) {
          setLiveMetrics({
            todayBookings: res.overview.todayBookings,
            todayRevenue: res.overview.todayRevenue,
            totalCustomers: res.overview.totalCustomers,
            averageRating: res.overview.averageRating,
          });
        }
        if (!cancelled && facRes?.facilities && Array.isArray(facRes.facilities)) {
          setLiveFacilities(
            facRes.facilities.map((f: any) => ({
              id: String(f.id),
              name: f.name || "Court",
              sport: f.sportName || "Turf",
              status: f.status === "active" ? "Open" : f.status === "inactive" ? "Closed" : "Maintenance",
              currentBooking: null,
              nextBooking: null,
            }))
          );
        }
        if (!cancelled && bkRes?.bookings && Array.isArray(bkRes.bookings)) {
          const live = bkRes.bookings.map((b: any) => ({
            id: String(b.id),
            startTime: b.startTime ? String(b.startTime).slice(0, 5) : "18:00",
            endTime: b.endTime ? String(b.endTime).slice(0, 5) : "19:00",
            facilityName: b.sportName || "Court",
            customer: b.customerName || "Customer",
            players: 4,
            source: "App",
            status: b.status === "confirmed" ? "Confirmed" : b.status === "cancelled" ? "Cancelled" : "Completed",
            payment: "Paid",
          }));
          setLiveBookings(live);
        }
      } catch {
        // keep fallback
      }
    }
    loadStats();
    return () => {
      cancelled = true;
    };
  }, [selectedVenueId]);

  const overview = useMemo(() => {
    if (!liveMetrics) return baseOverview;
    const updatedMetrics = baseOverview.metrics.map((m) => {
      if (m.id === "today-revenue" || m.label.toLowerCase().includes("revenue")) {
        return {
          ...m,
          value: `₹${liveMetrics.todayRevenue.toLocaleString("en-IN")}`,
        };
      }
      if (m.id === "bookings" || m.label.toLowerCase().includes("booking")) {
        return {
          ...m,
          value: String(liveMetrics.todayBookings),
        };
      }
      if (m.id === "customers" || m.label.toLowerCase().includes("customer")) {
        return {
          ...m,
          value: String(liveMetrics.totalCustomers),
        };
      }
      return m;
    });
    return {
      ...baseOverview,
      metrics: updatedMetrics,
    };
  }, [baseOverview, liveMetrics]);

  const alerts = overview.alerts.filter((a) => !dismissedIds.includes(a.id));

  return (
    <div className="mx-auto max-w-[1700px]">
      <OverviewHeader venue={overview.venue} dateLabel={dateLabel} greeting={greeting} />
      <OverviewMetrics metrics={overview.metrics} />

      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_1fr]">
        <TodaySchedule
          bookings={liveBookings}
          selectedId={selectedBookingId}
          onSelect={setSelectedBookingId}
        />
        <AlertsPanel
          alerts={alerts}
          onDismiss={(id) => setDismissedIds((prev) => [...prev, id])}
        />
      </div>

      <FacilityStatusStrip facilities={liveFacilities.length > 0 ? liveFacilities : overview.facilities} />
    </div>
  );
}
