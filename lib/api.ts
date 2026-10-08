/**
 * VenueOS — Centralised API client
 * ============================================================
 * All frontend → backend calls go through this module.
 * It reads the Firebase token from AuthContext and attaches it.
 *
 * Usage:
 *   import { api } from "@/lib/api";
 *   const data = await api.get("/customers");
 *   const result = await api.post("/customers/walk-in", { name, phone });
 *
 * Base URL: NEXT_PUBLIC_API_URL  (e.g. http://localhost:5001/api/v1/venue-dashboard)
 * ============================================================
 */

import { getAuth } from "firebase/auth";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001/api/v1/venue-dashboard";

async function getToken(): Promise<string | null> {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const j = await res.json();
      errMsg = j.error ?? errMsg;
    } catch {}
    throw new Error(errMsg);
  }

  return res.json() as Promise<T>;
}

export const api = {
  get:    <T>(path: string)              => request<T>("GET",    path),
  post:   <T>(path: string, body: unknown) => request<T>("POST",   path, body),
  put:    <T>(path: string, body: unknown) => request<T>("PUT",    path, body),
  delete: <T>(path: string)              => request<T>("DELETE", path),
};

// ── Typed helpers ─────────────────────────────────────────────

/** Overview */
export const fetchOverview     = () => api.get<{ overview: Record<string, unknown> }>("/overview");
export const fetchVenueProfile = () => api.get<{ venue: Record<string, unknown> }>("/venue");
export const updateVenueProfile = (data: Record<string, unknown>) => api.put("/venue", data);

/** Bookings */
export const fetchBookings = (params?: Record<string, string | number>) => {
  const qs = params ? "?" + new URLSearchParams(params as Record<string, string>).toString() : "";
  return api.get<{ bookings: unknown[]; total: number }>(`/bookings${qs}`);
};
export const fetchBooking    = (id: string | number) => api.get(`/bookings/${id}`);
export const cancelBooking   = (id: string | number) => api.delete(`/bookings/${id}`);

/** Pricing rules */
export const fetchPricingRules  = () => api.get<{ rules: unknown[] }>("/pricing/rules");
export const createPricingRule  = (data: unknown) => api.post("/pricing/rules", data);
export const updatePricingRule  = (id: string | number, data: unknown) => api.put(`/pricing/rules/${id}`, data);
export const deletePricingRule  = (id: string | number) => api.delete(`/pricing/rules/${id}`);

/** Direct pricing slots */
export const fetchPricingSlots  = () => api.get<{ pricing: unknown[] }>("/pricing");
export const createPricingSlot  = (data: unknown) => api.post("/pricing", data);
export const updatePricingSlot  = (id: string | number, data: unknown) => api.put(`/pricing/${id}`, data);
export const deletePricingSlot  = (id: string | number) => api.delete(`/pricing/${id}`);

/** Customers */
export const fetchCustomers   = (params?: Record<string, string | number>) => {
  const qs = params ? "?" + new URLSearchParams(params as Record<string, string>).toString() : "";
  return api.get<{ customers: unknown[]; total: number }>(`/customers${qs}`);
};
export const registerWalkIn     = (data: { name: string; phone: string }) =>
  api.post<{ source: string; customer: unknown }>("/customers/walk-in", data);
export const updateGuestStatus  = (id: string, status: string) =>
  api.put(`/customers/guests/${id}`, { status });
export const fetchCustomerHistory = (id: string) =>
  api.get<{ history: unknown[] }>(`/customers/${id}/history`);

/** Facilities */
export const fetchFacilities = () => api.get<{ facilities: unknown[] }>("/facilities");
export const createFacility  = (data: unknown) => api.post("/facilities", data);
export const updateFacility  = (id: string | number, data: unknown) => api.put(`/facilities/${id}`, data);
export const fetchAllocations = (facilityId: string | number, date: string) =>
  api.get<{ allocations: unknown[] }>(`/facilities/${facilityId}/allocations?date=${date}`);
export const createAllocation = (facilityId: string | number, data: unknown) =>
  api.post(`/facilities/${facilityId}/allocations`, data);
export const cancelAllocation = (facilityId: string | number, allocId: string | number) =>
  api.delete(`/facilities/${facilityId}/allocations/${allocId}`);

/** Invoices */
export const fetchInvoices   = () => api.get<{ invoices: unknown[] }>("/invoices");
export const fetchInvoice    = (id: string | number) => api.get(`/invoices/${id}`);
export const createInvoice   = (data: unknown) => api.post("/invoices", data);

/** Payments & Refunds */
export const fetchBookingPayments = (bookingId: string | number) =>
  api.get<{ payments: unknown[] }>(`/payments/bookings/${bookingId}/payments`);
export const requestRefund        = (bookingId: string | number, amount: number, reason?: string) =>
  api.post(`/payments/bookings/${bookingId}/refund`, { amount, reason });

/** Staff */
export const fetchStaff   = () => api.get<{ staff: unknown[] }>("/staff");
export const createStaff  = (data: unknown) => api.post("/staff", data);
export const updateStaff  = (id: string | number, data: unknown) => api.put(`/staff/${id}`, data);
export const removeStaff  = (id: string | number) => api.delete(`/staff/${id}`);

/** Reviews */
export const fetchReviews    = () => api.get<{ reviews: unknown[]; total: number; averageRating: number }>("/reviews");
export const replyToReview   = (id: string | number, response: string) =>
  api.post(`/reviews/${id}/reply`, { response });

/** Calendar */
export const fetchDaySlots = (date: string) =>
  api.get<{ slots: unknown[] }>(`/calendar/slots?date=${date}`);
export const fetchMonthView = (year: number, month: number) =>
  api.get<{ occupancy: unknown[] }>(`/calendar/month?year=${year}&month=${month}`);

/** Reports */
export const fetchRevenue   = (from: string, to: string) =>
  api.get(`/reports/revenue?from=${from}&to=${to}`);
export const fetchSports    = (from: string, to: string) =>
  api.get(`/reports/sports?from=${from}&to=${to}`);
export const fetchPeakHours = (from: string, to: string) =>
  api.get(`/reports/peak-hours?from=${from}&to=${to}`);
export const fetchMonthly   = (months?: number) =>
  api.get(`/reports/monthly?months=${months ?? 6}`);
