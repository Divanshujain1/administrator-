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

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getToken(): Promise<string | null> {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) return null;
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now) {
    return cachedToken.token;
  }
  const token = await user.getIdToken(false);
  if (token) {
    cachedToken = { token, expiresAt: now + 5000 };
  }
  return token;
}

const inFlightGetRequests = new Map<string, Promise<any>>();
const getResponseCache = new Map<string, { data: any; expiresAt: number }>();
const CACHE_TTL_MS = 1500; // 1.5s cache for fast multi-component mounting

export function clearApiCache() {
  getResponseCache.clear();
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const now = Date.now();

  // For GET requests, check cache and in-flight deduplication
  if (method === "GET") {
    const cached = getResponseCache.get(path);
    if (cached && cached.expiresAt > now) {
      return cached.data as T;
    }

    const inFlight = inFlightGetRequests.get(path);
    if (inFlight) {
      return inFlight as Promise<T>;
    }
  } else {
    // On mutations, bust GET cache so queries reflect latest updates immediately
    getResponseCache.clear();
  }

  const execute = async (): Promise<T> => {
    const token = await getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("venueos_active_venue_id") || localStorage.getItem("venueos_primary_venue");
        if (stored) {
          if (stored.startsWith("{")) {
            const parsed = JSON.parse(stored);
            if (parsed?.id) headers["x-venue-id"] = String(parsed.id);
          } else {
            headers["x-venue-id"] = stored;
          }
        }
      } catch {}
    }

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

    const data = (await res.json()) as T;

    if (method === "GET") {
      getResponseCache.set(path, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    } else {
      clearApiCache();
    }

    return data;
  };

  if (method === "GET") {
    const p = execute().finally(() => {
      inFlightGetRequests.delete(path);
    });
    inFlightGetRequests.set(path, p);
    return p;
  }

  return execute();
}

export const api = {
  get:    <T>(path: string)              => request<T>("GET",    path),
  post:   <T>(path: string, body: unknown) => request<T>("POST",   path, body),
  put:    <T>(path: string, body: unknown) => request<T>("PUT",    path, body),
  patch:  <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string)              => request<T>("DELETE", path),
  clearCache: clearApiCache,
};

// ── Typed helpers ─────────────────────────────────────────────

/** Overview */
export const fetchOverview = () =>
  api.get<{ overview: {
    todayBookings: number;
    todayRevenue: number;
    weekRevenue: number;
    monthRevenue: number;
    totalCustomers: number;
    averageRating: number;
    totalReviews: number;
  } }>("/overview");
export const fetchVenueProfile = () => api.get<{ venue: Record<string, unknown> }>("/venue");
export const updateVenueProfile = (data: Record<string, unknown>) => api.put("/venue", data);

/** Bookings */
export const fetchBookings = (params?: { status?: string; date?: string; sport?: string; limit?: number; offset?: number } | Record<string, string | number>) => {
  const query = new URLSearchParams();
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v != null) query.set(k, String(v));
    }
  }
  const qs = query.toString();
  return api.get<{ bookings: unknown[]; total: number }>(`/bookings${qs ? `?${qs}` : ""}`);
};
export const fetchBooking    = (id: string | number) => api.get<{ booking: unknown }>(`/bookings/${id}`);
export const getBooking      = (id: string | number) => api.get<{ booking: unknown }>(`/bookings/${id}`);
export const createBooking   = (data: unknown) => api.post<{ booking: unknown }>("/bookings", data);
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
export const deleteFacility = (id: string | number) =>
  api.delete(`/facilities/${id}`);

/** Equipment */
export const fetchEquipment       = () => api.get<{ equipment: unknown[] }>("/equipment");
export const createEquipment      = (data: unknown) => api.post<{ equipment: unknown }>("/equipment", data);
export const updateEquipment      = (id: string | number, data: unknown) => api.patch(`/equipment/${id}`, data);
export const archiveEquipment     = (id: string | number) => api.post(`/equipment/${id}/archive`, {});
export const fetchEquipmentIssues = (id: string | number) => api.get<{ issues: unknown[] }>(`/equipment/${id}/issues`);
export const createEquipmentIssue = (id: string | number, data: unknown) => api.post(`/equipment/${id}/issues`, data);

/** Academies & Batches */
export const fetchAcademies         = () => api.get<{ academies: unknown[] }>("/academies");
export const createAcademy          = (data: unknown) => api.post<{ academy: unknown }>("/academies", data);
export const updateAcademy          = (id: string | number, data: unknown) => api.patch(`/academies/${id}`, data);
export const archiveAcademy         = (id: string | number) => api.post(`/academies/${id}/archive`, {});
export const fetchAcademyBatches    = (academyId: string | number) => api.get<{ batches: unknown[] }>(`/academies/${academyId}/batches`);
export const createAcademyBatch     = (academyId: string | number, data: unknown) => api.post(`/academies/${academyId}/batches`, data);

