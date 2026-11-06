"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import Loader from "@/components/ui/Loader";
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  eventTypeLabel,
  formatEventDate,
  formatEventTime,
  formatFee,
  formatStatus,
  spotsLeft,
  type EventStatus,
  type PaceeEvent,
} from "@/lib/events";
import { checkoutEventRegistration } from "@/lib/eventPayments";
import { formatDistanceKm, requestBrowserCoords } from "@/lib/location";

type RegisterRole = "player" | "viewer";

type RegistrationFormState = {
  fullName: string;
  phone: string;
  email: string;
  emergencyContact: string;
  notes: string;
  consentAccepted: boolean;
};

type ApiEvent = PaceeEvent & {
  distanceKm?: number | null;
  status: EventStatus;
  myRole?: "player" | "viewer" | null;
  isOrganizer?: boolean;
};

type OrganizerRegistration = {
  id: string;
  fullName: string | null;
  role: RegisterRole;
  email: string | null;
  phone: string | null;
  paymentStatus: string;
};

function IconClock() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 8.2v4.1l2.8 1.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPin() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 21s6.2-5.2 6.2-10.1A6.2 6.2 0 0 0 12 4.7a6.2 6.2 0 0 0-6.2 6.2C5.8 15.8 12 21 12 21Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.9" r="2.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function IconShare() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="18" cy="5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="6" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="18" cy="19" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M8.2 13.1 15.7 17.1M15.8 6.9 8.3 10.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconLink() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9.4 14.6a4.2 4.2 0 0 1 0-5.9l2.1-2.1a4.2 4.2 0 0 1 5.9 5.9l-1 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M14.6 9.4a4.2 4.2 0 0 1 0 5.9l-2.1 2.1a4.2 4.2 0 1 1-5.9-5.9l1-1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconDownload() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 4v10.5M8.2 11.2 12 15l3.8-3.8M5 19h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconGoogleCal() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="3.5"
        y="5"
        width="17"
        height="15"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M8 3.5V7M16 3.5V7M3.5 10h17"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M9.2 14.2h2.3l1.1 2.2 1.2-3.4H16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconEye() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M2.8 12s3.4-6.2 9.2-6.2S21.2 12 21.2 12s-3.4 6.2-9.2 6.2S2.8 12 2.8 12Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function IconUpgrade() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 19V7.5M7.8 11.2 12 7l4.2 4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="5.2" r="1.3" fill="currentColor" />
    </svg>
  );
}

function IconInfo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 10.4V16M12 7.6h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconBackArrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M15 5.5 8.5 12 15 18.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function eventDateParts(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { month: "—", day: "—", weekday: "" };
  }
  return {
    month: parsed.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    day: parsed.toLocaleDateString("en-IN", { day: "numeric" }),
    weekday: parsed.toLocaleDateString("en-IN", { weekday: "short" }),
  };
}

function SaveDateBlock({
  date,
  startTime,
  endTime,
  onDownloadIcs,
  googleCalUrl,
}: {
  date: string;
  startTime: string;
  endTime: string;
  onDownloadIcs: () => void;
  googleCalUrl: string;
}) {
  const parts = eventDateParts(date);

  return (
    <div className="events-save">
      <div className="events-save-head">
        <div className="events-save-date" aria-hidden="true">
          <span>{parts.month}</span>
          <strong>{parts.day}</strong>
        </div>
        <div className="events-save-head-copy">
          <h2>Save the date</h2>
          <p>
            {parts.weekday ? `${parts.weekday} · ` : ""}
            {formatEventTime(startTime)} – {formatEventTime(endTime)}
          </p>
        </div>
      </div>

      <div className="events-save-actions">
        <button type="button" className="events-save-tile" onClick={onDownloadIcs}>
          <span className="events-save-tile-icon light" aria-hidden="true">
            <IconDownload />
          </span>
          <span className="events-save-tile-copy">
            <strong>Download .ics</strong>
            <small>Google Calendar, Apple, Outlook &amp; others</small>
          </span>
        </button>
        {/* <a
          className="events-save-tile"
          href={googleCalUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="events-save-tile-icon light" aria-hidden="true">
            <IconGoogleCal />
          </span>
          <span className="events-save-tile-copy">
            <strong>Google Calendar</strong>
            <small>Add with one tap</small>
          </span>
        </a> */}
      </div>

      <p className="events-save-note">
        <IconInfo />
        <span>Times use Asia/Kolkata. Paid player spots use Razorpay checkout.</span>
      </p>
    </div>
  );
}

