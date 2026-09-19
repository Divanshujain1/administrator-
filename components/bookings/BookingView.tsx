"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import BookingHeader from "./BookingHeader";
import BookingMetrics from "./BookingMetrics";
import BookingFilters from "./BookingFilters";
import BookingTable from "./BookingTable";
import BookingDetailDrawer from "./BookingDetailDrawer";
import NewBookingDrawer from "./NewBookingDrawer";
import {
  EMPTY_BOOKING_FILTERS,
  computeTodayMetrics,
  filterBookings,
  findScheduleConflict,
  formatDateKey,
  getBookingsData,
  nextBookingId,
  type Booking,
  type BookingFiltersState,
} from "./mockData";

export default function BookingView() {
  const { selectedVenueId, selectedVenue } = useVenue();
  const todayKey = useMemo(() => formatDateKey(new Date()), []);

  const seed = useMemo(
    () => getBookingsData(selectedVenueId, new Date()),
    [selectedVenueId],
  );

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filters, setFilters] = useState<BookingFiltersState>(EMPTY_BOOKING_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setBookings(seed.bookings.map((b) => ({ ...b, customer: { ...b.customer } })));
    setFilters(EMPTY_BOOKING_FILTERS);
    setSelectedId(null);
    setNewOpen(false);
    setToast(null);
  }, [seed]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const facilities = seed.facilities;
  const activities = useMemo(
    () => Array.from(new Set(facilities.map((f) => f.sport))).sort(),
    [facilities],
  );

  const metrics = useMemo(
    () => computeTodayMetrics(bookings, todayKey),
    [bookings, todayKey],
  );

  const visible = useMemo(
    () => filterBookings(bookings, filters, todayKey),
    [bookings, filters, todayKey],
  );

  const selected = selectedId ? bookings.find((b) => b.id === selectedId) ?? null : null;

  function showToast(message: string) {
    setToast(message);
  }

  function comingSoon(label: string) {
    showToast(`${label} — coming soon`);
  }

  function updateBooking(id: string, patch: Partial<Booking>) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function onDetailAction(action: string) {
    if (!selected) return;
    const id = selected.id;

    switch (action) {
      case "Confirm Booking":
        updateBooking(id, { status: "Confirmed" });
        showToast(`${id} confirmed`);
        break;
      case "Check In":
        updateBooking(id, { status: "Checked In" });
        showToast(`${id} checked in`);
        break;
      case "Start Session":
        updateBooking(id, { status: "In Progress" });
        showToast(`${id} session started`);
        break;
      case "Complete Booking":
        updateBooking(id, { status: "Completed" });
        showToast(`${id} completed`);
        break;
      case "Cancel":
        updateBooking(id, { status: "Cancelled" });
        showToast(`${id} cancelled`);
        break;
      case "Record Payment": {
        const nextPaid = Math.min(
          selected.totalAmount,
          selected.paidAmount + Math.ceil(selected.totalAmount / 2),
        );
        const paymentStatus =
          nextPaid >= selected.totalAmount
            ? "Paid"
            : nextPaid > 0
              ? "Partially Paid"
              : "Pending";
        updateBooking(id, { paidAmount: nextPaid, paymentStatus });
        showToast(`Payment recorded for ${id}`);
        break;
      }
      default:
        comingSoon(action);
    }
  }

  function onCreate(draft: Omit<Booking, "id" | "createdAt">) {
    const conflict = findScheduleConflict(
      bookings,
      draft.facilityId,
      draft.date,
      draft.startTime,
      draft.endTime,
    );
    if (!conflict.available) {
      showToast(
        `Conflict — Facility already booked from ${conflict.conflictStart}–${conflict.conflictEnd}`,
      );
      return;
    }
    const id = nextBookingId(bookings);
    const created: Booking = {
      ...draft,
      id,
      createdAt: new Date().toISOString(),
    };
    setBookings((prev) => [created, ...prev]);
    setNewOpen(false);
    setSelectedId(id);
    showToast(`${id} created`);
  }

  return (
    <div>
      <BookingHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={() => comingSoon("Export")}
        onNewBooking={() => {
          setSelectedId(null);
          setNewOpen(true);
        }}
      />

      <BookingMetrics metrics={metrics} />

      <BookingFilters
        facilities={facilities}
        activities={activities}
        filters={filters}
        onChange={setFilters}
      />

      <BookingTable
        bookings={visible}
        selectedId={selectedId}
        onView={(b) => {
          setNewOpen(false);
          setSelectedId(b.id);
        }}
        onClearFilters={() => setFilters(EMPTY_BOOKING_FILTERS)}
        onComingSoon={comingSoon}
      />

      <BookingDetailDrawer
        booking={selected}
        onClose={() => setSelectedId(null)}
        onAction={onDetailAction}
        onComingSoon={comingSoon}
      />

      <NewBookingDrawer
        open={newOpen}
        venueId={selectedVenueId}
        facilities={facilities}
        bookings={bookings}
        onClose={() => setNewOpen(false)}
        onCreate={onCreate}
        onComingSoon={comingSoon}
      />

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
