"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ApiError } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { fetchMyBookings } from "@/lib/profile";
import { openRazorpayCheckout, type RazorpayCheckoutOrder } from "@/lib/razorpay";
import {
  createVenueBooking,
  createVenuePaymentOrder,
  parseBookingIdResponse,
  parsePaymentOrderResponse,
  parseRecovery,
  parseSelection,
  parseVerifiedPayment,
  verifyVenuePayment,
  VENUE_BOOKING_RECOVERY_KEY,
  type VenueBookingRecovery,
} from "@/lib/venue-bookings";
import { VENUE_BOOKING_SELECTION_KEY, type VenueBookingSelection } from "@/lib/venues";
import styles from "../booking-flow.module.css";

function formatPrice(price: number | null) {
  if (price === null) return "Price confirmed at booking";
  return `₹${price.toLocaleString("en-IN")}`;
}

function readJson(storage: Storage, key: string) {
  try { return storage.getItem(key); } catch { return null; }
}

function readSelection() {
  const raw = readJson(window.sessionStorage, VENUE_BOOKING_SELECTION_KEY);
  if (!raw) return null;
  try { return parseSelection(JSON.parse(raw) as unknown); } catch { return null; }
}

function saveRecovery(value: VenueBookingRecovery | null) {
  try {
    if (value) window.sessionStorage.setItem(VENUE_BOOKING_RECOVERY_KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(VENUE_BOOKING_RECOVERY_KEY);
  } catch { /* The active page can still continue without browser storage. */ }
}

export default function VenueCheckoutClient() {
  const router = useRouter();
  const { ready: authReady, user: authUser, token: authToken } = useAuth();
  const authenticated = Boolean(authUser && authToken);
  const inFlight = useRef(false);
  const orderTransitionInFlight = useRef(false);
  const checkoutOpenRef = useRef(false);
  const restoredCreatingAttempt = useRef(false);
  const [selection, setSelection] = useState<VenueBookingSelection | null>(null);
  const [recovery, setRecovery] = useState<VenueBookingRecovery | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState<"error" | "notice" | "success">("notice");
  const [locked, setLocked] = useState(false);

  const updateRecovery = useCallback((next: VenueBookingRecovery | null) => {
    setRecovery(next);
    saveRecovery(next);
  }, []);

  const showMessage = useCallback((text: string, kind: "error" | "notice" | "success" = "notice") => {
    setMessage(text);
    setMessageKind(kind);
  }, []);

  useEffect(() => {
    const selected = readSelection();
    const saved = parseRecovery(readJson(window.sessionStorage, VENUE_BOOKING_RECOVERY_KEY));
    restoredCreatingAttempt.current = Boolean(
      saved?.phase === "creating" && !saved.bookingId && selected &&
      JSON.stringify(saved.selection) === JSON.stringify(selected),
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore browser-only booking selection after hydration.
    setSelection(selected);
    if (saved && selected && JSON.stringify(saved.selection) === JSON.stringify(selected)) {
      setRecovery(saved);
      if (saved.phase === "creating" && !saved.bookingId) setLocked(true);
      if (saved.phase === "order-uncertain" || saved.phase === "payment-uncertain") setLocked(true);
    } else if (saved) {
      updateRecovery(null);
    }
    setLoading(false);
  }, [updateRecovery]);

  const reconcileAttempt = useCallback(async (pending: VenueBookingRecovery) => {
    const token = await getAuthToken();
    if (!token) {
      setLocked(true);
      showMessage("Sign in to check whether your booking was created. Do not submit this booking again until you have checked your bookings.", "error");
      return;
    }
    try {
      const result = await fetchMyBookings(token);
      if (!Array.isArray(result.bookings)) throw new Error("Booking history returned an unexpected response.");
      const matches = result.bookings.filter((booking) =>
        booking.venueName === pending.selection.venueName &&
        booking.sportName === pending.selection.sportName &&
        booking.bookingDate === pending.selection.bookingDate &&
        booking.startTime === pending.selection.startTime &&
        booking.endTime === pending.selection.endTime &&
        booking.status.toLowerCase() !== "cancelled",
      );
      if (matches.length === 1 && typeof matches[0].id === "string") {
        const recovered: VenueBookingRecovery = { ...pending, phase: "booked", bookingId: matches[0].id };
        updateRecovery(recovered);
        setLocked(false);
        showMessage("We found the booking created by the interrupted request. Continue from this booking; a new booking will not be created.");
      } else {
        setLocked(true);
        showMessage(matches.length > 1
          ? "More than one matching booking was found. Check your booking history and contact PACEE support before continuing. No new booking will be submitted."
          : "We could not confirm whether the booking request completed. Check your booking history or contact PACEE support before trying again. No duplicate booking will be submitted from this page.", "error");
      }
    } catch {
      setLocked(true);
      showMessage("Booking status could not be reconciled. Check your booking history or contact PACEE support before trying again.", "error");
    }
  }, [showMessage, updateRecovery]);

  useEffect(() => {
    if (!loading && restoredCreatingAttempt.current && recovery?.phase === "creating" && !recovery.bookingId) {
      restoredCreatingAttempt.current = false;
      void reconcileAttempt(recovery);
    }
  }, [loading, recovery, reconcileAttempt]);

  const goToResult = useCallback((bookingId: string, query = "") => {
    router.push(`/venues/booking-result/${encodeURIComponent(bookingId)}${query}`);
  }, [router]);

  const openOrder = useCallback(async (token: string, bookingId: string, order: RazorpayCheckoutOrder) => {
    if (checkoutOpenRef.current) return;
    checkoutOpenRef.current = true;
    setBusy(true);
    setCheckoutOpen(true);
    setMessage("");
    try {
      await openRazorpayCheckout({
        order,
        name: "PACEE",
        description: selection ? `${selection.venueName} · ${selection.sportName}` : "Venue booking",
        onDismiss: () => {
          checkoutOpenRef.current = false;
          setCheckoutOpen(false);
          setBusy(false);
          goToResult(bookingId, "?checkout=dismissed");
        },
        onSuccess: async (response) => {
          const pending = recovery ?? {
            selection: selection!, phase: "booked" as const, bookingId, attemptedAt: Date.now(),
          };
          updateRecovery({
            ...pending,
            phase: "payment-uncertain",
            bookingId,
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          });
          try {
            const verified = await verifyVenuePayment(token, bookingId, response);
            if (parseVerifiedPayment(verified)) {
              showMessage("Payment verification succeeded. Checking the saved booking status…", "success");
            } else {
              showMessage("The payment response was received, but the server did not confirm it. Checking booking status…", "notice");
            }
          } catch {
            showMessage("Payment status could not be confirmed yet. Checking the booking record…", "notice");
          } finally {
            checkoutOpenRef.current = false;
            setCheckoutOpen(false);
            setBusy(false);
            goToResult(bookingId);
          }
        },
      });
    } catch (err) {
      checkoutOpenRef.current = false;
      setCheckoutOpen(false);
      setBusy(false);
      showMessage(err instanceof Error ? err.message : "Could not open Razorpay Checkout.", "error");
    }
  }, [goToResult, recovery, selection, showMessage, updateRecovery]);

  const createOrder = useCallback(async (token: string, bookingId: string, current: VenueBookingRecovery) => {
    if (orderTransitionInFlight.current || checkoutOpenRef.current) return;
    orderTransitionInFlight.current = true;
    setBusy(true);
    try {
      if (current.order) {
        await openOrder(token, bookingId, current.order);
        return;
      }
      if (current.phase === "order-uncertain" || current.phase === "payment-uncertain") {
        setLocked(true);
        showMessage("An earlier payment request may still be active. Check the booking status before taking further action; this page will not create another order automatically.", "error");
        return;
      }
      const orderAttempt: VenueBookingRecovery = { ...current, phase: "order-uncertain", bookingId };
      updateRecovery(orderAttempt);
      setLocked(true);
      const result = await createVenuePaymentOrder(token, bookingId);
      const order = parsePaymentOrderResponse(result);
      if (!order) {
        showMessage("The order response was incomplete, so payment was not opened. Your booking reference is saved. Check its status before contacting PACEE support; another order will not be created automatically.", "error");
        return;
      }
      const ready = { ...current, phase: "booked" as const, bookingId, orderId: order.orderId, order };
      updateRecovery(ready);
      setLocked(false);
      await openOrder(token, bookingId, order);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        updateRecovery({ ...current, phase: "booked", bookingId });
        setLocked(false);
        showMessage("Your sign-in expired before the payment order was created. Sign in again, then resume this saved booking.", "error");
      } else {
        updateRecovery({ ...current, phase: "order-uncertain", bookingId });
        setLocked(true);
        showMessage("We could not confirm whether the payment order was created. Your booking is saved. Check its status and contact PACEE support before retrying; the server does not provide an order lookup for safe automatic retries.", "error");
      }
    } finally {
      orderTransitionInFlight.current = false;
      setBusy(false);
    }
  }, [openOrder, showMessage, updateRecovery]);

  const submit = useCallback(async () => {
    if (!selection || inFlight.current || orderTransitionInFlight.current || checkoutOpenRef.current || busy || locked) return;
    if (!authReady) {
      showMessage("Checking your PACEE sign-in status. Please wait before continuing.");
      return;
    }
    if (!authUser || !authToken) {
      showMessage("Sign in to continue. Your selected slot will remain saved.", "error");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    try {
      const token = await getAuthToken();
      if (!token) {
        showMessage("Sign in to continue. Your selected slot will remain saved.", "error");
        return;
      }
      if (recovery?.bookingId) {
        inFlight.current = false;
        await createOrder(token, recovery.bookingId, recovery);
        return;
      }
      const attempt: VenueBookingRecovery = { selection, phase: "creating", attemptedAt: Date.now() };
      updateRecovery(attempt);
      try {
        const created = await createVenueBooking(token, selection);
        const bookingId = parseBookingIdResponse(created);
        if (!bookingId) {
          setLocked(true);
          showMessage("The booking response did not include a valid reference. We are checking your booking history; do not submit again.", "error");
          await reconcileAttempt(attempt);
          return;
        }
        const saved: VenueBookingRecovery = { ...attempt, phase: "booked", bookingId };
        updateRecovery(saved);
        inFlight.current = false;
        await createOrder(token, bookingId, saved);
      } catch (err) {
        if (err instanceof ApiError && [400, 401, 409].includes(err.status)) {
          updateRecovery(null);
          if (err.status === 400) showMessage("The venue rejected this selection. Return to the venue page, choose a current open slot, and try again.", "error");
          else if (err.status === 401) showMessage("Your sign-in expired. Sign in again to continue; no booking was created.", "error");
          else showMessage("That slot is no longer available. Return to the venue page and choose another open slot.", "error");
        } else {
          setLocked(true);
          showMessage("The booking request may have reached the server, but its response was lost. Checking your booking history; do not submit again.", "error");
          await reconcileAttempt(attempt);
        }
      }
    } catch (err) {
      showMessage(err instanceof Error ? err.message : "Could not start the booking.", "error");
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }, [authReady, authToken, authUser, busy, createOrder, locked, recovery, reconcileAttempt, selection, showMessage, updateRecovery]);

  if (loading) return <main className={styles.page}><p role="status">Loading your selected slot…</p></main>;
  if (!selection) return (
    <main className={styles.page}>
      <div className={styles.eyebrow}>Venue booking</div>
      <h1 className={styles.title}>Choose a slot first</h1>
      <p className={styles.intro}>Your saved slot is missing or incomplete. Select a current open slot from a venue page to continue.</p>
      <Link className={styles.button} href="/venues">Browse venues</Link>
    </main>
  );

  return (
    <main className={styles.page}>
      <div className={styles.eyebrow}>Venue booking · Checkout</div>
      <h1 className={styles.title}>Review your booking</h1>
      <p className={styles.intro}>Availability and the final price are confirmed by the venue server when you create the booking.</p>
      <section className={styles.card} aria-label="Booking summary">
        <dl className={styles.details}>
          <div><dt>Venue</dt><dd>{selection.venueName}</dd></div>
          <div><dt>Sport</dt><dd>{selection.sportName}</dd></div>
          <div><dt>Date</dt><dd>{selection.bookingDate}</dd></div>
          <div><dt>Time</dt><dd>{selection.startTime}–{selection.endTime}</dd></div>
        </dl>
        <div className={styles.price}><strong>{formatPrice(selection.price)}</strong><span>Estimated slot price. The backend calculates the booking amount; this displayed amount is not sent as authoritative pricing.</span></div>
        {recovery?.bookingId ? <p className={styles.status}>Saved booking reference: <span className={styles.reference}>{recovery.bookingId}</span></p> : null}
      </section>
      {message ? <p className={`${styles.notice} ${messageKind === "error" ? styles.error : messageKind === "success" ? styles.success : ""}`} role={messageKind === "error" ? "alert" : "status"}>{message}</p> : null}
      {locked ? <p className={styles.notice}>{recovery?.bookingId ? <>Check the saved booking status on the <Link className={styles.textLink} href={`/venues/booking-result/${encodeURIComponent(recovery.bookingId)}`}>booking result page</Link>. </> : null}Review <Link className={styles.textLink} href="/profile#bookings">your booking history</Link> before taking further action.</p> : null}
      <div className={styles.actions}>
        {!authReady ? <p className={styles.status} role="status">Checking your PACEE sign-in…</p> : null}
        {authReady && authenticated && !recovery?.bookingId && !locked ? <button className={styles.button} type="button" onClick={() => void submit()} disabled={busy}>{busy ? "Creating booking…" : "Create booking and continue"}</button> : null}
        {authReady && authenticated && recovery?.bookingId && !locked ? <button className={styles.button} type="button" onClick={() => void submit()} disabled={busy || checkoutOpen}>{busy ? "Preparing payment…" : recovery.order ? "Continue to payment" : "Create payment order"}</button> : null}
        {!recovery?.bookingId && locked ? <button className={styles.button} type="button" onClick={() => void reconcileAttempt(recovery ?? { selection, phase: "creating", attemptedAt: Date.now() })} disabled={busy}>Check booking history</button> : null}
        <Link className={styles.textLink} href={`/venues/${encodeURIComponent(selection.venueId)}`}>Back to venue</Link>
      </div>
      {checkoutOpen ? <p className={styles.status} role="status">Razorpay Checkout is open. Closing it does not confirm whether a payment was captured.</p> : null}
    </main>
  );
}
