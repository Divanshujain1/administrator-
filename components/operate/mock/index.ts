/** Tiny static stubs for future Operate features — not wired to UI yet. */

export const MOCK_FACILITIES = [
  { id: "f1", name: "Court A", sport: "Badminton" },
  { id: "f2", name: "Turf 1", sport: "Football" },
] as const;

export const MOCK_BOOKINGS = [
  { id: "b1", facilityId: "f1", customer: "Alex K.", status: "confirmed" },
  { id: "b2", facilityId: "f2", customer: "Priya S.", status: "pending" },
] as const;