/** Maintenance */
export const fetchMaintenanceTasks   = () => api.get<{ tasks: unknown[] }>("/maintenance");
export const createMaintenanceTask    = (data: unknown) => api.post<{ task: unknown }>("/maintenance", data);
export const updateMaintenanceTask    = (id: string | number, data: unknown) => api.patch(`/maintenance/${id}`, data);
export const completeMaintenanceTask  = (id: string | number) => api.post(`/maintenance/${id}/complete`, {});

/** Events */
export const fetchEvents              = () => api.get<{ events: unknown[] }>("/events");
export const createEvent              = (data: unknown) => api.post<{ event: unknown }>("/events", data);
export const updateEvent              = (id: string | number, data: unknown) => api.patch(`/events/${id}`, data);
export const archiveEvent             = (id: string | number) => api.post(`/events/${id}/archive`, {});
export const fetchEventRegistrations  = (id: string | number) => api.get<{ registrations: unknown[] }>(`/events/${id}/registrations`);
export const registerForEvent         = (id: string | number, data: unknown) => api.post(`/events/${id}/registrations`, data);

/** Memberships */
export const fetchMembershipPlans    = () => api.get<{ plans: unknown[] }>("/memberships/plans");
export const createMembershipPlan     = (data: unknown) => api.post<{ plan: unknown }>("/memberships/plans", data);
export const updateMembershipPlan     = (id: string | number, data: unknown) => api.patch(`/memberships/plans/${id}`, data);
export const archiveMembershipPlan    = (id: string | number) => api.post(`/memberships/plans/${id}/archive`, {});
export const fetchMemberships         = () => api.get<{ memberships: unknown[] }>("/memberships");
export const assignMembership         = (data: unknown) => api.post<{ membership: unknown }>("/memberships", data);
export const cancelMembership         = (id: string | number) => api.post(`/memberships/${id}/cancel`, {});
export const renewMembership          = (id: string | number) => api.post(`/memberships/${id}/renew`, {});

/** Venue Hours & Policies */
export const fetchVenueHours          = () => api.get<{ hours: unknown[] }>("/venue-setup/hours");
export const updateVenueHours         = (data: unknown) => api.put<{ hours: unknown[] }>("/venue-setup/hours", data);
export const fetchVenuePolicies       = () => api.get<{ policies: unknown[] }>("/venue-setup/policies");
export const createVenuePolicy        = (data: unknown) => api.post<{ policy: unknown }>("/venue-setup/policies", data);
export const patchVenuePolicy         = (id: string | number, data: unknown) => api.patch<{ policy: unknown }>(`/venue-setup/policies/${id}`, data);

/** Invoices */
export const fetchInvoices   = () => api.get<{ invoices: unknown[] }>("/invoices");
export const fetchInvoice    = (id: string | number) => api.get(`/invoices/${id}`);
export const createInvoice   = (data: unknown) => api.post("/invoices", data);

/** Payments & Refunds */
export const fetchPayments = () => api.get<{ payments: unknown[] }>("/payments");
export const createPayment = (data: unknown) =>
  api.post<{ payment: unknown }>("/payments", data);
export const patchPaymentDetails = (paymentId: string | number, data: unknown) =>
  api.patch<{ payment: unknown }>(`/payments/${paymentId}/details`, data);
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

/** Venue Setup & Bank Accounts */
export const fetchBankAccounts = () =>
  api.get<{ bankAccounts: unknown[] }>("/venue-setup/bank-accounts");
export const createBankAccount = (data: unknown) =>
  api.post<{ bankAccount: unknown }>("/venue-setup/bank-accounts", data);
export const patchBankAccount  = (id: string | number, data: unknown) =>
  api.patch<{ bankAccount: unknown }>(`/venue-setup/bank-accounts/${id}`, data);
export const setPrimaryBankAccount = (id: string | number) =>
  api.post<{ bankAccount: unknown }>(`/venue-setup/bank-accounts/${id}/set-primary`, {});

/** Bulk Agreements */
export const fetchBulkAgreements  = () => api.get<{ agreements: unknown[] }>("/bulk-agreements");
export const createBulkAgreement = (data: unknown) => api.post<{ agreement: unknown }>("/bulk-agreements", data);
export const updateBulkAgreement = (id: string | number, data: unknown) => api.patch<{ agreement: unknown }>(`/bulk-agreements/${id}`, data);
export const deleteBulkAgreement = (id: string | number) => api.delete(`/bulk-agreements/${id}`);

/** Campaigns */
export const fetchCampaigns   = () => api.get<{ campaigns: unknown[] }>("/campaigns");
export const createCampaign    = (data: unknown) => api.post<{ campaign: unknown }>("/campaigns", data);
export const updateCampaign    = (id: string | number, data: unknown) => api.patch<{ campaign: unknown }>(`/campaigns/${id}`, data);
export const archiveCampaign   = (id: string | number) => api.post(`/campaigns/${id}/archive`, {});

/** Support Tickets */
export const fetchSupportTickets = () => api.get<{ tickets: unknown[] }>("/support/tickets");
export const createSupportTicket = (data: unknown) => api.post<{ ticket: unknown }>("/support/tickets", data);
export const updateSupportTicket = (id: string | number, data: unknown) => api.patch<{ ticket: unknown }>(`/support/tickets/${id}`, data);



