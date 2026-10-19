import { api } from "@/lib/api";
import type { VenueBookingSelection } from "@/lib/venues";

export type VenueBooking = {
  id: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  price: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  venueName: string;
  venueAddress: string;
  sportName: string;
};

export type VenueBookingRecovery = {
  selection: VenueBookingSelection;
  phase: "creating" | "booked" | "order-uncertain" | "payment-uncertain";
  bookingId?: string;
  orderId?: string;
  order?: VenuePaymentOrder;
  paymentId?: string;
  signature?: string;
  attemptedAt: number;
};

export const VENUE_BOOKING_RECOVERY_KEY = "pacee-venue-booking-recovery";

export async function createVenueBooking(token: string, selection: VenueBookingSelection) {
  return api<unknown>("/api/v1/bookings", {
    method: "POST",
    token,
    body: {
      venueId: selection.venueId,
      sportId: selection.sportId,
      bookingDate: selection.bookingDate,
      startTime: selection.startTime,
      endTime: selection.endTime,
    },
  });
}

export async function createVenuePaymentOrder(token: string, bookingId: string) {
  return api<unknown>(`/api/v1/bookings/${encodeURIComponent(bookingId)}/create-payment-order`, {
    method: "POST",
    token,
  });
}

export async function verifyVenuePayment(
  token: string,
  bookingId: string,
  payment: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
) {
  return api<unknown>(`/api/v1/bookings/${encodeURIComponent(bookingId)}/verify-payment`, {
    method: "POST",
    token,
    body: payment,
  });
}

export async function fetchVenueBooking(token: string, bookingId: string) {
  return api<unknown>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`, { token });
}

export function isVenueBooking(value: unknown): value is VenueBooking {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" && value.id.length > 0 &&
    typeof value.bookingDate === "string" && typeof value.startTime === "string" &&
    typeof value.endTime === "string" && typeof value.price === "number" && Number.isFinite(value.price) &&
    typeof value.status === "string" && typeof value.paymentStatus === "string" &&
    typeof value.createdAt === "string" && typeof value.venueName === "string" &&
    typeof value.venueAddress === "string" && typeof value.sportName === "string"
  );
}

export function isVenueBookingRecovery(value: unknown): value is VenueBookingRecovery {
  if (!isRecord(value) || !isRecord(value.selection)) return false;
  const selection = value.selection;
  return (
    typeof selection.venueId === "string" && typeof selection.venueName === "string" &&
    typeof selection.sportId === "number" && Number.isSafeInteger(selection.sportId) &&
    typeof selection.sportName === "string" && typeof selection.bookingDate === "string" &&
    typeof selection.startTime === "string" && typeof selection.endTime === "string" &&
    (selection.price === null || (typeof selection.price === "number" && Number.isFinite(selection.price))) &&
    ["creating", "booked", "order-uncertain", "payment-uncertain"].includes(String(value.phase)) &&
    typeof value.attemptedAt === "number" && Number.isFinite(value.attemptedAt) &&
    (value.bookingId === undefined || typeof value.bookingId === "string") &&
    (value.orderId === undefined || typeof value.orderId === "string") &&
    (value.order === undefined || parsePaymentOrderResponse({ order: value.order }) !== null) &&
    (value.paymentId === undefined || typeof value.paymentId === "string") &&
    (value.signature === undefined || typeof value.signature === "string")
  );
}

export function parseBookingResponse(value: unknown): VenueBooking | null {
  if (!isRecord(value) || !isVenueBooking(value.booking)) return null;
  return value.booking;
}

export function parseBookingIdResponse(value: unknown): string | null {
  if (!isRecord(value) || !isRecord(value.booking)) return null;
  const id = value.booking.id;
  return typeof id === "string" && id.length > 0 ? id : null;
}

export type VenuePaymentOrder = { orderId: string; amount: number; currency: string; keyId: string };

export function parsePaymentOrderResponse(value: unknown): VenuePaymentOrder | null {
  if (!isRecord(value) || !isRecord(value.order)) return null;
  const order = value.order;
  if (
    typeof order.orderId !== "string" || !order.orderId ||
    typeof order.amount !== "number" || !Number.isFinite(order.amount) || order.amount <= 0 ||
    typeof order.currency !== "string" || !order.currency ||
    typeof order.keyId !== "string" || !order.keyId
  ) return null;
  return { orderId: order.orderId, amount: order.amount, currency: order.currency, keyId: order.keyId };
}

export function parseVerifiedPayment(value: unknown): boolean {
  return isRecord(value) && isRecord(value.payment) && value.payment.status === "paid";
}

export function parseSelection(value: unknown): VenueBookingSelection | null {
  if (!isRecord(value)) return null;
  const { venueId, venueName, sportId, sportName, bookingDate, startTime, endTime, price } = value;
  if (
    typeof venueId !== "string" || !/^\d+$/.test(venueId) || !Number.isSafeInteger(Number(venueId)) || Number(venueId) < 1 ||
    typeof venueName !== "string" || !venueName.trim() ||
    typeof sportId !== "number" || !Number.isSafeInteger(sportId) || sportId < 1 ||
    typeof sportName !== "string" || !sportName.trim() ||
    typeof bookingDate !== "string" || !isValidDate(bookingDate) ||
    typeof startTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
    typeof endTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
    minutes(startTime) >= minutes(endTime) ||
    !(price === null || (typeof price === "number" && Number.isFinite(price) && price >= 0))
  ) return null;
  return { venueId, venueName: venueName.trim(), sportId, sportName: sportName.trim(), bookingDate, startTime, endTime, price };
}

export function parseRecovery(value: string | null): VenueBookingRecovery | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!isVenueBookingRecovery(parsed)) return null;
    const selection = parseSelection(parsed.selection);
    if (!selection) return null;
    return { ...parsed, selection };
  } catch {
    return null;
  }
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function minutes(value: string) {
  const [hours, minute] = value.split(":").map(Number);
  return hours * 60 + minute;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
