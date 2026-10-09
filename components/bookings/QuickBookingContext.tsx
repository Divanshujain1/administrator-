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
import AddCustomerDrawer from "@/components/customers/AddCustomerDrawer";
import {
  getCustomersData,
  nextCustomerId,
  type Customer,
} from "@/components/customers/mockData";
import NewBookingDrawer from "./NewBookingDrawer";
import {
  findScheduleConflict,
  nextBookingId,
  type Booking,
  type BookingCustomer,
  type BookingFacility,
} from "./mockData";
import {
  fetchBookings,
  fetchFacilities,
  fetchCustomers,
  createBooking,
  registerWalkIn,
} from "@/lib/api";

export function toBookingCustomers(customers: Customer[]): BookingCustomer[] {
  return customers.map((c) => ({
    name: c.name,
    phone: c.phone,
    email: c.email,
  }));
}

type QuickBookingContextValue = {
  bookings: Booking[];
  setBookings: Dispatch<SetStateAction<Booking[]>>;
  facilities: BookingFacility[];
  customers: Customer[];
  addCustomer: (draft: Omit<Customer, "id">) => Customer;
  findCustomer: (name: string, phone?: string) => Customer | null;
  newOpen: boolean;
  openQuickBooking: () => void;
  closeQuickBooking: () => void;
};

const QuickBookingContext = createContext<QuickBookingContextValue | null>(null);

export function QuickBookingProvider({ children }: { children: ReactNode }) {
  const { selectedVenueId } = useVenue();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [facilities, setFacilities] = useState<BookingFacility[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [newOpen, setNewOpen] = useState(false);
  const [createCustomerOpen, setCreateCustomerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [bkRes, facRes, custRes] = await Promise.all([
        fetchBookings().catch(() => null),
        fetchFacilities().catch(() => null),
        fetchCustomers({ limit: 100 }).catch(() => null),
      ]);

      if (bkRes?.bookings && Array.isArray(bkRes.bookings)) {
        const live: Booking[] = bkRes.bookings.map((b: any) => ({
          id: String(b.id),
          venueId: selectedVenueId,
          customer: {
            name: b.customerName || "Customer",
            phone: b.customerPhone || "",
            email: b.customerEmail || "",
          },
          facilityId: "1",
          facilityName: b.sportName || "Court",
          sport: b.sportName || "Turf",
          date: b.bookingDate ? String(b.bookingDate).slice(0, 10) : new Date().toISOString().slice(0, 10),
          startTime: b.startTime ? String(b.startTime).slice(0, 5) : "18:00",
          endTime: b.endTime ? String(b.endTime).slice(0, 5) : "19:00",
          durationMinutes: 60,
          activityType: "Regular",
          status: b.status === "confirmed" ? "Confirmed" : b.status === "cancelled" ? "Cancelled" : "Completed",
          paymentStatus: "Paid",
          totalAmount: Number(b.price) || 0,
          paidAmount: Number(b.price) || 0,
          players: 4,
          source: "Walk-in",
          createdAt: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
          createdBy: "Desk",
        }));
        setBookings(live);
      } else {
        setBookings([]);
      }

      if (facRes?.facilities && Array.isArray(facRes.facilities)) {
        setFacilities(
          facRes.facilities.map((f: any) => ({
            id: String(f.id),
            name: f.name || "Court",
            sport: f.sportName || "Turf",
          }))
        );
      } else {
        setFacilities([]);
      }

      if (custRes?.customers && Array.isArray(custRes.customers)) {
        setCustomers(
          custRes.customers.map((c: any) => ({
            id: String(c.id),
            name: c.name || "Customer",
            phone: c.phone || "",
            email: c.email || "",
            totalSpend: Number(c.totalSpent) || 0,
            lastVisit: c.lastVisit || new Date().toISOString().slice(0, 10),
            status: "Active",
          }))
        );
      } else {
        setCustomers([]);
      }
    } catch (err) {
      console.warn("Failed to load booking context data from Neon DB:", err);
      setBookings([]);
      setFacilities([]);
      setCustomers([]);
    }
  }, [selectedVenueId]);

  useEffect(() => {
    loadData();
    setNewOpen(false);
    setCreateCustomerOpen(false);
    setToast(null);
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const openQuickBooking = useCallback(() => setNewOpen(true), []);
  const closeQuickBooking = useCallback(() => setNewOpen(false), []);

  const addCustomer = useCallback((draft: Omit<Customer, "id">): Customer => {
    const created: Customer = { ...draft, id: nextCustomerId(customers) };
    setCustomers((prev) => [created, ...prev]);
    registerWalkIn({ name: draft.name, phone: draft.phone }).catch((e) => console.warn("Walk-in save:", e));
    return created;
  }, [customers]);

  const findCustomer = useCallback(
    (name: string, phone?: string) => {
      const byName = customers.find(
        (c) => c.name.toLowerCase() === name.trim().toLowerCase(),
      );
      if (byName) return byName;
      if (phone) {
        return (
          customers.find((c) => c.phone.replace(/\s/g, "") === phone.replace(/\s/g, "")) ??
          null
        );
      }
      return null;
    },
    [customers],
  );

  async function onCreate(draft: Omit<Booking, "id" | "createdAt">) {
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

    try {
      if (draft.customer?.name) {
        await registerWalkIn({ name: draft.customer.name, phone: draft.customer.phone });
      }
      const res = await createBooking({
        bookingDate: draft.date,
        startTime: draft.startTime,
        endTime: draft.endTime,
        facilityId: draft.facilityId && !draft.facilityId.startsWith("f-") ? draft.facilityId : null,
        playerCount: draft.players || 4,
        internalNotes: `Booked via Desk for ${draft.customer?.name || "Customer"}`,
      });
      if ((res as any)?.booking?.id) {
        const realId = String((res as any).booking.id);
        setBookings((prev) =>
          prev.map((b) => (b.id === id ? { ...b, id: realId } : b))
        );
      }
    } catch (err) {
      console.warn("Failed to persist booking to Neon DB:", err);
    }
  }

  const value = useMemo<QuickBookingContextValue>(
    () => ({
      bookings,
      setBookings,
      facilities,
      customers,
      addCustomer,
      findCustomer,
      newOpen,
      openQuickBooking,
      closeQuickBooking,
    }),
    [
      addCustomer,
      bookings,
      closeQuickBooking,
      customers,
      facilities,
      findCustomer,
      newOpen,
      openQuickBooking,
    ],
  );

  return (
    <QuickBookingContext.Provider value={value}>
      {children}
      <NewBookingDrawer
        open={newOpen}
        venueId={selectedVenueId}
        facilities={facilities}
        bookings={bookings}
        customers={toBookingCustomers(customers)}
        onClose={closeQuickBooking}
        onCreate={onCreate}
        onCreateCustomer={() => setCreateCustomerOpen(true)}
      />
      <AddCustomerDrawer
        open={createCustomerOpen}
        onClose={() => setCreateCustomerOpen(false)}
        onCreate={(draft) => {
          const created = addCustomer(draft);
          setCreateCustomerOpen(false);
          setToast(`${created.name} created`);
        }}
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
