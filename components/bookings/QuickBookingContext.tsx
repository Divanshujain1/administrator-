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
  MOCK_CUSTOMERS,
  findScheduleConflict,
  getBookingsData,
  nextBookingId,
  type Booking,
  type BookingCustomer,
  type BookingFacility,
} from "./mockData";

function seedDirectory(): Customer[] {
  const fromCrm = getCustomersData();
  const extras = MOCK_CUSTOMERS.filter(
    (c) => !fromCrm.some((d) => d.name.toLowerCase() === c.name.toLowerCase()),
  ).map((c, i) => ({
    id: `CUS-BK-${String(i + 1).padStart(3, "0")}`,
    name: c.name,
    phone: c.phone,
    email: c.email,
    totalSpend: 0,
    lastVisit: new Date().toISOString().slice(0, 10),
    status: "Active" as const,
  }));
  return [...fromCrm, ...extras];
}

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
  const seed = useMemo(
    () => getBookingsData(selectedVenueId, new Date()),
    [selectedVenueId],
  );

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [newOpen, setNewOpen] = useState(false);
  const [createCustomerOpen, setCreateCustomerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setBookings(seed.bookings.map((b) => ({ ...b, customer: { ...b.customer } })));
    setCustomers(seedDirectory());
    setNewOpen(false);
    setCreateCustomerOpen(false);
    setToast(null);
  }, [seed]);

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
      findCustomer,
      newOpen,
      openQuickBooking,
      seed.facilities,
    ],
  );

  return (
    <QuickBookingContext.Provider value={value}>
      {children}
      <NewBookingDrawer
        open={newOpen}
        venueId={selectedVenueId}
        facilities={seed.facilities}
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
