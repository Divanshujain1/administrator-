"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import CustomerProfileDrawer from "@/components/customers/CustomerProfileDrawer";
import type { Customer } from "@/components/customers/mockData";
import { downloadCsv } from "@/components/shell/exportCsv";
import { useQuickBooking } from "./QuickBookingContext";
import BookingHeader from "./BookingHeader";
import BookingMetrics from "./BookingMetrics";
import BookingFilters from "./BookingFilters";
import BookingTable from "./BookingTable";
import BookingDetailDrawer from "./BookingDetailDrawer";
import BookingRescheduleDrawer from "./BookingRescheduleDrawer";
import BookingDuplicateDrawer from "./BookingDuplicateDrawer";
import BookingReceiptDrawer from "./BookingReceiptDrawer";
import { cancelBooking } from "@/lib/api";
import {
  EMPTY_BOOKING_FILTERS,
  computeTodayMetrics,
  durationMinutes,
  filterBookings,
  formatDateKey,
  nextBookingId,
  type Booking,
  type BookingFiltersState,
} from "./mockData";

type BookingPanel = "reschedule" | "duplicate" | "receipt" | "customer" | null;

function bookingToCustomer(booking: Booking, found: Customer | null): Customer {
  if (found) return found;
  return {
    id: `CUS-${booking.id}`,
    name: booking.customer.name,
    phone: booking.customer.phone,
    email: booking.customer.email,
    totalSpend: booking.totalAmount,
    lastVisit: booking.date,
    status: "Active",
    sport: booking.sport,
  };
}

export default function BookingView() {
  const { selectedVenueId, selectedVenue } = useVenue();
  const { bookings, setBookings, facilities, openQuickBooking, findCustomer } =
    useQuickBooking();
  const todayKey = useMemo(() => formatDateKey(new Date()), []);

  const [filters, setFilters] = useState<BookingFiltersState>(EMPTY_BOOKING_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<BookingPanel>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setFilters(EMPTY_BOOKING_FILTERS);
    setSelectedId(null);
    setPanel(null);
    setToast(null);
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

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
  const detailsOpen = selected != null && panel == null;

  function showToast(message: string) {
    setToast(message);
  }

  function updateBooking(id: string, patch: Partial<Booking>) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function exportVisible() {
    downloadCsv(
      "bookings.csv",
      [
        "ID",
        "Customer",
        "Phone",
        "Facility",
        "Date",
        "Start",
        "End",
        "Status",
        "Payment",
        "Total",
        "Paid",
      ],
      visible.map((b) => [
        b.id,
        b.customer.name,
        b.customer.phone,
        b.facilityName,
        b.date,
        b.startTime,
        b.endTime,
        b.status,
        b.paymentStatus,
        b.totalAmount,
        b.paidAmount,
      ]),
    );
    showToast("Bookings exported");
  }

  function duplicateBooking(
    source: Booking,
    next: { date: string; startTime: string; endTime: string },
  ) {
    const id = nextBookingId(bookings);
    const created: Booking = {
      ...source,
      customer: { ...source.customer },
      id,
      date: next.date,
      startTime: next.startTime,
      endTime: next.endTime,
      durationMinutes: durationMinutes(next.startTime, next.endTime),
      status: "Confirmed",
      createdAt: new Date().toISOString(),
      createdBy: "Front desk",
    };
    setBookings((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setPanel(null);
    showToast("Booking duplicated");
  }

  function onMenuAction(label: string, booking: Booking) {
    setSelectedId(booking.id);
    if (label === "Duplicate") setPanel("duplicate");
    if (label === "Reschedule") setPanel("reschedule");
    if (label === "Print receipt") setPanel("receipt");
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
        cancelBooking(id).catch((e) => console.warn("Could not cancel on Neon DB:", e));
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
      case "Reschedule":
      case "Restore / Reschedule":
        if (action === "Restore / Reschedule") {
          updateBooking(id, { status: "Confirmed" });
        }
        setPanel("reschedule");
        break;
      case "View customer":
      case "View Customer":
        setPanel("customer");
        break;
      case "View Payment":
      case "Print receipt":
        setPanel("receipt");
        break;
      case "View Details":
        setPanel(null);
        break;
      default:
        break;
    }
  }

  const profileCustomer = selected
    ? bookingToCustomer(
        selected,
        findCustomer(selected.customer.name, selected.customer.phone),
      )
    : null;

  return (
    <div>
      <BookingHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={exportVisible}
        onNewBooking={() => {
          setSelectedId(null);
          setPanel(null);
          openQuickBooking();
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
          setPanel(null);
          setSelectedId(b.id);
        }}
        onClearFilters={() => setFilters(EMPTY_BOOKING_FILTERS)}
        onMenuAction={onMenuAction}
      />

      <BookingDetailDrawer
        booking={detailsOpen ? selected : null}
        onClose={() => setSelectedId(null)}
        onAction={onDetailAction}
      />

      <BookingRescheduleDrawer
        booking={panel === "reschedule" ? selected : null}
        onClose={() => setPanel(null)}
        onSave={(next) => {
          if (!selected) return;
          updateBooking(selected.id, {
            ...next,
            durationMinutes: durationMinutes(next.startTime, next.endTime),
          });
          setPanel(null);
          showToast("Booking rescheduled");
        }}
      />

      <BookingDuplicateDrawer
        booking={panel === "duplicate" ? selected : null}
        onClose={() => setPanel(null)}
        onDuplicate={(next) => {
          if (selected) duplicateBooking(selected, next);
        }}
      />

      <BookingReceiptDrawer
        booking={panel === "receipt" ? selected : null}
        venueName={selectedVenue.name}
        onClose={() => setPanel(null)}
      />

      <CustomerProfileDrawer
        customer={panel === "customer" ? profileCustomer : null}
        onClose={() => setPanel(null)}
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