function emptyRegistrationForm(): RegistrationFormState {
  return {
    fullName: "",
    phone: "",
    email: "",
    emergencyContact: "",
    notes: "",
    consentAccepted: false,
  };
}

export default function EventDetailClient({
  eventId,
}: {
  eventId: string;
}) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [event, setEvent] = useState<ApiEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [registerRole, setRegisterRole] = useState<RegisterRole | null>(null);
  const [registerStep, setRegisterStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<RegistrationFormState>(emptyRegistrationForm);
  const [formError, setFormError] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelAgreeNoRefund, setCancelAgreeNoRefund] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [organizerRegistrations, setOrganizerRegistrations] = useState<OrganizerRegistration[]>([]);
  const [organizerRegistrationsLoading, setOrganizerRegistrationsLoading] = useState(false);
  const [organizerRegistrationsError, setOrganizerRegistrationsError] = useState("");
  const [organizerActionError, setOrganizerActionError] = useState("");
  const sheetOpen = cancelOpen || registerRole != null;

  useEffect(() => {
    if (!sheetOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (cancelOpen) {
        if (!busy) {
          setCancelOpen(false);
          setCancelAgreeNoRefund(false);
          setCancelError("");
        }
        return;
      }
      if (registerRole && !busy) {
        setRegisterRole(null);
        setRegisterStep(1);
        setFormError("");
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen, cancelOpen, registerRole, busy]);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);

    try {
      const token = await getAuthToken();
      const params = new URLSearchParams();
      const geo = await requestBrowserCoords();
      if (geo.status === "granted" && geo.coords) {
        params.set("lat", String(geo.coords.lat));
        params.set("lng", String(geo.coords.lng));
      }

      const qs = params.toString();
      const data = await api<{ event: ApiEvent }>(
        `/api/v1/events/${encodeURIComponent(eventId)}${qs ? `?${qs}` : ""}`,
        token ? { token } : {},
      );
      setEvent(data.event);
      if (data.event.isOrganizer) {
        setOrganizerRegistrationsLoading(true);
        setOrganizerRegistrationsError("");
        void api<{ registrations: OrganizerRegistration[] }>(
            `/api/v1/events/${encodeURIComponent(eventId)}/registrations`,
            token ? { token } : {},
          )
          .then((registrations) => setOrganizerRegistrations(registrations.registrations))
          .catch((registrationsError) => {
            setOrganizerRegistrationsError(
              registrationsError instanceof Error
                ? registrationsError.message
                : "Could not load registrations.",
            );
          })
          .finally(() => setOrganizerRegistrationsLoading(false));
      } else {
        setOrganizerRegistrations([]);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
        setEvent(null);
        return;
      }
      setError(
        err instanceof Error ? err.message : "Failed to load this event.",
      );
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadEvent();
    });
    return () => {
      active = false;
    };
  }, [loadEvent]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  async function copyLink(): Promise<boolean> {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast("Link copied.");
        return true;
      }
    } catch {
      // fall through
    }
    const ok = window.prompt("Copy this event link:", url);
    if (ok !== null) {
      showToast("Link ready to copy.");
      return true;
    }
    showToast("Couldn’t copy the link. Please copy it from the address bar.");
    return false;
  }

  async function handleShare() {
    if (!event) return;
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: event.title,
          text: event.description,
          url,
        });
        return;
      } catch (err) {
        const name =
          typeof err === "object" && err && "name" in err
            ? String((err as { name: string }).name)
            : "";
        if (name === "AbortError") return;
      }
    }
    await copyLink();
  }

  function handleDownloadIcs() {
    if (!event) return;
    const content = buildIcsContent(event);
    const blob = new Blob([content], {
      type: "text/calendar;charset=utf-8",
    });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${event.id}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    showToast("Calendar file downloaded.");
  }

  function openRegisterForm(role: RegisterRole) {
    if (!event || busy) return;
    void (async () => {
      const token = await getAuthToken();
      if (!token) {
        router.push("/signin");
        return;
      }
      const fromProfileName =
        [profile?.firstName, profile?.lastName].filter(Boolean).join(" ").trim() ||
        profile?.displayName ||
        user?.displayName ||
        "";
      setForm({
        fullName: fromProfileName,
        phone: profile?.phone || user?.phoneNumber || "",
        email: profile?.email || user?.email || "",
        emergencyContact: "",
        notes: "",
        consentAccepted: false,
      });
      setFormError("");
      setRegisterStep(1);
      setRegisterRole(role);
    })();
  }

  function closeRegisterForm() {
    if (busy) return;
    setRegisterRole(null);
    setRegisterStep(1);
    setFormError("");
  }

  function validatePersonalStep(): boolean {
    if (form.fullName.trim().length < 2) {
      setFormError("Please enter your full name.");
      return false;
    }
    if (form.phone.trim().length < 8) {
      setFormError("Please enter a valid phone number.");
      return false;
    }
    setFormError("");
    return true;
  }

  function validatePlanStep(): boolean {
    if (!registerRole) {
      setFormError("Please select how you want to join.");
      return false;
    }
    if (!form.consentAccepted) {
      setFormError("Please accept the event terms to continue.");
      return false;
    }
    setFormError("");
    return true;
  }

  function goToStep(next: 1 | 2 | 3) {
    if (next > registerStep) {
      if (registerStep === 1 && !validatePersonalStep()) return;
      if (registerStep === 2 && !validatePlanStep()) return;
    }
    setFormError("");
    setRegisterStep(next);
  }

  function registrationNeedsPayment() {
    return registerRole === "player" && Number(event?.fee ?? 0) > 0;
  }

  async function ensureRegistered(token: string) {
    if (!event || !registerRole) throw new Error("Registration is incomplete.");
    try {
      const data = await api<{ event: ApiEvent; role: string; upgraded?: boolean }>(
        `/api/v1/events/${encodeURIComponent(eventId)}/register`,
        {
          method: "POST",
          token,
          body: {
            role: registerRole,
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            email: form.email.trim() || undefined,
            emergencyContact: form.emergencyContact.trim() || undefined,
            notes: form.notes.trim() || undefined,
            consentAccepted: true,
          },
        },
      );
      setEvent(data.event);
      return data;
    } catch (err) {
      // Backend requires a registration row before create-payment-order; retrying pay is OK.
      const message = err instanceof Error ? err.message : "";
      if (/already registered/i.test(message)) {
        return null;
      }
      throw err;
    }
  }

  async function finishPaidRegistration() {
    setRegisterRole(null);
    setRegisterStep(1);
    setBusy(false);
    try {
      const token = await getAuthToken();
      if (token) {
        const data = await api<{ event: ApiEvent }>(
          `/api/v1/events/${encodeURIComponent(eventId)}`,
          { token },
        );
        setEvent(data.event);
      }
    } catch {
      // registration already succeeded; refresh is best-effort
    }
    showToast("Payment successful — you’re registered as a player.");
  }

  /** Free / viewer: register only. Paid player: register then Razorpay checkout + verify. */
  async function submitRegistration(e?: FormEvent) {
    e?.preventDefault();
    if (!event || !registerRole || busy) return;
    if (!validatePersonalStep() || !validatePlanStep()) {
      if (!validatePersonalStep()) setRegisterStep(1);
      else setRegisterStep(2);
      return;
    }

    const needsPayment = registrationNeedsPayment();
    setBusy(true);
    setFormError("");
    try {
      const token = await getAuthToken();
      if (!token) {
        router.push("/signin");
        return;
      }

      const data = await ensureRegistered(token);

      if (!needsPayment) {
        setRegisterRole(null);
        setRegisterStep(1);
        showToast(
          data?.upgraded
            ? "Upgraded to player."
            : !data
              ? "You’re already registered for this event."
              : registerRole === "viewer"
                ? "You’re watching this event."
                : "You’re registered as a player.",
        );
        return;
      }

      await checkoutEventRegistration({
        token,
        eventId,
        description: event.title,
        prefill: {
          name: form.fullName.trim(),
          email: form.email.trim() || undefined,
          contact: form.phone.trim() || undefined,
        },
        onPaid: () => finishPaidRegistration(),
        onDismiss: () => {
          setBusy(false);
          setFormError(
            "Registration is saved. Complete payment with Razorpay to confirm your spot.",
          );
          showToast("Payment cancelled — tap Pay with Razorpay to finish.");
        },
      });
    } catch (err) {
      setBusy(false);
      setFormError(
        err instanceof Error ? err.message : "Could not register for this event.",
      );
    } finally {
      if (!needsPayment) setBusy(false);
    }
  }

  function registrationIsPaid() {
    return (event?.myPaymentStatus ?? null) === "paid";
  }

  function openCancelPanel() {
    if (!event?.myRole || busy) return;
    setCancelAgreeNoRefund(false);
    setCancelError("");
    setCancelOpen(true);
  }

  function closeCancelPanel() {
    if (busy) return;
    setCancelOpen(false);
    setCancelAgreeNoRefund(false);
    setCancelError("");
  }

  async function handleCancelRegistration() {
    if (!event || busy) return;
    if (registrationIsPaid() && !cancelAgreeNoRefund) {
      setCancelError("Please confirm you understand the refund terms to cancel.");
      return;
    }

    setBusy(true);
    setCancelError("");
    try {
      const token = await getAuthToken();
      if (!token) {
        router.push("/signin");
        return;
      }
      const data = await api<{ event: ApiEvent }>(
        `/api/v1/events/${encodeURIComponent(eventId)}/register`,
        { method: "DELETE", token },
      );
      setEvent(data.event);
      setCancelOpen(false);
      setCancelAgreeNoRefund(false);
      showToast("Registration cancelled.");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not cancel your registration.";
      setCancelError(message);
      showToast(message);
    } finally {
      setBusy(false);
    }
  }

  async function handleOrganizerCancelEvent() {
    if (!event?.isOrganizer || busy || event.status === "cancelled") return;
    if (!window.confirm("Cancel this event? Registered players and viewers will be notified.")) return;
    setBusy(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        router.push("/signin");
        return;
      }
      const result = await api<{ event: ApiEvent }>(
        `/api/v1/events/${encodeURIComponent(eventId)}/cancel`,
        { method: "POST", token },
      );
      setEvent(result.event);
      showToast("Event cancelled.");
    } catch (cancelError) {
      setOrganizerActionError(cancelError instanceof Error ? cancelError.message : "Could not cancel the event.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
  return (
    <main className="events-detail-page">
      <section className="events-detail-hero">
        <div className="container">
          <Link href="/events" className="page-back-link events-back-link">
            ← Back to Events
          </Link>
          <Loader variant="section" label="Loading event details..." />
        </div>
      </section>
    </main>
  );
}

  if (notFound) {
    return (
      <main className="events-detail-page">
        <section className="events-detail-hero">
          <div className="container">
            <Link href="/events" className="page-back-link events-back-link">
              ← Back to Events
            </Link>
            <h1>Event not found</h1>
            <p className="events-detail-lead">
              This event may be private, company-only, or no longer available.
            </p>
          </div>
        </section>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="events-detail-page">
        <section className="events-detail-hero">
          <div className="container">
            <Link href="/events" className="page-back-link events-back-link">
              ← Back to Events
            </Link>
            <h1>Unable to load event</h1>
            <p className="events-detail-lead">{error || "Something went wrong."}</p>
          </div>
        </section>
      </main>
    );
  }

  const current = event;
  const spots = spotsLeft(current);
  const unavailable =
    current.status === "closed" ||
    current.status === "cancelled" ||
    current.status === "full" ||
    spots === 0;
  const distanceLabel = formatDistanceKm(current.distanceKm);
  const typeLabel = eventTypeLabel(String(current.type));
  const myRole = current.myRole ?? null;
  const longDescription = current.description.length > 160;
  const descriptionText =
    !descExpanded && longDescription
      ? `${current.description.slice(0, 160).trimEnd()}…`
      : current.description;

  const primaryLabel = busy ? (
  <Loader
    variant="button"
    label={myRole ? "Updating..." : "Registering..."}
  />
) : myRole ? (
  "Cancel registration"
) : unavailable ? (
  current.status === "closed" || current.status === "cancelled"
    ? "Registration closed"
    : "Event full"
) : (
  "Register as player"
);

  const primaryDisabled = busy || (!myRole && unavailable);
  const primaryAction = () => {
    if (myRole) openCancelPanel();
    else openRegisterForm("player");
  };
  const isPaidRegistration = myRole != null && current.myPaymentStatus === "paid";

  return (
    <main className="events-detail-page">
      <div
        className="events-detail-page-body"
        inert={sheetOpen ? true : undefined}
        aria-hidden={sheetOpen || undefined}
      >
      <div className="events-detail-banner" aria-hidden="true">
        <div className="events-detail-banner-art">
          <span className="events-detail-banner-ring" />
          <span className="events-detail-banner-ring two" />
          <span className="events-detail-banner-sport">{current.sport}</span>
        </div>
        <Link href="/events" className="page-back-link events-detail-banner-back">
          ← Back to Events
        </Link>
      </div>

      <section className="events-detail-hero">
        <div className="container">
          <div className="events-detail-hero-grid">
            <div className="events-detail-main">
              <Link
                href="/events"
                className="page-back-link events-back-link events-detail-desktop-back"
              >
                ← Back to Events
              </Link>

              <div className="events-detail-sheet">
                <div className="events-detail-sheet-top">
                  <div className="events-detail-sheet-intro">
                    <div className="eyebrow">Event details</div>
                    <span className="events-type-badge">{typeLabel}</span>
                  </div>
                  <div className="events-card-tools events-card-tools-mobile">
                    <button
                      type="button"
                      className="events-card-tool"
                      aria-label="Share event"
                      onClick={() => void handleShare()}
                    >
                      <IconShare />
                    </button>
                    <button
                      type="button"
                      className="events-card-tool"
                      aria-label="Copy link"
                      onClick={() => void copyLink()}
                    >
                      <IconLink />
                    </button>
                  </div>
                </div>
                <h1>{current.title}</h1>

                <ul className="events-detail-meta">
                  <li>
                    <IconClock />
                    <span>
                      {formatEventDate(current.date)} ·{" "}
                      {formatEventTime(current.startTime)} –{" "}
                      {formatEventTime(current.endTime)}
                    </span>
                  </li>
                  <li>
                    <IconPin />
                    <span>
                      {current.venue}, {current.city}
                      {distanceLabel ? ` · ${distanceLabel}` : ""}
                    </span>
                  </li>
                </ul>

                <div className="events-detail-tags">
                  <span>{current.sport}</span>
                  <span>{formatStatus(current.status)}</span>
                  {current.skillLevel ? <span>{current.skillLevel}</span> : null}
                  {myRole ? <span>You’re a {myRole}</span> : null}
                </div>

                <div className="events-detail-pulse">
                  <div className="events-detail-going">
                    <div className="events-detail-avatars" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>
                    <strong>
                      {current.registeredCount} going
                      <small>
                        {" "}
                        · {spots} left of {current.capacity}
                      </small>
                    </strong>
                  </div>
                  <div className="events-detail-fee-chip">
                    <span>Entry</span>
                    <strong>{formatFee(current.fee)}</strong>
                  </div>
                </div>

                <div className="events-detail-synopsis">
                  <h2>About</h2>
                  <p className="events-detail-lead">{descriptionText}</p>
                  {longDescription ? (
                    <button
                      type="button"
                      className="events-detail-more"
                      onClick={() => setDescExpanded((open) => !open)}
                    >
                      {descExpanded ? "See less" : "See more"}
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="events-detail-body">
                {current.isOrganizer ? (
                  <section className="events-detail-panel" aria-labelledby="organizer-registrations-title">
                    <div className="events-detail-panel-head">
                      <h2 id="organizer-registrations-title">Organizer controls</h2>
                      {current.status !== "cancelled" ? (
                        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void handleOrganizerCancelEvent()}>
                          Cancel event
                        </button>
                      ) : <span>Cancelled</span>}
                    </div>
                    {organizerActionError ? <p role="alert">{organizerActionError}</p> : null}
                    <h3>Registrations ({organizerRegistrations.length})</h3>
                    {organizerRegistrationsLoading ? <Loader variant="inline" label="Loading registrations..." /> : null}
                    {organizerRegistrationsError ? <p role="alert">{organizerRegistrationsError}</p> : null}
                    {!organizerRegistrationsLoading && !organizerRegistrationsError && organizerRegistrations.length === 0 ? (
                      <p>No active registrations yet.</p>
                    ) : null}
                    {organizerRegistrations.length ? (
                      <ul>
                        {organizerRegistrations.map((registration) => (
                          <li key={registration.id}>
                            <strong>{registration.fullName || "Participant"}</strong>
                            <span> · {registration.role} · {registration.paymentStatus}</span>
                            {registration.email ? <span> · {registration.email}</span> : null}
                            {registration.phone ? <span> · {registration.phone}</span> : null}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ) : null}
                <div className="events-detail-panel events-detail-when-desktop">
                  <h2>When &amp; where</h2>
                  <dl className="events-detail-list">
                    <div>
                      <dt>Date</dt>
                      <dd>{formatEventDate(current.date)}</dd>
                    </div>
                    <div>
                      <dt>Time</dt>
                      <dd>
                        {formatEventTime(current.startTime)} –{" "}
                        {formatEventTime(current.endTime)}
                      </dd>
                    </div>
                    <div>
                      <dt>Venue</dt>
                      <dd>
                        {current.venue}, {current.city}
                      </dd>
                    </div>
                    {current.organizer ? (
                      <div>
                        <dt>Organiser</dt>
                        <dd>{current.organizer}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>

                {current.organizer ? (
                  <div className="events-detail-panel events-detail-host-mobile">
                    <h2>Host</h2>
                    <div className="events-detail-host">
                      <div className="events-detail-host-mark" aria-hidden="true">
                        {current.organizer.slice(0, 1).toUpperCase()}
                      </div>
                      <div>
                        <strong>{current.organizer}</strong>
                        <span>Event organiser</span>
                      </div>
                    </div>
                  </div>
                ) : null}

                {current.highlights?.length ? (
                  <div className="events-detail-panel">
                    <h2>Highlights</h2>
                    <ul className="events-highlights">
                      {current.highlights.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {current.rules ? (
                  <div className="events-detail-panel">
                    <h2>Rules &amp; information</h2>
                    <p>{current.rules}</p>
                  </div>
                ) : null}

                <div className="events-detail-panel events-detail-tools-mobile">
                  <SaveDateBlock
                    date={current.date}
                    startTime={current.startTime}
                    endTime={current.endTime}
                    onDownloadIcs={handleDownloadIcs}
                    googleCalUrl={buildGoogleCalendarUrl(current)}
                  />

                  {!myRole && !unavailable ? (
                    <button
                      type="button"
                      className="events-save-alt"
                      disabled={busy}
                      onClick={() => openRegisterForm("viewer")}
                    >
                      <span className="events-save-alt-icon" aria-hidden="true">
                        <IconEye />
                      </span>
                      <span className="events-save-alt-copy">
                        <strong>Watch as viewer</strong>
                        <small>Follow without taking a player spot</small>
                      </span>
                    </button>
                  ) : null}

                  {myRole === "viewer" && !unavailable ? (
                    <button
                      type="button"
                      className="events-save-alt"
                      disabled={busy}
                      onClick={() => openRegisterForm("player")}
                    >
                      <span className="events-save-alt-icon" aria-hidden="true">
                        <IconUpgrade />
                      </span>
                      <span className="events-save-alt-copy">
                        <strong>Upgrade to player</strong>
                        <small>Claim a playing spot if one is open</small>
                      </span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <aside className="events-detail-aside">
              <div className="events-card-tools events-card-tools-desktop">
                <button
                  type="button"
                  className="events-card-tool"
                  aria-label="Share event"
                  onClick={() => void handleShare()}
                >
                  <IconShare />
                </button>
                <button
                  type="button"
                  className="events-card-tool"
                  aria-label="Copy link"
                  onClick={() => void copyLink()}
                >
                  <IconLink />
                </button>
              </div>

              <div className="events-detail-stat">
                <span>Entry</span>
                <strong>{formatFee(current.fee)}</strong>
              </div>

              <div className="events-detail-stat">
                <span>Spots</span>
                <strong>
                  {spots} left
                  <small>
                    {" "}
                    · {current.registeredCount}/{current.capacity} registered
                  </small>
                </strong>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                disabled={primaryDisabled}
                onClick={primaryAction}
              >
                {primaryLabel}
              </button>

              {!myRole && !unavailable ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => openRegisterForm("viewer")}
                >
                  <IconEye />
                  Watch as viewer
                </button>
              ) : null}

              {myRole === "viewer" && !unavailable ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => openRegisterForm("player")}
                >
                  <IconUpgrade />
                  Upgrade to player
                </button>
              ) : null}

              <div className="events-detail-aside-save">
                <SaveDateBlock
                  date={current.date}
                  startTime={current.startTime}
                  endTime={current.endTime}
                  onDownloadIcs={handleDownloadIcs}
                  googleCalUrl={buildGoogleCalendarUrl(current)}
                />
              </div>
            </aside>
          </div>
        </div>
      </section>

      <div className="events-detail-dock" role="region" aria-label="Event actions">
        <button
          type="button"
          className="btn btn-primary events-detail-dock-cta"
          disabled={primaryDisabled}
          onClick={primaryAction}
        >
          {primaryLabel}
        </button>
      </div>
      </div>

      {registerRole && event ? (
        <div
          className="events-registration-overlay"
          role="presentation"
          onClick={closeRegisterForm}
        >
          <div
            className="events-registration-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="events-registration-title"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="events-registration-header">
              {registerStep > 1 ? (
                <button
                  type="button"
                  className="events-registration-nav-btn"
                  onClick={() => goToStep((registerStep - 1) as 1 | 2 | 3)}
                  disabled={busy}
                  aria-label="Back"
                >
                  <IconBackArrow />
                </button>
              ) : (
                <span className="events-registration-nav-spacer" aria-hidden="true" />
              )}
              <div className="events-registration-header-copy">
                <div className="eyebrow">Event registration</div>
                <h2 id="events-registration-title">
                  {registerStep === 1
                    ? "Personal info"
                    : registerStep === 2
                      ? "Select a plan"
                      : "Payment"}
                </h2>
              </div>
              <button
                type="button"
                className="events-registration-nav-btn"
                onClick={closeRegisterForm}
                disabled={busy}
                aria-label="Close"
              >
                <IconClose />
              </button>
            </div>

            <p className="events-registration-event-title">{event.title}</p>

            <ol className="events-registration-steps" aria-label="Registration steps">
              {(
                [
                  { n: 1 as const, label: "Personal info" },
                  { n: 2 as const, label: "Select plan" },
                  { n: 3 as const, label: "Payment" },
                ] as const
              ).map((step, index) => {
                const done = registerStep > step.n;
                const active = registerStep === step.n;
                return (
                  <li
                    key={step.n}
                    className={`events-registration-step${done ? " is-done" : ""}${active ? " is-active" : ""}`}
                  >
                    {index > 0 ? (
                      <span className="events-registration-step-line" aria-hidden="true" />
                    ) : null}
                    <span className="events-registration-step-dot" aria-hidden="true">
                      {done ? "✓" : step.n}
                    </span>
                    <span className="events-registration-step-label">{step.label}</span>
                  </li>
                );
              })}
            </ol>

            <p className="events-registration-lead">
              {registerStep === 1
                ? "Tell us how to reach you for this event."
                : registerStep === 2
                  ? "Choose how you want to join this event."
                  : registrationNeedsPayment()
                    ? "Confirm details, then pay securely with Razorpay."
                    : "Confirm details to finish registration."}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (registerStep === 1) goToStep(2);
                else if (registerStep === 2) goToStep(3);
                else void submitRegistration(e);
              }}
            >
              {registerStep === 1 ? (
                <>
                  <div className="events-registration-field">
                    <label htmlFor="reg-full-name">Full name</label>
                    <input
                      id="reg-full-name"
                      name="fullName"
                      autoComplete="name"
                      required
                      value={form.fullName}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                    />
                  </div>

                  <div className="events-registration-field">
                    <label htmlFor="reg-phone">Phone</label>
                    <input
                      id="reg-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                    />
                  </div>

                  <div className="events-registration-field">
                    <label htmlFor="reg-email">Email</label>
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                    />
                  </div>

                  <div className="events-registration-field">
                    <label htmlFor="reg-emergency">Emergency contact</label>
                    <input
                      id="reg-emergency"
                      name="emergencyContact"
                      placeholder="Name · phone"
                      value={form.emergencyContact}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          emergencyContact: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="events-registration-field">
                    <label htmlFor="reg-notes">Notes for organiser</label>
                    <textarea
                      id="reg-notes"
                      name="notes"
                      rows={3}
                      value={form.notes}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, notes: e.target.value }))
                      }
                    />
                  </div>
                </>
              ) : null}

              {registerStep === 2 ? (
                <>
                  <div className="events-registration-plans" role="radiogroup" aria-label="Registration plan">
                    <button
                      type="button"
                      className={`events-registration-plan${registerRole === "player" ? " is-selected" : ""}`}
                      role="radio"
                      aria-checked={registerRole === "player"}
                      disabled={busy || (unavailable && myRole !== "viewer")}
                      onClick={() => setRegisterRole("player")}
                    >
                      <span className="events-registration-plan-check" aria-hidden="true">
                        {registerRole === "player" ? "✓" : ""}
                      </span>
                      <span className="events-registration-plan-copy">
                        <strong>Player</strong>
                        <small>Take a playing spot</small>
                      </span>
                      <span className="events-registration-plan-price">
                        {formatFee(event.fee)}
                      </span>
                    </button>

                    {myRole !== "viewer" ? (
                      <button
                        type="button"
                        className={`events-registration-plan${registerRole === "viewer" ? " is-selected" : ""}`}
                        role="radio"
                        aria-checked={registerRole === "viewer"}
                        disabled={busy}
                        onClick={() => setRegisterRole("viewer")}
                      >
                        <span className="events-registration-plan-check" aria-hidden="true">
                          {registerRole === "viewer" ? "✓" : ""}
                        </span>
                        <span className="events-registration-plan-copy">
                          <strong>Viewer</strong>
                          <small>Watch without taking a spot</small>
                        </span>
                        <span className="events-registration-plan-price">Free</span>
                      </button>
                    ) : null}
                  </div>

                  {event.rules ? (
                    <div className="events-registration-rules">
                      <strong>Rules &amp; information</strong>
                      <p>{event.rules}</p>
                    </div>
                  ) : null}

                  <div className="events-registration-summary">
                    <strong>Summary</strong>
                    <p>
                      {formatEventDate(event.date)} ·{" "}
                      {formatEventTime(event.startTime)} –{" "}
                      {formatEventTime(event.endTime)}
                      {" · "}
                      {event.venue}, {event.city}
                    </p>
                  </div>

                  <label className="events-registration-consent">
                    <input
                      type="checkbox"
                      checked={form.consentAccepted}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          consentAccepted: e.target.checked,
                        }))
                      }
                    />
                    <span>
                      I confirm these details are correct and I accept the event
                      rules / PACEE terms for this registration.
                    </span>
                  </label>
                </>
              ) : null}

              {registerStep === 3 ? (
                <>
                  <div className="events-registration-summary">
                    <strong>Order summary</strong>
                    <p>
                      {registerRole === "viewer" ? "Viewer" : "Player"}
                      {" · "}
                      {formatFee(registerRole === "viewer" ? 0 : event.fee)}
                      {" · "}
                      {form.fullName.trim()}
                    </p>
                  </div>

                  {registrationNeedsPayment() ? (
                    <div className="events-registration-payment">
                      <div className="events-registration-razorpay">
                        <strong>Razorpay</strong>
                        <p>
                          You’ll be registered first, then Razorpay Checkout opens
                          for {formatFee(event.fee)}. Your spot is confirmed after
                          payment succeeds.
                        </p>
                        <button
                          type="button"
                          className="btn btn-dark"
                          disabled={busy || !form.consentAccepted}
                          onClick={() => void submitRegistration()}
                        >
                          {busy ? (
  <Loader variant="button" label="Opening checkout..." />
) : (
  "Pay with Razorpay"
)}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="events-registration-help">
                      No payment needed for this registration.
                    </p>
                  )}
                </>
              ) : null}

              {formError ? (
                <p className="events-registration-help" role="alert">
                  {formError}
                </p>
              ) : null}

              <div className="events-registration-buttons">
                {registerStep < 3 || !registrationNeedsPayment() ? (
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {busy ? (
  <Loader variant="button" label="Submitting..." />
) : registerStep < 3 ? (
  "Next"
) : (
  "Complete registration"
)}
                  </button>
                ) : null}
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {cancelOpen && event ? (
        <div
          className="events-registration-overlay"
          role="presentation"
          onClick={closeCancelPanel}
        >
          <div
            className="events-registration-modal events-cancel-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="events-cancel-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="events-registration-header">
              <span className="events-registration-nav-spacer" aria-hidden="true" />
              <div className="events-registration-header-copy">
                <p className="eyebrow">Cancel registration</p>
                <h2 id="events-cancel-title">Leave this event?</h2>
              </div>
              <button
                type="button"
                className="events-registration-nav-btn"
                aria-label="Close"
                disabled={busy}
                onClick={closeCancelPanel}
              >
                ×
              </button>
            </div>

            <p className="events-registration-event-title">{event.title}</p>

            <div className="events-registration-summary">
              <strong>Your spot</strong>
              <p>
                {myRole === "viewer" ? "Viewer" : "Player"}
                {" · "}
                {isPaidRegistration
                  ? `${formatFee(event.fee)} paid`
                  : myRole === "viewer" || event.fee <= 0
                    ? "Free"
                    : event.myPaymentStatus === "pending"
                      ? "Payment pending"
                      : formatFee(event.fee)}
              </p>
            </div>

            {isPaidRegistration ? (
              <div className="events-cancel-terms">
                <p>
                  Cancelling frees your seat on this event. Payment is
                  non-refundable through PACEE. Exceptional cases are handled by
                  support outside the app; if a refund is approved, it may take
                  several business days to appear.
                </p>
                <label className="events-registration-consent">
                  <input
                    type="checkbox"
                    checked={cancelAgreeNoRefund}
                    disabled={busy}
                    onChange={(e) => {
                      setCancelAgreeNoRefund(e.target.checked);
                      setCancelError("");
                    }}
                  />
                  <span>
                    I understand that cancelling does not automatically refund my
                    payment, and I still want to cancel.
                  </span>
                </label>
              </div>
            ) : (
              <p className="events-registration-lead">
                {event.myPaymentStatus === "pending"
                  ? "This cancels your registration. No payment was completed, so nothing will be charged."
                  : "This cancels your registration and frees your spot. You can register again later if seats remain."}
              </p>
            )}

            {cancelError ? (
              <p className="events-registration-help" role="alert">
                {cancelError}
              </p>
            ) : null}

            <div className="events-registration-buttons events-cancel-actions">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={closeCancelPanel}
              >
                Keep registration
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || (isPaidRegistration && !cancelAgreeNoRefund)}
                onClick={() => void handleCancelRegistration()}
              >
                {busy ? (
  <Loader variant="button" label="Cancelling..." />
) : (
  "Confirm cancel"
)}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="events-toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </main>
  );
}
