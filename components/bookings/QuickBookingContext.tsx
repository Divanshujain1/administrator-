"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { useVenue } from "@/components/operate/VenueContext";
import NewBookingDrawer from "./NewBookingDrawer";
import {
  findScheduleConflict,
  getBookingsData,
  nextBookingId,
  type Booking,
  type BookingFacility,
} from "./mockData";

type QuickBookingContextValue = {
  bookings: Booking[];
  setBookings: Dispatch<SetStateAction<Booking[]>>;
  facilities: BookingFacility[];
  newOpen: boolean;
  openQuickBooking: () => void;
  closeQuickBooking: () => void;
};

const QuickBookingContext = createContext<QuickBookingContextValue | null>(null);

export function QuickBookingProvider({ children }: { children: ReactNode }) {
  const { selectedVenueId } = useVenue();
  const seed = useMemo(
    () => getBookingsData(selectedVenueId, new Date()),
    [selectedVenueId],
  );

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [newOpen, setNewOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setBookings(seed.bookings.map((b) => ({ ...b, customer: { ...b.customer } })));
    setNewOpen(false);
    setToast(null);
  }, [seed]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const openQuickBooking = useCallback(() => setNewOpen(true), []);
  const closeQuickBooking = useCallback(() => setNewOpen(false), []);

  function onCreate(draft: Omit<Booking, "id" | "createdAt">) {
    const conflict = findScheduleConflict(
      bookings,
      draft.facilityId,
      draft.date,
      draft.startTime,
      draft.endTime,
    );
    if (!conflict.available) {
      setToast(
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
    setToast(`${id} created`);
  }

  const value = useMemo<QuickBookingContextValue>(
    () => ({
      bookings,
      setBookings,
      facilities: seed.facilities,
      newOpen,
      openQuickBooking,
      closeQuickBooking,
    }),
    [bookings, closeQuickBooking, newOpen, openQuickBooking, seed.facilities],
  );

  return (
    <QuickBookingContext.Provider value={value}>
      {children}
      <NewBookingDrawer
        open={newOpen}
        venueId={selectedVenueId}
        facilities={seed.facilities}
        bookings={bookings}
        onClose={closeQuickBooking}
        onCreate={onCreate}
        onComingSoon={(label) => setToast(`${label} — coming soon`)}
      />
      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[100] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </QuickBookingContext.Provider>
  );
}

export function useQuickBooking() {
  const ctx = useContext(QuickBookingContext);
  if (!ctx) {
    throw new Error("useQuickBooking must be used within QuickBookingProvider");
  }
  return ctx;
}
