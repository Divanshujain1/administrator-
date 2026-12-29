"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import {
  fetchVenueBooking,
  parseBookingResponse,
  VENUE_BOOKING_RECOVERY_KEY,
} from "@/lib/venue-bookings";
import { VENUE_BOOKING_SELECTION_KEY } from "@/lib/venues";
import styles from "../../booking-flow.module.css";

function clearConfirmedSelection() {
  try {
    window.sessionStorage.removeItem(VENUE_BOOKING_SELECTION_KEY);
    window.sessionStorage.removeItem(VENUE_BOOKING_RECOVERY_KEY);
  } catch { /* Confirmation remains visible for this page even when storage is unavailable. */ }
}

export default function VenueBookingResultClient({ bookingId, dismissed }: { bookingId: string; dismissed: boolean }) {
  const [booking, setBooking] = useState<ReturnType<typeof parseBookingResponse>>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const checkStatus = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsSignIn(false);
    try {
      if (!bookingId.trim() || bookingId.length > 100 || /[/?#]/.test(bookingId)) {
        setError("This booking reference is missing or invalid.");
        return;
      }
      const token = await getAuthToken();
      if (!token) {
        setNeedsSignIn(true);
        setError("Sign in to retrieve this booking’s current payment status.");
        return;
      }
      const response = await fetchVenueBooking(token, bookingId);
      const current = parseBookingResponse(response);
      if (!current) {
        setError("The booking status response was incomplete, so payment cannot be confirmed here.");
        return;
      }
      setBooking(current);
      if (current.paymentStatus.toLowerCase() === "paid") clearConfirmedSelection();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setNeedsSignIn(true);
        setError("Your sign-in expired. Sign in again to check this booking’s payment status.");
        return;
      }
      setError(err instanceof Error ? err.message : "Could not retrieve the booking status.");
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch the authoritative booking status on page entry.
    void checkStatus();
  }, [checkStatus]);

  const invalidId = !bookingId.trim() || bookingId.length > 100 || /[/?#]/.test(bookingId);
  const paid = booking?.paymentStatus.toLowerCase() === "paid";
  const signInHref = `/signin?next=${encodeURIComponent(`/venues/booking-result/${encodeURIComponent(bookingId)}`)}`;

  return (
    <main className={styles.page}>
      <div className={styles.eyebrow}>Venue booking · Status</div>
      <h1 className={styles.title}>{paid ? "Payment confirmed" : "Booking status"}</h1>
      <p className={styles.intro}>We check payment status from the PACEE booking record. A browser message or payment window alone is not confirmation.</p>
      <section className={styles.card} aria-label="Booking status">
        <p className={styles.note}>Booking reference</p>
        <p className={styles.reference}>{bookingId || "Not provided"}</p>
        {invalidId ? <p className={`${styles.notice} ${styles.error}`} role="alert">This booking reference is missing or invalid.</p> : null}
        {dismissed && !paid ? <p className={styles.notice}>Razorpay Checkout was closed. This does not confirm success or failure; check the current booking status below.</p> : null}
        {loading ? <p role="status" className={styles.status}>Checking the booking with PACEE…</p> : null}
        {!loading && booking ? (
          <>
            <dl className={styles.details}>
              <div><dt>Venue</dt><dd>{booking.venueName}</dd></div>
              <div><dt>Sport</dt><dd>{booking.sportName}</dd></div>
              <div><dt>Date and time</dt><dd>{booking.bookingDate} · {booking.startTime}–{booking.endTime}</dd></div>
              <div><dt>Booking status</dt><dd>{booking.status}</dd></div>
              <div><dt>Payment status</dt><dd>{booking.paymentStatus}</dd></div>
              <div><dt>Backend booking amount</dt><dd>₹{booking.price.toLocaleString("en-IN")}</dd></div>
            </dl>
            {paid
              ? <p className={`${styles.notice} ${styles.success}`} role="status">PACEE reports this booking payment as paid.</p>
              : <p className={styles.notice} role="status">Payment is not confirmed as paid. If you completed payment, check again in a moment or contact PACEE support with this booking reference.</p>}
          </>
        ) : null}
        {!loading && error ? <p className={`${styles.notice} ${styles.error}`} role="alert">{error}</p> : null}
      </section>
      <div className={styles.actions}>
        {!invalidId ? <button className={styles.button} type="button" onClick={() => void checkStatus()} disabled={loading}>{loading ? "Checking…" : "Check status again"}</button> : null}
        {needsSignIn ? <Link className={`${styles.linkButton} ${styles.secondary}`} href={signInHref}>Sign in</Link> : null}
        <Link className={`${styles.linkButton} ${styles.secondary}`} href="/venues">Browse venues</Link>
        <Link className={styles.textLink} href="/profile#bookings">Booking history</Link>
      </div>
      {booking && !paid ? <p className={styles.status}>Your booking reference is saved. Do not create another booking to resolve a payment status question.</p> : null}
    </main>
  );
}
