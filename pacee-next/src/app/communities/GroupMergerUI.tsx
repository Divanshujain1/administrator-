"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import Loader from "@/components/ui/Loader";
/* ────────────────────────────────────────────────────────────────────────────
 * 1. API types — existing API contract preserved
 * ──────────────────────────────────────────────────────────────────────────── */

type Match = {
  id: string;
  title: string;
  sport: string;
  matchType: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  timeFlexible: boolean;
  maxPlayers: number;
  currentPlayers: number;
  skillLevel: string;
  depositAmount: number;
  visibility: string;
  locationText: string;
  status: string;
  creator: { id?: string; name?: string | null; displayName?: string | null };
  groupName?: string | null;
  groupMemberCount?: number;
};

type MergerMatchSummary = {
  id: string;
  title: string;
  sportId: number;
  sportName: string;
  startDate: string;
  startTime: string;
  timeFlexible: boolean;
  venue: { id: number; name: string | null; city: string | null } | null;
  locationText: string | null;
  playerCount: number;
  capacity: number;
  remainingSlots: number;
  skillLevel: string;
  organizerReliability: number | string | null;
  depositAmount: number;
};

type MergerCandidate = MergerMatchSummary & {
  timeDifferenceMinutes: number;
  skillGap: number;
  combinedPlayerCount: number;
  combinedCapacity: number;
  combinedRemainingSlots: number;
  depositTermsDiffer: boolean;
};

type Pagination = { page: number; limit: number; total: number; hasMore: boolean };

type MergerOfferState =
  | "pending"
  | "accepted_by_one"
  | "declined"
  | "expired"
  | "cancelled"
  | "invalidated"
  | "completed";

type MergerDecision = {
  matchId: string;
  organizerId: string;
  decision: "pending" | "accepted" | "declined";
  decidedAt: string | null;
};

type MergerOfferMatch = { id: string; title: string; startDate: string; startTime: string };

type MergerOffer = {
  id: string;
  state: MergerOfferState;
  expiresAt: string | null;
  canonicalMatchId: string | null;
  matches?: MergerOfferMatch[];
  decisions?: MergerDecision[];
};

type MergerOfferResponse = { offer: MergerOffer };

type MergerDecisionResponse = {
  offer: {
    id: string;
    state: MergerOfferState;
    canonicalMatchId?: string | null;
    participantCount?: number;
    capacity?: number;
    depositTermsDiffer?: boolean;
    idempotent?: boolean;
  };
};

/* ────────────────────────────────────────────────────────────────────────────
 * 2. API layer
 * ──────────────────────────────────────────────────────────────────────────── */

const MAX_PAGES = 20;

function readList<T>(
  result: unknown,
  key: string,
): { items: T[]; hasMore: boolean; envelope: Record<string, unknown> } {
  if (Array.isArray(result)) {
    return { items: result as T[], hasMore: false, envelope: {} };
  }

  const outer =
    result && typeof result === "object"
      ? (result as Record<string, unknown>)
      : {};

  const inner =
    outer.data && typeof outer.data === "object" && !Array.isArray(outer.data)
      ? (outer.data as Record<string, unknown>)
      : outer;

  const raw = inner[key] ?? (Array.isArray(outer.data) ? outer.data : undefined);
  const items = Array.isArray(raw) ? (raw as T[]) : [];
  const pagination = inner.pagination as Partial<Pagination> | undefined;

  return {
    items,
    hasMore: Boolean(pagination?.hasMore) && items.length > 0,
    envelope: inner,
  };
}

async function fetchMergerOffers(token: string): Promise<MergerOffer[]> {
  const offers: MergerOffer[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await api<unknown>(
      `/api/v1/match-merge-offers?page=${page}&limit=50`,
      { token },
    );

    const { items, hasMore } = readList<MergerOffer>(result, "offers");
    offers.push(...items);

    if (!hasMore) break;
  }

  return offers;
}

type CandidateData = {
  sourceMatch: MergerMatchSummary | null;
  candidates: MergerCandidate[];
};

async function fetchMergerCandidates(
  token: string,
  matchId: string,
): Promise<CandidateData> {
  const candidates: MergerCandidate[] = [];
  let sourceMatch: MergerMatchSummary | null = null;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await api<unknown>(
      `/api/v1/match-merge-offers/candidates/${encodeURIComponent(matchId)}?page=${page}&limit=50`,
      { token },
    );

    const { items, hasMore, envelope } = readList<MergerCandidate>(
      result,
      "candidates",
    );

    if (
      !sourceMatch &&
      envelope.sourceMatch &&
      typeof envelope.sourceMatch === "object"
    ) {
      sourceMatch = envelope.sourceMatch as MergerMatchSummary;
    }

    candidates.push(...items);

    if (!hasMore) break;
  }

  return { sourceMatch, candidates };
}

function makeIdempotencyKey(): string {
  const c = globalThis.crypto;

  if (c && typeof c.randomUUID === "function") {
    return c.randomUUID();
  }

  return `gm-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/* ────────────────────────────────────────────────────────────────────────────
 * 3. Errors
 * ──────────────────────────────────────────────────────────────────────────── */

function safeMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message.split("\n")[0].slice(0, 200);
  }

  return "Something went wrong. Please try again.";
}

function getMergerErrorMessage(error: unknown, action: string): string {
  if (error instanceof ApiError) {
    const s = error.status;

    if (s === 401) {
      return "Your session expired. Sign in again, then refresh Group Merger.";
    }

    if (s === 403) {
      return "Only an organiser of one of these matches can perform this action.";
    }

    if (s === 404) {
      return "This match or offer is no longer available. Refresh to load the latest state.";
    }

    if (s === 409) {
      return "The offer or match changed before this action completed. Refresh the latest state before trying again.";
    }

    if (s === 408 || s === 0) {
      return `${action} could not be confirmed because the request timed out or the API is unreachable. Refresh before retrying.`;
    }

    if (s === 400 || s === 422) {
      return `${action} was rejected by the server: ${safeMessage(error)}`;
    }

    if (s >= 500) {
      return `${action} failed because the server returned an error (HTTP ${s}). Try again shortly; if it keeps happening, the backend needs investigating.`;
    }
  }

  return `${action} failed. ${safeMessage(error)}`;
}

/* ────────────────────────────────────────────────────────────────────────────
 * 4. Display models and derived values
 * ──────────────────────────────────────────────────────────────────────────── */

type SideInfo = {
  title: string;
  sport: string | null;
  venue: string | null;
  schedule: string;
  players: string | null;
  skill: string | null;
  reliability: string | null;
};

type Eligibility = {
  kind: "eligible" | "unconfirmed" | "ineligible";
  reason: string;
};

const HOUR_MS = 60 * 60 * 1000;
const INDIA_UTC_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

const CLOSED_STATUSES: Record<string, string> = {
  cancelled: "Cancelled",
  canceled: "Cancelled",
  completed: "Completed",
  merged: "Already merged",
  full: "Full",
};

function fmt(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" && !Number.isFinite(value)) return null;
  return String(value);
}

function parseStart(
  date: string | undefined,
  time: string | undefined,
): number | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || "");
  if (!d) return null;

  const t = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(time || "");
  if (!t) return null;

  const year = Number(d[1]);
  const month = Number(d[2]);
  const day = Number(d[3]);
  const hour = Number(t[1]);
  const minute = Number(t[2]);

  if (hour > 23 || minute > 59) return null;

  // Backend match schedules are interpreted in Asia/Kolkata, independent of
  // the browser's local timezone. Validate the wall-clock date before offset.
  const wallClock = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (
    wallClock.getUTCFullYear() !== year ||
    wallClock.getUTCMonth() !== month - 1 ||
    wallClock.getUTCDate() !== day
  ) {
    return null;
  }

  return wallClock.getTime() - INDIA_UTC_OFFSET_MS;
}

function formatDateTime(date: string, time: string): string {
  if (!date) return "Date not specified";

  const ms = parseStart(date, time);

  if (ms === null) {
    return [date, time].filter(Boolean).join(" · ") || "Time not specified";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatMergerState(state: string): string {
  return state.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatMergerVenue(match: MergerMatchSummary): string | null {
  const venue = [match.venue?.name, match.venue?.city]
    .filter(Boolean)
    .join(" · ");

  return venue || match.locationText || null;
}

function fromSummary(m: MergerMatchSummary): SideInfo {
  const slots = fmt(m.remainingSlots);
  const hasCounts = fmt(m.playerCount) !== null && fmt(m.capacity) !== null;

  return {
    title: m.title || "Untitled match",
    sport: fmt(m.sportName),
    venue: formatMergerVenue(m),
    schedule: formatDateTime(m.startDate, m.startTime),
    players: hasCounts
      ? `${m.playerCount}/${m.capacity} players${slots !== null ? ` · ${slots} remaining` : ""}`
      : null,
    skill: fmt(m.skillLevel),
    reliability: fmt(m.organizerReliability),
  };
}

function fromOwned(m: Match): SideInfo {
  const hasCounts =
    fmt(m.currentPlayers) !== null && fmt(m.maxPlayers) !== null;

  return {
    title: m.title || "Untitled match",
    sport: fmt(m.sport),
    venue: fmt(m.locationText),
    schedule: formatDateTime(m.matchDate, m.startTime),
    players: hasCounts ? `${m.currentPlayers}/${m.maxPlayers} players` : null,
    skill: fmt(m.skillLevel),
    reliability: null,
  };
}

function fromOfferMatch(om: MergerOfferMatch, owned?: Match): SideInfo {
  return {
    title: om.title || "Match",
    sport: owned ? fmt(owned.sport) : null,
    venue: owned ? fmt(owned.locationText) : null,
    schedule: formatDateTime(om.startDate, om.startTime),
    players:
      owned &&
      fmt(owned.currentPlayers) !== null &&
      fmt(owned.maxPlayers) !== null
        ? `${owned.currentPlayers}/${owned.maxPlayers} players`
        : null,
    skill: owned ? fmt(owned.skillLevel) : null,
    reliability: null,
  };
}

function assessSourceMatch(match: Match, now: number | null): Eligibility {
  const status = (match.status || "").trim().toLowerCase();
  const visibility = (match.visibility || "").trim().toLowerCase();

  if (match.timeFlexible === true) {
    return {
      kind: "ineligible",
      reason: "Flexible-time matches do not have a confirmed scheduled start",
    };
  }

  if (match.timeFlexible !== false) {
    return { kind: "unconfirmed", reason: "Time flexibility was not provided" };
  }

  if (visibility && visibility !== "public") {
    return { kind: "ineligible", reason: "Only public matches are eligible" };
  }

  if (!visibility) {
    return { kind: "unconfirmed", reason: "Visibility was not provided" };
  }

  if (CLOSED_STATUSES[status]) {
    return {
      kind: "ineligible",
      reason: `${CLOSED_STATUSES[status]} match`,
    };
  }

  if (
    Number.isFinite(match.maxPlayers) &&
    Number.isFinite(match.currentPlayers) &&
    match.maxPlayers > 0 &&
    match.currentPlayers >= match.maxPlayers
  ) {
    return { kind: "ineligible", reason: "Full — no open slots" };
  }

  const start = parseStart(match.matchDate, match.startTime);

  if (start === null) {
    return { kind: "unconfirmed", reason: "Date or time unavailable" };
  }

  if (now === null) {
    return { kind: "unconfirmed", reason: "Schedule not yet checked" };
  }

  if (start <= now) {
    return { kind: "ineligible", reason: "Already started or in the past" };
  }

  if (start - now < HOUR_MS) {
    return {
      kind: "unconfirmed",
      reason: "Starts within an hour; the server needs at least one hour's notice",
    };
  }

  if (!status) {
    return { kind: "unconfirmed", reason: "Status not provided" };
  }

  if (status !== "open") {
    return {
      kind: "unconfirmed",
      reason: `Status “${status}” not confirmed as open`,
    };
  }

  return { kind: "eligible", reason: "Upcoming" };
}

type FitKind = "complete" | "incomplete" | "unknown";

function describeFit(
  c: MergerCandidate,
): { kind: FitKind; label: string; text: string } {
  const ok =
    Number.isFinite(c.combinedPlayerCount) &&
    Number.isFinite(c.combinedCapacity) &&
    Number.isFinite(c.combinedRemainingSlots);

  if (!ok) {
    return {
      kind: "unknown",
      label: "Insufficient information",
      text: "The API did not return combined squad totals, so suitability cannot be explained.",
    };
  }

  if (c.combinedRemainingSlots <= 0) {
    return {
      kind: "complete",
      label: "Completes the squad",
      text: `Merging would give ${c.combinedPlayerCount} of ${c.combinedCapacity} places filled, using the server's totals.`,
    };
  }

  const n = c.combinedRemainingSlots;

  return {
    kind: "incomplete",
    label: "More players needed",
    text: `Merging would give ${c.combinedPlayerCount} of ${c.combinedCapacity} places filled; ${n} place${n === 1 ? "" : "s"} would still be open.`,
  };
}

type OfferView = {
  label: string;
  tone: string;
  active: boolean;
  actionable: boolean;
  own: MergerDecision[];
  other: MergerDecision[];
};

function decisionLabel(d: MergerDecision["decision"] | string): string {
  if (d === "pending") return "Not decided yet";
  if (d === "accepted") return "Accepted";
  if (d === "declined") return "Declined";
  return formatMergerState(String(d || "unknown"));
}

function describeOffer(offer: MergerOffer, ownIds: Set<string>): OfferView {
  const decisions = Array.isArray(offer.decisions) ? offer.decisions : [];
  const own = decisions.filter((d) => ownIds.has(d.matchId));
  const other = decisions.filter((d) => !ownIds.has(d.matchId));
  const state = String(offer.state || "").toLowerCase();
  const active = state === "pending" || state === "accepted_by_one";
  const ownPending = own.some((d) => d.decision === "pending");
  const ownAccepted =
    own.length > 0 && own.every((d) => d.decision === "accepted");

  const base = { active, own, other, actionable: active && ownPending };

  if (active) {
    if (ownPending) {
      const otherAccepted =
        other.some((d) => d.decision === "accepted") ||
        state === "accepted_by_one";

      return {
        ...base,
        label: otherAccepted
          ? "Awaiting your decision — other organiser accepted"
          : "Awaiting your decision",
        tone: "pending",
      };
    }

    if (ownAccepted) {
      return {
        ...base,
        label: "Accepted by you — awaiting the other organiser",
        tone: "pending",
      };
    }

    return {
      ...base,
      label:
        state === "accepted_by_one"
          ? "One organiser accepted — awaiting the second"
          : "Pending",
      tone: "pending",
    };
  }

  switch (state) {
    case "declined":
      return { ...base, label: "Declined", tone: "declined" };
    case "expired":
      return { ...base, label: "Expired", tone: "declined" };
    case "cancelled":
      return { ...base, label: "Cancelled", tone: "declined" };
    case "invalidated":
      return { ...base, label: "No longer eligible", tone: "invalidated" };
    case "completed":
      return {
        ...base,
        label: "Completed — matches merged",
        tone: "completed",
      };
    default:
      return {
        ...base,
        label: `${formatMergerState(state || "unknown")} (status not recognised)`,
        tone: "invalidated",
      };
  }
}

const RULES: string[] = [
  "Same sport.",
  "Same verified venue, or within 1 km.",
  "Both groups are still incomplete.",
  "Scheduled start times are within 60 minutes of each other.",
  "At least one hour remains before the earlier match starts.",
  "Full, cancelled, completed or already-merged matches are excluded.",
  "Both organisers must independently accept.",
];

const HOW_IT_WORKS: Array<[string, string]> = [
  [
    "Eligible matches are identified",
    "PACEE's server returns incomplete matches based on sport, venue proximity, schedule and open capacity. This screen does not recalculate eligibility.",
  ],
  [
    "Each organiser reviews the other match",
    "Review the details returned for the candidate before sending or deciding on an offer.",
  ],
  [
    "Both organisers must accept",
    "Each organiser decides independently. One acceptance leaves the offer awaiting the second organiser; it is not a completed merge.",
  ],
  [
    "A decline stops the merge",
    "If either organiser declines, the matches continue independently.",
  ],
  [
    "Unresolved offers expire",
    "The server expires unresolved offers (20 minutes under current server rules). Any countdown shown here is only an estimate; the screen re-checks with the server when it reaches zero.",
  ],
  [
    "Remaining slots",
    "Whether a merged match stays open for more players depends on backend behaviour this screen does not confirm. This screen does not transfer or refund payments.",
  ],
];

/* ────────────────────────────────────────────────────────────────────────────
 * 5. Presentational components
 * ──────────────────────────────────────────────────────────────────────────── */

function StatusPill({ tone, label }: { tone: string; label: string }) {
  const safeTone = tone.replace(/[^a-z_-]/gi, "").toLowerCase() || "invalidated";

  return (
    <span className={`gm-status gm-status--${safeTone}`}>
      <span className="gm-status-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

function OpportunityDetail({
  label,
  value,
  fallback = "Not provided",
}: {
  label: string;
  value: string | null;
  fallback?: string;
}) {
  return (
    <div className="gm-opportunity-detail">
      <div className="gm-opportunity-label">{label}</div>
      <div
        className={`gm-opportunity-value${value === null ? " gm-opportunity-unavailable" : ""}`}
      >
        {value ?? fallback}
      </div>
    </div>
  );
}

function SideColumn({ heading, info }: { heading: string; info: SideInfo }) {
  return (
    <section className="gm-live-detail" aria-label={heading}>
      <h5 className="gm-live-detail-title">{heading}</h5>
      <div
        className="gm-opportunity-details"
        style={{
          marginTop: 10,
          marginBottom: 0,
          gridTemplateColumns: "minmax(0,1fr)",
        }}
      >
        <OpportunityDetail label="Match" value={info.title} />
        <OpportunityDetail label="Sport" value={info.sport} />
        <OpportunityDetail label="Venue / location" value={info.venue} />
        <OpportunityDetail label="Scheduled start" value={info.schedule} />
        <OpportunityDetail label="Squad" value={info.players} />
        <OpportunityDetail label="Skill level" value={info.skill} />
        <OpportunityDetail
          label="Organiser reliability"
          value={info.reliability}
        />
      </div>
    </section>
  );
}

function FitBanner({
  fit,
}: {
  fit: { kind: FitKind; label: string; text: string };
}) {
  return (
    <div className={`gm-fit gm-fit--${fit.kind}`}>
      <strong>{fit.label}.</strong> {fit.text}
    </div>
  );
}

/** Native dialog provides browser-managed focus handling and Escape support. */
function Modal({
  title,
  description,
  onClose,
  busy = false,
  children,
  footer,
}: {
  title: string;
  description: string;
  onClose: () => void;
  busy?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="gm-dialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="gm-dialog-inner">
        <div className="gm-dialog-head">
          <div>
            <h4 className="gm-section-title" id={titleId}>
              {title}
            </h4>
            <p className="gm-section-subtitle" id={descId}>
              {description}
            </p>
          </div>

          <button
            type="button"
            className="gm-close"
            aria-label="Close dialog"
            disabled={busy}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="gm-dialog-body">{children}</div>

        {footer ? <div className="gm-dialog-foot">{footer}</div> : null}
      </div>
    </dialog>
  );
}

/**
 * Expiry is an estimate based on the server-provided timestamp.
 * Reaching zero requests a server refresh; it never changes the offer state locally.
 */
function ExpiryCountdown({
  expiresAt,
  active,
  onElapsed,
}: {
  expiresAt: string | null;
  active: boolean;
  onElapsed?: () => void;
}) {
  const [now, setNow] = useState<number | null>(null);
  const firedFor = useRef<string | null>(null);
  const onElapsedRef = useRef(onElapsed);

  useEffect(() => {
    onElapsedRef.current = onElapsed;
  });

  const expiresMs = expiresAt ? new Date(expiresAt).getTime() : Number.NaN;
  const valid = Number.isFinite(expiresMs);
  const elapsed = now !== null && valid && now >= expiresMs;

  useEffect(() => {
    if (!active || !valid || elapsed) return;

    const initialTick = window.setTimeout(() => setNow(Date.now()), 0);

    const timer = window.setInterval(() => setNow(Date.now()), 1000);

    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(timer);
    };
  }, [active, valid, elapsed]);

  useEffect(() => {
    if (
      active &&
      valid &&
      elapsed &&
      expiresAt &&
      firedFor.current !== expiresAt
    ) {
      firedFor.current = expiresAt;
      onElapsedRef.current?.();
    }
  }, [active, valid, elapsed, expiresAt]);

  if (!expiresAt || !valid) {
    return <span className="gm-notice-time">Expiry time not provided.</span>;
  }

  const when = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(expiresMs));

  if (!active) {
    return <span className="gm-notice-time">Expiry time: {when}</span>;
  }

  if (now === null) {
    return <span className="gm-notice-time">Expires at {when}</span>;
  }

  if (elapsed) {
    return (
      <span className="gm-notice-time" role="status">
        Expiry time reached ({when}). Checking the server for the current
        state…
      </span>
    );
  }

  const secs = Math.ceil((expiresMs - now) / 1000);

  return (
    <span className="gm-notice-time">
      Expires at {when} · estimated time remaining{" "}
      {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")} (estimate
      only; the server decides)
    </span>
  );
}

function CandidateCard({
  candidate,
  source,
  sourceReliability,
  disabled,
  onReview,
}: {
  candidate: MergerCandidate;
  source: SideInfo;
  sourceReliability: string | null;
  disabled: boolean;
  onReview: () => void;
}) {
  const info = fromSummary(candidate);
  const fit = describeFit(candidate);

  const gap = Number.isFinite(candidate.skillGap)
    ? `${candidate.skillGap} skill-level step${candidate.skillGap === 1 ? "" : "s"} apart`
    : "skill gap not provided";

  const diff = Number.isFinite(candidate.timeDifferenceMinutes)
    ? `${candidate.timeDifferenceMinutes} minutes`
    : null;

  return (
    <article className="gm-live-card" aria-label={`Candidate: ${info.title}`}>
      <div className="gm-live-head">
        <div>
          <div className="gm-eyebrow">
            {info.sport ?? "Sport not provided"} · candidate
          </div>
          <h5 className="gm-live-name" style={{ marginTop: 6 }}>
            {info.title}
          </h5>
        </div>

        <StatusPill tone="neutral" label="Server candidate" />
      </div>

      <FitBanner fit={fit} />

      <div className="gm-opportunity-details" style={{ marginTop: 12 }}>
        <OpportunityDetail
          label="Venue / location"
          value={info.venue}
          fallback="Venue details unavailable"
        />
        <OpportunityDetail
          label="Distance from your match"
          value={null}
          fallback="Not provided by the API; confirm venue proximity with the server"
        />
        <OpportunityDetail label="Scheduled start" value={info.schedule} />
        <OpportunityDetail label="Start-time difference" value={diff} />
        <OpportunityDetail
          label="Squads (yours / this group)"
          value={`${source.players ?? "n/a"} / ${info.players ?? "n/a"}`}
        />
        <OpportunityDetail
          label="Combined squad"
          value={
            fmt(candidate.combinedPlayerCount) !== null &&
            fmt(candidate.combinedCapacity) !== null
              ? `${candidate.combinedPlayerCount}/${candidate.combinedCapacity} target capacity`
              : null
          }
        />
        <OpportunityDetail
          label="Slots left after merge"
          value={fmt(candidate.combinedRemainingSlots)}
        />
        <OpportunityDetail
          label="Organiser reliability (yours / theirs)"
          value={
            sourceReliability !== null || info.reliability !== null
              ? `${sourceReliability ?? "n/a"} / ${info.reliability ?? "n/a"}`
              : null
          }
        />
        <OpportunityDetail
          label="Skill compatibility"
          value={`${source.skill ?? "n/a"} / ${info.skill ?? "n/a"} · ${gap}`}
        />
        <OpportunityDetail
          label="Availability"
          value="Returned by the candidate API. The server must recheck eligibility when an offer is sent."
        />
      </div>

      {candidate.depositTermsDiffer ? (
        <p className="gm-live-copy" role="note">
          The API reports different deposit terms. An offer does not transfer
          or refund payments.
        </p>
      ) : null}

      <div className="gm-live-actions">
        <button
          type="button"
          className="gm-btn gm-btn-primary"
          disabled={disabled}
          onClick={onReview}
        >
          Compare &amp; review offer
        </button>
      </div>
    </article>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * 6. Main component
 * ──────────────────────────────────────────────────────────────────────────── */

type ReviewState = {
  candidate: MergerCandidate;
  sourceId: string;
  source: SideInfo;
};

type ConfirmState = { kind: "decline" | "cancel"; offerId: string };

export default function GroupMergerUI() {
  const [ownedMatches, setOwnedMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);

  const [selectedMergerMatchId, setSelectedMergerMatchId] = useState("");
  const selectedMatchIdRef = useRef("");
  const [candidateData, setCandidateData] = useState<
    (CandidateData & { matchId: string }) | null
  >(null);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [candidateError, setCandidateError] = useState("");
  const [candidateRetry, setCandidateRetry] = useState(0);

  const [mergerOffers, setMergerOffers] = useState<MergerOffer[]>([]);
  const [offersLoaded, setOffersLoaded] = useState(false);
  const [offersLoading, setOffersLoading] = useState(false);
  const [offersError, setOffersError] = useState("");
  const offersInFlight = useRef<Promise<MergerOffer[]> | null>(null);
  const offersRequestId = useRef(0);

  const [review, setReview] = useState<ReviewState | null>(null);
  const [createError, setCreateError] = useState("");
  const [creatingOfferFor, setCreatingOfferFor] = useState<string | null>(null);
  const idempotency = useRef<{
    sourceId: string;
    candidateId: string;
    key: string;
  } | null>(null);

  const [selectedOffer, setSelectedOffer] = useState<MergerOffer | null>(null);
  const [offerDetailLoading, setOfferDetailLoading] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [mergerActionId, setMergerActionId] = useState<string | null>(null);
  const [mergerNotice, setMergerNotice] = useState("");
  const [mergerActionError, setMergerActionError] = useState("");
  const [initiatedOfferIds, setInitiatedOfferIds] = useState<Set<string>>(
    () => new Set(),
  );

  const actionLock = useRef(false);

  const resolveToken = useCallback(
    async () => (await getAuthToken()) || tokenRef.current,
    [],
  );

  /* ── Offers ─────────────────────────────────────────────────────────────── */

  const refreshMergerOffers = useCallback((force = false): Promise<MergerOffer[]> => {
    if (!force && offersInFlight.current) return offersInFlight.current;

    const requestId = offersRequestId.current + 1;
    offersRequestId.current = requestId;

    const run = (async () => {
      setOffersLoading(true);
      setOffersError("");

      try {
        const authToken = await resolveToken();

        if (!authToken) {
          throw new ApiError("Sign in to load match merger offers.", 401);
        }

        const next = await fetchMergerOffers(authToken);

        if (offersRequestId.current === requestId) {
          setMergerOffers(next);
          setOffersLoaded(true);
        }

        return next;
      } catch (error) {
        if (offersRequestId.current === requestId) {
          setOffersError(
            getMergerErrorMessage(error, "Loading merger offers"),
          );
        }
        throw error;
      } finally {
        if (offersRequestId.current === requestId) {
          setOffersLoading(false);
          offersInFlight.current = null;
        }
      }
    })();

    offersInFlight.current = run;

    return run;
  }, [resolveToken]);

  const handleExpiryElapsed = useCallback(() => {
    refreshMergerOffers(true).catch(() => undefined);
  }, [refreshMergerOffers]);

  /* ── Initial load ───────────────────────────────────────────────────────── */

  const loadData = useCallback(
    async (isRefresh = false, currentToken?: string) => {
      if (currentToken) tokenRef.current = currentToken;

      const authToken = tokenRef.current;

      if (!authToken) {
        setLoading(false);
        setAuthRequired(true);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setLoadError("");

      try {
        const [createdOutcome] = await Promise.allSettled([
          api<unknown>("/api/v1/matches/my/created", { token: authToken }),
          refreshMergerOffers(),
        ]);

        if (createdOutcome.status === "fulfilled") {
          const loadedMatches = readList<Match>(
            createdOutcome.value,
            "matches",
          ).items;
          const evaluatedAt = Date.now();
          const existingSelection = loadedMatches.find(
            (match) => match.id === selectedMatchIdRef.current,
          );
          const nextSelection =
            existingSelection &&
            assessSourceMatch(existingSelection, evaluatedAt).kind !==
              "ineligible"
              ? existingSelection.id
              : (loadedMatches.find(
                  (match) =>
                    assessSourceMatch(match, evaluatedAt).kind !==
                    "ineligible",
                )?.id ?? "");

          setOwnedMatches(loadedMatches);
          setNowMs(evaluatedAt);
          selectedMatchIdRef.current = nextSelection;
          setSelectedMergerMatchId(nextSelection);
          setCandidateLoading(Boolean(nextSelection));
          setCandidateError("");
          setCandidateRetry((current) => current + 1);
        } else {
          setLoadError(
            getMergerErrorMessage(
              createdOutcome.reason,
              "Loading your matches",
            ),
          );
        }

        setAuthRequired(false);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [refreshMergerOffers],
  );

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const authToken = await getAuthToken();

        if (cancelled) return;

        setAuthChecked(true);

        if (!authToken) {
          setAuthRequired(true);
          setLoading(false);
          return;
        }

        tokenRef.current = authToken;
        setToken(authToken);

        await loadData(false, authToken);
      } catch (error) {
        if (cancelled) return;

        setAuthChecked(true);
        setLoading(false);
        setLoadError(
          getMergerErrorMessage(error, "Loading Group Merger"),
        );
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [loadData]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);

    return () => window.clearInterval(timer);
  }, []);

  /* ── Source selector ────────────────────────────────────────────────────── */

  const sourceOptions = useMemo(() => {
    const rank = { eligible: 0, unconfirmed: 1, ineligible: 2 } as const;

    return ownedMatches
      .map((match) => ({
        match,
        eligibility: assessSourceMatch(match, nowMs),
        start: parseStart(match.matchDate, match.startTime),
      }))
      .sort(
        (a, b) =>
          rank[a.eligibility.kind] - rank[b.eligibility.kind] ||
          (a.start ?? Number.MAX_SAFE_INTEGER) -
            (b.start ?? Number.MAX_SAFE_INTEGER),
      );
  }, [ownedMatches, nowMs]);

  const selectedOption =
    sourceOptions.find((o) => o.match.id === selectedMergerMatchId) ?? null;

  const selectableCount = sourceOptions.filter(
    (o) => o.eligibility.kind !== "ineligible",
  ).length;

  /* ── Candidates ─────────────────────────────────────────────────────────── */

  useEffect(() => {
    if (!token || authRequired || !selectedMergerMatchId) {
      return;
    }

    let cancelled = false;
    const matchId = selectedMergerMatchId;

    fetchMergerCandidates(token, matchId)
      .then((result) => {
        if (!cancelled) {
          setCandidateData({ ...result, matchId });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setCandidateError(
            getMergerErrorMessage(error, "Loading match candidates"),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCandidateLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, selectedMergerMatchId, candidateRetry, authRequired]);

  const activeCandidates =
    candidateData && candidateData.matchId === selectedMergerMatchId
      ? candidateData
      : null;

  const sourceInfo: SideInfo | null = activeCandidates?.sourceMatch
    ? fromSummary(activeCandidates.sourceMatch)
    : selectedOption
      ? fromOwned(selectedOption.match)
      : null;

  const sourceReliability = activeCandidates?.sourceMatch
    ? fmt(activeCandidates.sourceMatch.organizerReliability)
    : null;

  const reloadCandidates = useCallback(() => {
    setCandidateLoading(true);
    setCandidateError("");
    setCandidateRetry((n) => n + 1);
  }, []);

  /* ── Actions ────────────────────────────────────────────────────────────── */

  function openReview(candidate: MergerCandidate) {
    if (!selectedMergerMatchId || !sourceInfo || actionLock.current) return;

    if (
      !idempotency.current ||
      idempotency.current.sourceId !== selectedMergerMatchId ||
      idempotency.current.candidateId !== candidate.id
    ) {
      idempotency.current = {
        sourceId: selectedMergerMatchId,
        candidateId: candidate.id,
        key: makeIdempotencyKey(),
      };
    }

    setCreateError("");
    setMergerNotice("");
    setMergerActionError("");

    setReview({
      candidate,
      sourceId: selectedMergerMatchId,
      source: sourceInfo,
    });
  }

  async function createMergerOffer() {
    if (!review || actionLock.current) return;

    actionLock.current = true;

    const { candidate, sourceId } = review;

    setCreatingOfferFor(candidate.id);
    setCreateError("");

    try {
      const authToken = await resolveToken();

      if (!authToken) {
        throw new ApiError("Sign in to create an offer.", 401);
      }

      const key =
        idempotency.current?.sourceId === sourceId &&
        idempotency.current.candidateId === candidate.id
          ? idempotency.current.key
          : makeIdempotencyKey();

      const result = await api<MergerOfferResponse>(
        "/api/v1/match-merge-offers",
        {
          method: "POST",
          token: authToken,
          body: {
            matchId: sourceId,
            counterpartMatchId: candidate.id,
            idempotencyKey: key,
          },
        },
      );

      const created = result?.offer;

      if (!created?.id) {
        throw new Error(
          "The server response did not confirm that the offer was created.",
        );
      }

      idempotency.current = null;

      setInitiatedOfferIds((current) => new Set(current).add(created.id));
      setReview(null);

      setMergerNotice(
        "Offer sent. Nothing has merged yet — both organisers must accept before the backend can complete a merge.",
      );

      reloadCandidates();
      refreshMergerOffers().catch(() => undefined);
    } catch (error) {
      setCreateError(
        error instanceof ApiError && error.status === 409
          ? "The server rejected this offer: an offer may already exist for these matches, or one of them changed or is no longer eligible. The latest candidates and offers have been reloaded."
          : getMergerErrorMessage(error, "Creating the offer"),
      );

      reloadCandidates();
      refreshMergerOffers().catch(() => undefined);
    } finally {
      actionLock.current = false;
      setCreatingOfferFor(null);
    }
  }

  async function openMergerOffer(offerId: string) {
    if (offerDetailLoading) return;

    setOfferDetailLoading(offerId);
    setMergerActionError("");

    try {
      const authToken = await resolveToken();

      if (!authToken) {
        throw new ApiError("Sign in to view this offer.", 401);
      }

      const result = await api<MergerOfferResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}`,
        { token: authToken },
      );

      if (!result?.offer) {
        throw new Error("The server did not return the offer.");
      }

      // The list endpoint returns match summaries, while the detail endpoint
      // returns decisions and state without those summaries. Keep the genuine
      // list data in the details view and prefer every refreshed detail field.
      const listedOffer = mergerOffers.find((offer) => offer.id === offerId);
      setSelectedOffer({
        ...(listedOffer ?? {}),
        ...result.offer,
        matches: result.offer.matches ?? listedOffer?.matches,
      });
    } catch (error) {
      setMergerActionError(
        getMergerErrorMessage(error, "Loading offer details"),
      );
    } finally {
      setOfferDetailLoading(null);
    }
  }

  async function decideMergerOffer(
    offerId: string,
    action: "accept" | "decline",
  ) {
    if (actionLock.current) return;

    actionLock.current = true;

    setMergerActionId(offerId);
    setMergerActionError("");
    setMergerNotice("");

    try {
      const authToken = await resolveToken();

      if (!authToken) {
        throw new ApiError("Sign in to respond to this offer.", 401);
      }

      const result = await api<MergerDecisionResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}/decision`,
        {
          method: "POST",
          token: authToken,
          body: { action },
        },
      );

      const state = result?.offer?.state;

      if (!state) {
        throw new Error("The server did not confirm your decision.");
      }

      setConfirm(null);

      setMergerNotice(
        state === "completed"
          ? "Both organisers accepted. The backend completed the match merge."
          : state === "accepted_by_one"
            ? "Your acceptance was recorded. The offer is now awaiting the other organiser; the matches are not merged yet."
            : state === "declined"
              ? "Offer declined. The merger is stopped and both matches continue independently."
              : state === "expired"
                ? "The offer expired before both organisers accepted."
                : state === "invalidated"
                  ? "A source match changed and the offer is no longer eligible."
                  : `Your decision was recorded. Offer status: ${formatMergerState(state)}.`,
      );

      reloadCandidates();
      await refreshMergerOffers().catch(() => undefined);
    } catch (error) {
      setMergerActionError(
        getMergerErrorMessage(error, "Saving your decision"),
      );

      refreshMergerOffers().catch(() => undefined);
    } finally {
      actionLock.current = false;
      setMergerActionId(null);
    }
  }

  async function cancelMergerOffer(offerId: string) {
    if (actionLock.current || !initiatedOfferIds.has(offerId)) return;

    actionLock.current = true;

    setMergerActionId(offerId);
    setMergerActionError("");
    setMergerNotice("");

    try {
      const authToken = await resolveToken();

      if (!authToken) {
        throw new ApiError("Sign in to cancel this offer.", 401);
      }

      const result = await api<MergerOfferResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}/cancel`,
        {
          method: "POST",
          token: authToken,
        },
      );

      if (!result?.offer?.state) {
        throw new Error("The server did not confirm the cancellation.");
      }

      setConfirm(null);
      setMergerNotice(`Offer status: ${formatMergerState(result.offer.state)}.`);

      reloadCandidates();
      await refreshMergerOffers().catch(() => undefined);
    } catch (error) {
      setMergerActionError(
        getMergerErrorMessage(error, "Cancelling the offer"),
      );

      refreshMergerOffers().catch(() => undefined);
    } finally {
      actionLock.current = false;
      setMergerActionId(null);
    }
  }

  const ownMatchIds = useMemo(
    () => new Set(ownedMatches.map((m) => m.id)),
    [ownedMatches],
  );

  const ownedById = useMemo(
    () => new Map(ownedMatches.map((m) => [m.id, m])),
    [ownedMatches],
  );

  const anyBusy = Boolean(mergerActionId) || Boolean(creatingOfferFor);

  const groupOptions = (kind: Eligibility["kind"]) =>
    sourceOptions.filter((o) => o.eligibility.kind === kind);

  const optionLabel = (o: (typeof sourceOptions)[number]) =>
    `${o.match.title} · ${o.match.sport} · ${formatDateTime(o.match.matchDate, o.match.startTime)} · ${fmt(o.match.currentPlayers) ?? "?"}/${fmt(o.match.maxPlayers) ?? "?"} players${o.match.status ? ` · ${o.match.status}` : ""} — ${o.eligibility.reason}`;

  const confirmOffer = confirm
    ? mergerOffers.find((o) => o.id === confirm.offerId)
    : undefined;

  return (
    <section className="gm-shell" aria-labelledby="group-merger-title">
      <style>{`
        .gm-shell {
          --gm-ink:#171715;
          --gm-muted:#66665f;
          --gm-line:#e9e8e2;
          --gm-orange:#fa4402;
          --gm-green:#173e32;
          color:var(--gm-ink);
          padding:36px 0 64px;
        }
        .gm-shell * { box-sizing:border-box; }
        .gm-wrap { width:100%; max-width:1200px; margin:0 auto; padding:0 24px; }
        .gm-topline { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; margin-bottom:24px; }
        .gm-eyebrow { font-size:11px; letter-spacing:1.4px; text-transform:uppercase; font-weight:800; color:#c93500; }
        .gm-heading { display:flex; align-items:center; gap:12px; margin:8px 0 0; font-size:clamp(27px,3.5vw,39px); letter-spacing:-1.5px; line-height:1.1; font-weight:850; }
        .gm-heading-icon { width:43px; height:43px; flex-shrink:0; display:grid; place-items:center; background:#fff0e9; color:var(--gm-orange); border-radius:13px; }
        .gm-intro { max-width:650px; color:var(--gm-muted); font-size:14px; line-height:1.7; margin:12px 0 0; }
        .gm-actions { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
        .gm-btn { display:inline-flex; justify-content:center; align-items:center; gap:8px; border:1px solid var(--gm-line); background:white; color:var(--gm-ink); padding:11px 15px; border-radius:10px; font-size:12px; font-weight:750; cursor:pointer; transition:transform .16s,border-color .16s,background .16s; text-decoration:none; }
        .gm-btn:hover:not(:disabled) { transform:translateY(-1px); border-color:#bdbcb4; }
        .gm-btn:focus-visible,.gm-close:focus-visible,.gm-input:focus-visible,.gm-rules summary:focus-visible { outline:3px solid #fa440255; outline-offset:3px; }
        .gm-btn:disabled { opacity:.45; cursor:not-allowed; }
        .gm-btn-primary { background:var(--gm-orange); color:white; border-color:var(--gm-orange); }
        .gm-btn-primary:hover:not(:disabled) { background:#df3d02; border-color:#df3d02; }
        .gm-btn-danger { color:#a52a20; border-color:#f0d2cf; background:#fffafa; }
        .gm-badge { display:inline-flex; align-items:center; gap:6px; border-radius:5px; padding:5px 8px; background:#edf6ef; color:#24633a; font-size:10px; font-weight:850; letter-spacing:.7px; text-transform:uppercase; }
        .gm-dot { width:6px; height:6px; border-radius:50%; background:currentColor; }
        .gm-section-head { display:flex; align-items:end; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:17px; }
        .gm-section-title { font-size:20px; letter-spacing:-.65px; font-weight:850; margin:0; }
        .gm-section-subtitle { font-size:12px; line-height:1.6; color:var(--gm-muted); margin:6px 0 0; }
        .gm-status { display:inline-flex; align-items:center; gap:6px; border-radius:999px; padding:6px 9px; font-size:11px; font-weight:800; flex-shrink:0; max-width:100%; }
        .gm-status-dot { width:6px; height:6px; border-radius:50%; background:currentColor; flex-shrink:0; }
        .gm-status--pending { background:#fff5df; color:#79520a; }
        .gm-status--accepted { background:#edf6ef; color:#24633a; }
        .gm-status--neutral { background:#f1f1ef; color:#55554f; }
        .gm-status--declined { background:#f9eae8; color:#8f241b; }
        .gm-status--invalidated { background:#f1f1ef; color:#55554f; }
        .gm-status--completed { background:#e9f2ff; color:#255c9b; }
        .gm-panel { border:1px solid var(--gm-line); border-radius:15px; padding:20px; background:white; min-width:0; }
        .gm-panel-title { display:flex; align-items:center; gap:9px; font-size:14px; font-weight:850; margin:0; }
        .gm-panel-icon { display:grid; place-items:center; width:31px; height:31px; border-radius:9px; background:#f5f4ef; }
        .gm-timeline { display:grid; gap:0; margin-top:20px; }
        .gm-timeline-item { display:grid; grid-template-columns:29px minmax(0,1fr); gap:10px; padding-bottom:19px; }
        .gm-timeline-item:last-child { padding-bottom:0; }
        .gm-timeline-icon { width:27px; height:27px; display:grid; place-items:center; border:1px solid var(--gm-line); background:#fbfaf7; border-radius:50%; font-size:11px; }
        .gm-timeline-title { font-size:12px; font-weight:850; }
        .gm-timeline-copy { font-size:11px; line-height:1.6; color:var(--gm-muted); margin-top:4px; }
        .gm-notice { display:flex; align-items:flex-start; gap:11px; padding:13px 0; border-bottom:1px solid #f0efe9; }
        .gm-notice:last-of-type { border-bottom:0; }
        .gm-notice-icon { width:33px; height:33px; display:grid; place-items:center; background:#fff0e9; border-radius:10px; flex-shrink:0; }
        .gm-notice-title { font-size:12px; font-weight:850; overflow-wrap:anywhere; }
        .gm-notice-copy { font-size:11px; color:var(--gm-muted); line-height:1.6; margin-top:4px; overflow-wrap:anywhere; }
        .gm-notice-time { display:block; font-size:11px; color:var(--gm-muted); margin-top:6px; overflow-wrap:anywhere; }
        .gm-empty { padding:35px 20px; text-align:center; border:1px dashed #d9d8d0; border-radius:14px; color:var(--gm-muted); font-size:12px; line-height:1.7; }
        .gm-error { border:1px solid #f0d2cf; border-radius:10px; background:#fffafa; color:#a52a20; padding:12px 14px; margin:0 0 16px; font-size:12px; line-height:1.6; overflow-wrap:anywhere; }
        .gm-error p { margin:0 0 10px; }
        .gm-success { border:1px solid #d7e8d9; border-radius:10px; background:#edf6ef; color:#24633a; padding:12px 14px; margin:0 0 16px; font-size:12px; line-height:1.6; overflow-wrap:anywhere; }
        .gm-input { display:block; width:100%; min-width:0; border:1px solid var(--gm-line); border-radius:10px; padding:12px; background:white; color:var(--gm-ink); font:inherit; font-size:12px; }
        .gm-field { display:grid; gap:7px; margin-top:16px; }
        .gm-field label { font-size:12px; font-weight:800; }
        .gm-close { width:40px; height:40px; display:grid; place-items:center; border:1px solid var(--gm-line); border-radius:9px; background:#fff; cursor:pointer; font-size:20px; flex-shrink:0; }
        .gm-close:disabled { opacity:.45; cursor:not-allowed; }
        .gm-opportunity-details { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin-bottom:16px; }
        .gm-opportunity-detail { min-width:0; padding:11px; border:1px solid #eeede7; border-radius:10px; background:#fbfaf7; }
        .gm-opportunity-label { color:var(--gm-muted); font-size:10px; font-weight:750; letter-spacing:.6px; text-transform:uppercase; }
        .gm-opportunity-value { margin-top:6px; font-size:12px; font-weight:800; line-height:1.55; overflow-wrap:anywhere; }
        .gm-opportunity-unavailable { color:var(--gm-muted); font-weight:600; }
        .gm-live-section { margin:0 0 30px; padding:22px; border:1px solid #dce8df; border-radius:18px; background:linear-gradient(135deg,#f5faf6,#fff 58%); box-shadow:0 12px 34px #173e3209; }
        .gm-live-section > .gm-section-head { padding:2px 2px 16px; border-bottom:1px solid #e3eee5; }
        .gm-live-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:16px; }
        .gm-live-card { min-width:0; padding:17px; border:1px solid #e3e9e3; border-radius:14px; background:#fff; box-shadow:0 3px 12px #173e3208; transition:border-color .16s,box-shadow .16s; }
        .gm-live-card:hover { border-color:#b9d0bd; box-shadow:0 8px 22px #173e3210; }
        .gm-live-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
        .gm-live-name { margin:0; font-size:14px; font-weight:850; line-height:1.5; overflow-wrap:anywhere; }
        .gm-live-copy { margin:8px 0 0; color:#55554f; font-size:12px; line-height:1.65; overflow-wrap:anywhere; }
        .gm-live-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
        .gm-live-actions .gm-btn { flex:1; }
        .gm-live-detail { margin-top:14px; padding:16px; border:1px solid #dce8df; border-radius:13px; background:#fff; min-width:0; }
        .gm-live-detail-title { margin:0; font-size:13px; font-weight:850; }
        .gm-live-select { max-width:100%; min-width:min(100%,300px); }
        .gm-live-section a:focus-visible,.gm-panel a:focus-visible,.gm-dialog a:focus-visible { outline:3px solid #fa440255; outline-offset:3px; border-radius:3px; }
        .gm-fit { margin-top:12px; padding:10px 12px; border-radius:10px; font-size:12px; line-height:1.6; border:1px solid transparent; }
        .gm-fit--complete { background:#edf6ef; color:#24633a; border-color:#d7e8d9; }
        .gm-fit--incomplete { background:#fff5df; color:#79520a; border-color:#f3e2b8; }
        .gm-fit--unknown { background:#f1f1ef; color:#55554f; border-color:#e2e1dc; }
        .gm-decisions { list-style:none; margin:10px 0 0; padding:0; display:grid; gap:8px; }
        .gm-decisions li { font-size:12px; line-height:1.6; padding:9px 11px; border:1px solid #eeede7; border-radius:10px; background:#fbfaf7; overflow-wrap:anywhere; }
        .gm-offer-matches { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin-top:10px; }
        .gm-offer-match { min-width:0; padding:10px 12px; border:1px solid #eeede7; border-radius:10px; background:#fbfaf7; font-size:11px; line-height:1.6; color:#55554f; overflow-wrap:anywhere; }
        .gm-offer-match strong { display:block; font-size:12px; color:var(--gm-ink); }
        .gm-rules { margin-top:14px; font-size:12px; line-height:1.65; color:#55554f; }
        .gm-rules summary { cursor:pointer; font-weight:800; color:var(--gm-ink); }
        .gm-rules ul { margin:8px 0 0; padding-left:18px; }
        .gm-skeleton { height:110px; border-radius:14px; background:#f3f2ed; }
        .gm-dialog { border:0; padding:0; border-radius:16px; width:min(780px,calc(100vw - 24px)); max-height:calc(100dvh - 24px); color:var(--gm-ink); background:#fff; box-shadow:0 24px 70px #17171540; overflow:hidden; }
        .gm-dialog[open] { display:flex; flex-direction:column; }
        .gm-dialog::backdrop { background:rgba(23,23,21,.55); }
        .gm-dialog-inner { display:flex; flex-direction:column; min-height:0; max-height:calc(100dvh - 24px); }
        .gm-dialog-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; padding:18px 20px 12px; border-bottom:1px solid var(--gm-line); }
        .gm-dialog-body { padding:16px 20px; overflow:auto; min-height:0; }
        .gm-dialog-foot { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; padding:12px 20px 16px; border-top:1px solid var(--gm-line); background:#fff; }
        .gm-compare { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
        .gm-compare .gm-live-detail { margin-top:0; }
        @media(max-width:800px) {
          .gm-live-grid { grid-template-columns:1fr; }
        }
        @media(max-width:640px) {
          .gm-compare,.gm-offer-matches { grid-template-columns:1fr; }
          .gm-dialog-foot .gm-btn { flex:1 1 100%; }
        }
        @media(max-width:520px) {
          .gm-shell { padding:26px 0 42px; }
          .gm-wrap { padding:0 15px; }
          .gm-topline { align-items:flex-start; }
          .gm-heading { font-size:28px; }
          .gm-heading-icon { width:37px; height:37px; }
          .gm-intro { font-size:13px; }
          .gm-opportunity-details { gap:7px; }
          .gm-live-section { padding:15px; border-radius:15px; }
          .gm-panel { padding:15px; }
          .gm-live-actions .gm-btn { flex-basis:100%; }
          .gm-dialog { width:calc(100vw - 16px); }
          .gm-dialog-head,.gm-dialog-body,.gm-dialog-foot { padding-left:14px; padding-right:14px; }
        }
        @media(max-width:380px) {
          .gm-opportunity-details { grid-template-columns:minmax(0,1fr); }
        }
        @media(pointer:coarse) {
          .gm-btn { min-height:44px; }
          .gm-close { width:44px; height:44px; }
        }
        @media(prefers-reduced-motion:reduce) {
          .gm-live-card,.gm-btn { transition:none; }
          .gm-btn:hover:not(:disabled) { transform:none; }
        }

/* Custom dropdown */
.gm-dropdown {
  position: relative;
  width: 100%;
  min-width: 0;
  z-index: 5;
}

.gm-dropdown--open {
  z-index: 30;
}

.gm-dropdown-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
  min-height: 54px;
  padding: 0 17px;
  border: 1px solid #bdbdb7;
  border-radius: 15px;
  background: #fff;
  color: #252522;
  font: inherit;
  font-size: 14px;
  font-weight: 750;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.18s, box-shadow 0.18s;
}

.gm-dropdown-trigger:hover,
.gm-dropdown--open .gm-dropdown-trigger {
  border-color: #96968e;
}

.gm-dropdown-trigger:focus-visible {
  outline: 3px solid #fa440233;
  outline-offset: 3px;
}

.gm-dropdown-trigger > span:first-child {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gm-dropdown-placeholder {
  color: #77776f;
}

.gm-dropdown-chevron {
  flex-shrink: 0;
  color: #77776f;
  transition: transform 0.2s ease;
}

.gm-dropdown--open .gm-dropdown-chevron {
  transform: rotate(180deg);
}

.gm-dropdown-menu {
  position: absolute;
  top: calc(100% + 7px);
  left: 0;
  right: 0;
  max-height: min(340px, 55dvh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px;
  border: 1px solid #ecebe6;
  border-radius: 17px;
  background: #fff;
  box-shadow: 0 10px 30px rgba(23, 23, 21, 0.13);
  animation: gm-dropdown-appear 0.15s ease-out;
}

.gm-dropdown-group + .gm-dropdown-group {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #eeede8;
}

.gm-dropdown-group-label {
  padding: 8px 12px 6px;
  color: #77776f;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.8px;
  text-transform: uppercase;
}

.gm-dropdown-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 43px;
  padding: 10px 13px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: #252522;
  font: inherit;
  font-size: 13px;
  font-weight: 550;
  line-height: 1.5;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.gm-dropdown-option > span:first-child {
  flex: 1;
  min-width: 0;
}

.gm-dropdown-option:hover:not(:disabled) {
  background: #f5f4f0;
}

.gm-dropdown-option--selected,
.gm-dropdown-option--selected:hover {
  background: #eeede7;
  color: #252522;
  font-weight: 800;
}

.gm-dropdown-check {
  flex-shrink: 0;
  color: #f04413;
}

.gm-dropdown-option:disabled {
  color: #a4a39c;
  cursor: not-allowed;
  opacity: 0.65;
}

.gm-dropdown-option:focus-visible {
  outline: 2px solid #fa4402;
  outline-offset: -2px;
}

@keyframes gm-dropdown-appear {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .gm-dropdown-trigger,
  .gm-dropdown-chevron,
  .gm-dropdown-option {
    transition: none;
  }

  .gm-dropdown-menu {
    animation: none;
  }
}

      `}</style>

      <div className="gm-wrap">
        <div className="gm-topline">
          <div>
            <div className="gm-eyebrow">Match coordination</div>
            <h2 className="gm-heading" id="group-merger-title">
              <span className="gm-heading-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="8" cy="7" r="3" />
                  <circle cx="17" cy="8" r="2.5" />
                  <path d="M2.5 19v-1.5A4.5 4.5 0 0 1 7 13h2a4.5 4.5 0 0 1 4.5 4.5V19" />
                  <path d="M15 13h1.5a4 4 0 0 1 4 4v1" />
                  <path d="M12 5h2M13 4l1 1-1 1" />
                </svg>
              </span>
              Bring more players together.
            </h2>
            <p className="gm-intro">
              Find eligible matches that need players and send a merger offer.
              A merge only happens if both organisers accept.
            </p>
          </div>

          <div className="gm-actions">
            <span className="gm-badge">
              <span className="gm-dot" />
              Live match data
            </span>
          </div>
        </div>

        {!authRequired && (
          <section className="gm-live-section" aria-labelledby="gm-live-title">
            <div className="gm-section-head">
              <div>
                <h3 className="gm-section-title" id="gm-live-title">
                  Match-to-match Group Merger
                </h3>
                <p className="gm-section-subtitle">
                  The server decides which matches are eligible and rechecks
                  when an offer is sent; both organisers decide independently.
                </p>

                <details className="gm-rules">
                  <summary>Eligibility rules the server applies</summary>
                  <ul>
                    {RULES.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </details>
              </div>

              <button
                type="button"
                className="gm-btn"
                disabled={offersLoading}
                onClick={() => refreshMergerOffers().catch(() => undefined)}
              >
                {offersLoading ? (
  <Loader variant="button" label="Refreshing offers..." />
) : (
  "Refresh live offers"
)}
              </button>
            </div>

            <div aria-live="polite">
              {mergerNotice ? (
                <div className="gm-success" role="status">
                  {mergerNotice}
                </div>
              ) : null}
            </div>

            {mergerActionError && !confirm ? (
              <div className="gm-error" role="alert">
                {mergerActionError}
              </div>
            ) : null}

            {/* Source match and candidates */}
            <div className="gm-panel">
              <div className="gm-section-head">
                <div>
                  <h4 className="gm-panel-title">Find eligible matches</h4>
                  <p className="gm-section-subtitle">
                    {/* Select one of your matches. Candidate results come from the
                    authenticated API; the server remains authoritative. */}
                  </p>
                </div>

                {selectedMergerMatchId ? (
                  <button
                    type="button"
                    className="gm-btn"
                    disabled={candidateLoading || anyBusy}
                    onClick={reloadCandidates}
                  >
                    {candidateLoading ? (
  <Loader variant="button" label="Checking candidates..." />
) : (
  "Reload candidates"
)}
                  </button>
                ) : null}
              </div>

              {loadError ? (
                <div className="gm-error" role="alert">
                  <strong>Could not load your matches.</strong>
                  <p>{loadError}</p>
                  <button
                    type="button"
                    className="gm-btn"
                    disabled={refreshing}
                    onClick={() => void loadData(true)}
                  >
                    {refreshing ? (
  <Loader variant="button" label="Refreshing matches..." />
) : (
  "Retry"
)}
                  </button>
                </div>
              ) : null}

              {loading && ownedMatches.length === 0 ? (
                <div role="status" aria-live="polite">
                  <span className="gm-live-copy">Loading your matches…</span>
                  <div
                    className="gm-skeleton"
                    style={{ marginTop: 10 }}
                    aria-hidden="true"
                  />
                </div>
              ) : ownedMatches.length === 0 ? (
                loadError ? null : (
                  <div className="gm-empty" role="status">
                    <strong>You need an eligible match that you organise.</strong>
                    <p>
                      Create a public, open match with a fixed start time and
                      available capacity to check for merger candidates.
                    </p>
                  </div>
                )
              ) : (
                <>
                  <div className="gm-field" style={{ maxWidth: 640 }}>
                    <label htmlFor="gm-source-match">Your source match</label>
                    <select
                      id="gm-source-match"
                      className="gm-input gm-live-select"
                      aria-describedby="gm-source-help"
                      value={selectedMergerMatchId}
                      onChange={(event) => {
                        selectedMatchIdRef.current = event.target.value;
                        setCandidateLoading(Boolean(event.target.value));
                        setCandidateError("");
                        setMergerNotice("");
                        setMergerActionError("");
                        setSelectedMergerMatchId(event.target.value);
                      }}
                    >
                      {!selectedMergerMatchId ? (
                        <option value="" disabled>
                          Select a match
                        </option>
                      ) : null}

                      {(
                        ["eligible", "unconfirmed", "ineligible"] as const
                      ).map((kind) => {
                        const group = groupOptions(kind);

                        if (group.length === 0) return null;

                        const title =
                          kind === "eligible"
                            ? "Upcoming"
                            : kind === "unconfirmed"
                              ? "Eligibility unconfirmed"
                              : "Not available for merging";

                        return (
                          <optgroup key={kind} label={title}>
                            {group.map((o) => (
                              <option
                                key={o.match.id}
                                value={o.match.id}
                                disabled={kind === "ineligible"}
                              >
                                {optionLabel(o)}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                    </select>

                    <div
                      className="gm-section-subtitle"
                      id="gm-source-help"
                      role="status"
                    >
                      {selectableCount === 0
                        ? "None of your matches can be used right now. Each is listed with the reason. The server remains authoritative."
                        : "Upcoming matches are listed first. Matches shown as unconfirmed can be selected, but the server may still reject them."}
                    </div>
                  </div>

                  {selectedOption && sourceInfo ? (
                    <section
                      className="gm-live-detail"
                      aria-label="Selected source match"
                    >
                      <h5 className="gm-live-detail-title">
                        Your match · {sourceInfo.sport ?? "Sport not provided"}
                      </h5>

                      <div
                        className="gm-opportunity-details"
                        style={{ marginTop: 10, marginBottom: 0 }}
                      >
                        <OpportunityDetail
                          label="Venue / location"
                          value={sourceInfo.venue}
                          fallback="Venue details unavailable"
                        />
                        <OpportunityDetail
                          label="Scheduled start"
                          value={sourceInfo.schedule}
                        />
                        <OpportunityDetail
                          label="Players · capacity · slots"
                          value={sourceInfo.players}
                        />
                        <OpportunityDetail
                          label="Skill level"
                          value={sourceInfo.skill}
                        />
                        <OpportunityDetail
                          label="Organiser reliability score"
                          value={sourceReliability}
                          fallback="Not available"
                        />
                        <OpportunityDetail
                          label="Status / eligibility note"
                          value={`${selectedOption.match.status || "Status not provided"} · ${selectedOption.eligibility.reason}`}
                        />
                      </div>
                    </section>
                  ) : null}

                  {candidateError ? (
                    <div
                      className="gm-error"
                      role="alert"
                      style={{ marginTop: 14 }}
                    >
                      <p>
                        {candidateError}
                        {activeCandidates
                          ? " The candidates below may be out of date."
                          : ""}
                      </p>
                      <button
                        type="button"
                        className="gm-btn"
                        disabled={candidateLoading || anyBusy}
                        onClick={reloadCandidates}
                      >
                        {candidateLoading ? (
  <Loader variant="button" label="Checking candidates..." />
) : (
  "Retry candidates"
)}
                      </button>
                    </div>
                  ) : null}

                  {!selectedMergerMatchId ? (
                    <div className="gm-live-copy" role="status">
                      Select a match that can be merged to see candidates.
                    </div>
                  ) : candidateLoading && !activeCandidates ? (
                    <div role="status" aria-live="polite">
                      <div className="gm-live-copy">
                        Loading eligible candidates…
                      </div>
                      <div
                        className="gm-skeleton"
                        style={{ marginTop: 10 }}
                        aria-hidden="true"
                      />
                    </div>
                  ) : activeCandidates &&
                    activeCandidates.candidates.length === 0 ? (
                    <div
                      className="gm-empty"
                      role="status"
                      style={{ marginTop: 14 }}
                    >
                      <strong>No eligible candidates right now.</strong>
                      <p>
                        The server returned no matches for this source match.
                        Check again later. This result may be out of date if a
                        refresh has failed.
                      </p>
                    </div>
                  ) : activeCandidates ? (
                    <>
                      {candidateLoading ? (
  <Loader variant="inline" label="Refreshing candidates..." />
) : null}
                      <div className="gm-live-grid">
                        {activeCandidates.candidates.map((candidate) => (
                          <CandidateCard
                            key={candidate.id}
                            candidate={candidate}
                            source={
                              sourceInfo ?? {
                                title: "",
                                sport: null,
                                venue: null,
                                schedule: "",
                                players: null,
                                skill: null,
                                reliability: null,
                              }
                            }
                            sourceReliability={sourceReliability}
                            disabled={anyBusy || candidateLoading || !sourceInfo}
                            onReview={() => openReview(candidate)}
                          />
                        ))}
                      </div>
                    </>
                  ) : null}
                </>
              )}
            </div>

            {/* Offers */}
            <div className="gm-panel" style={{ marginTop: 16 }}>
              <div className="gm-section-head">
                <div>
                  <h4 className="gm-panel-title">Your merger offers</h4>
                  <p className="gm-section-subtitle">
                    Only offers involving matches you organise are returned by
                    the backend. The API does not identify the initiator, so
                    cancellation is offered only for offers created during
                    this page session.
                  </p>
                </div>
              </div>

              {offersError ? (
                <div className="gm-error" role="alert">
                  <p>
                    {offersError}
                    {mergerOffers.length > 0
                      ? " The offers below may be out of date."
                      : ""}
                  </p>
                  <button
                    type="button"
                    className="gm-btn"
                    disabled={offersLoading}
                    onClick={() =>
                      refreshMergerOffers().catch(() => undefined)
                    }
                  >
                    {offersLoading ? (
  <Loader variant="button" label="Refreshing offers..." />
) : (
  "Retry offers"
)}
                  </button>
                </div>
              ) : null}

              {!offersLoaded && !offersError ? (
                <div role="status" aria-live="polite">
                  <span className="gm-live-copy">Loading your offers…</span>
                  <div
                    className="gm-skeleton"
                    style={{ marginTop: 10 }}
                    aria-hidden="true"
                  />
                </div>
              ) : offersLoaded && mergerOffers.length === 0 ? (
                <div className="gm-empty" role="status">
                  <strong>No merger offers yet.</strong>
                  <p>Offers you send or receive will appear here.</p>
                </div>
              ) : null}

              {offersLoading && offersLoaded ? (
  <Loader variant="inline" label="Refreshing offers..." />
) : null}

              {mergerOffers.map((offer) => {
                const view = describeOffer(offer, ownMatchIds);
                const canCancel =
                  view.active && initiatedOfferIds.has(offer.id);
                const offerMatches = Array.isArray(offer.matches)
                  ? offer.matches
                  : [];
                const busyHere = mergerActionId === offer.id;

                return (
                  <article
                    className="gm-notice"
                    key={offer.id}
                    aria-label={`Merger offer: ${view.label}`}
                  >
                    <div className="gm-notice-icon" aria-hidden="true">
                      ↔
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="gm-live-head">
                        <div className="gm-notice-title">
                          {offerMatches.map((m) => m.title).join(" + ") ||
                            "Match merger offer"}
                        </div>
                        <StatusPill tone={view.tone} label={view.label} />
                      </div>

                      {offerMatches.length > 0 ? (
                        <div className="gm-offer-matches">
                          {offerMatches.map((m) => {
                            const info = fromOfferMatch(
                              m,
                              ownedById.get(m.id),
                            );

                            return (
                              <div className="gm-offer-match" key={m.id}>
                                <strong>
                                  {info.title}
                                  {ownMatchIds.has(m.id) ? " (your match)" : ""}
                                </strong>
                                {info.schedule}
                                {info.sport ? (
                                  <>
                                    <br />
                                    {info.sport}
                                  </>
                                ) : null}
                                {info.venue ? (
                                  <>
                                    <br />
                                    {info.venue}
                                  </>
                                ) : null}
                                {info.players ? (
                                  <>
                                    <br />
                                    {info.players}
                                  </>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="gm-notice-copy">
                          Match details were not included for this offer.
                        </div>
                      )}

                      <div className="gm-notice-copy">
                        <strong>Your decision:</strong>{" "}
                        {view.own.length
                          ? view.own
                              .map((d) => decisionLabel(d.decision))
                              .join(", ")
                          : "Not identified from the loaded data"}
                        {" · "}
                        <strong>Other organiser:</strong>{" "}
                        {view.other.length
                          ? view.other
                              .map((d) => decisionLabel(d.decision))
                              .join(", ")
                          : "Not identified from the loaded data"}
                      </div>

                      {offer.state === "accepted_by_one" ? (
                        <div className="gm-notice-copy">
                          One organiser has accepted. The offer is awaiting the
                          second organiser and is not a completed merge.
                        </div>
                      ) : null}

                      {view.actionable ? (
                        <div className="gm-notice-copy">
                          Accepting leaves the offer awaiting the other
                          organiser. If either organiser declines, the merger
                          stops.
                        </div>
                      ) : null}

                      {offer.state === "completed" &&
                      offer.canonicalMatchId ? (
                        <div className="gm-notice-copy">
                          The server reports this merge as complete.{" "}
                          <Link
                            href={`/play/${encodeURIComponent(offer.canonicalMatchId)}`}
                          >
                            View the merged match
                          </Link>
                        </div>
                      ) : null}

                      <ExpiryCountdown
                        expiresAt={offer.expiresAt}
                        active={view.active}
                        onElapsed={handleExpiryElapsed}
                      />

                      <div className="gm-live-actions">
                        <button
                          type="button"
                          className="gm-btn"
                          disabled={offerDetailLoading !== null}
                          onClick={() => void openMergerOffer(offer.id)}
                        >
                          {offerDetailLoading === offer.id ? (
  <Loader variant="button" label="Loading details..." />
) : (
  "View offer details"
)}
                        </button>

                        {view.actionable ? (
                          <>
                            <button
                              type="button"
                              className="gm-btn gm-btn-primary"
                              disabled={anyBusy}
                              onClick={() =>
                                void decideMergerOffer(offer.id, "accept")
                              }
                            >
                              {busyHere ? (
  <Loader variant="button" label="Saving..." />
) : (
  "Accept merge"
)}
                            </button>

                            <button
                              type="button"
                              className="gm-btn gm-btn-danger"
                              disabled={anyBusy}
                              onClick={() => {
                                setMergerActionError("");
                                setConfirm({
                                  kind: "decline",
                                  offerId: offer.id,
                                });
                              }}
                            >
                              Decline
                            </button>
                          </>
                        ) : null}

                        {canCancel ? (
                          <button
                            type="button"
                            className="gm-btn gm-btn-danger"
                            disabled={anyBusy}
                            onClick={() => {
                              setMergerActionError("");
                              setConfirm({
                                kind: "cancel",
                                offerId: offer.id,
                              });
                            }}
                          >
                            Cancel offer
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <section
              className="gm-panel"
              style={{ marginTop: 16 }}
              aria-labelledby="gm-how-title"
            >
              <h4 className="gm-panel-title" id="gm-how-title">
                <span className="gm-panel-icon" aria-hidden="true">
                  ↔
                </span>
                How Group Merger works
              </h4>

              <div className="gm-timeline">
                {HOW_IT_WORKS.map(([title, copy], index) => (
                  <div className="gm-timeline-item" key={title}>
                    <span className="gm-timeline-icon" aria-hidden="true">
                      {index + 1}
                    </span>
                    <div>
                      <div className="gm-timeline-title">{title}</div>
                      <div className="gm-timeline-copy">{copy}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Dialogs */}
            {review ? (
              <Modal
                title="Review merger offer"
                description="Compare both matches before sending. Sending an offer does not merge the matches."
                busy={Boolean(creatingOfferFor)}
                onClose={() => setReview(null)}
                footer={
                  <>
                    <button
                      type="button"
                      className="gm-btn"
                      disabled={Boolean(creatingOfferFor)}
                      onClick={() => setReview(null)}
                    >
                      Back
                    </button>

                    <button
                      type="button"
                      className="gm-btn gm-btn-primary"
                      disabled={Boolean(creatingOfferFor)}
                      onClick={() => void createMergerOffer()}
                    >
                      {creatingOfferFor ? (
  <Loader variant="button" label="Sending offer..." />
) : createError ? (
  "Try sending again"
) : (
  "Send merger offer"
)}
                    </button>
                  </>
                }
              >
                {createError ? (
                  <div className="gm-error" role="alert">
                    {createError}
                  </div>
                ) : null}

                <div className="gm-compare">
                  <SideColumn heading="Your match" info={review.source} />
                  <SideColumn
                    heading="Other match"
                    info={fromSummary(review.candidate)}
                  />
                </div>

                <div className="gm-opportunity-details" style={{ marginTop: 12 }}>
                  <OpportunityDetail
                    label="Distance between matches"
                    value={null}
                    fallback="Not provided by the API"
                  />
                  <OpportunityDetail
                    label="Start-time difference"
                    value={
                      Number.isFinite(review.candidate.timeDifferenceMinutes)
                        ? `${review.candidate.timeDifferenceMinutes} minutes`
                        : null
                    }
                  />
                  <OpportunityDetail
                    label="Combined squad"
                    value={
                      fmt(review.candidate.combinedPlayerCount) !== null &&
                      fmt(review.candidate.combinedCapacity) !== null
                        ? `${review.candidate.combinedPlayerCount}/${review.candidate.combinedCapacity}`
                        : null
                    }
                  />
                  <OpportunityDetail
                    label="Slots left after merge"
                    value={fmt(review.candidate.combinedRemainingSlots)}
                  />
                  <OpportunityDetail
                    label="Skill gap"
                    value={
                      Number.isFinite(review.candidate.skillGap)
                        ? `${review.candidate.skillGap} step${review.candidate.skillGap === 1 ? "" : "s"}`
                        : null
                    }
                  />
                  <OpportunityDetail
                    label="Deposit terms"
                    value={
                      review.candidate.depositTermsDiffer
                        ? "Differ between matches"
                        : "No difference reported"
                    }
                  />
                </div>

                <FitBanner fit={describeFit(review.candidate)} />

                <p className="gm-live-copy">
                  <strong>What happens next:</strong> the other organiser is
                  asked to respond. Nothing merges until both organisers
                  accept; if either declines, or the offer expires, both
                  matches continue as they are. The server rechecks eligibility
                  when you send, and this screen does not move players or change
                  payments.
                </p>
              </Modal>
            ) : null}

            {confirm ? (
              <Modal
                title={
                  confirm.kind === "decline"
                    ? "Decline this merger?"
                    : "Cancel your offer?"
                }
                description={
                  confirm.kind === "decline"
                    ? "Declining stops the merger. Both matches continue independently."
                    : "Cancelling withdraws your offer. Both matches continue independently."
                }
                busy={mergerActionId === confirm.offerId}
                onClose={() => setConfirm(null)}
                footer={
                  <>
                    <button
                      type="button"
                      className="gm-btn"
                      disabled={mergerActionId === confirm.offerId}
                      onClick={() => setConfirm(null)}
                    >
                      {confirm.kind === "decline"
                        ? "Keep offer"
                        : "Keep my offer"}
                    </button>

                    <button
                      type="button"
                      className="gm-btn gm-btn-danger"
                      disabled={anyBusy}
                      onClick={() =>
                        void (confirm.kind === "decline"
                          ? decideMergerOffer(confirm.offerId, "decline")
                          : cancelMergerOffer(confirm.offerId))
                      }
                    >
                      {mergerActionId === confirm.offerId ? (
  <Loader variant="button" label="Saving..." />
) : confirm.kind === "decline" ? (
  "Decline merger"
) : (
  "Cancel offer"
)}
                    </button>
                  </>
                }
              >
                {mergerActionError ? (
                  <div className="gm-error" role="alert">
                    {mergerActionError}
                  </div>
                ) : null}

                <p className="gm-live-copy" style={{ marginTop: 0 }}>
                  {confirmOffer?.matches?.map((m) => m.title).join(" + ") ||
                    "Match merger offer"}
                </p>

                <p className="gm-live-copy">
                  The change is only shown as done after the server confirms it.
                </p>
              </Modal>
            ) : null}

            {offerDetailLoading && !selectedOffer ? (
              <div className="gm-live-copy" role="status">
                Loading offer details…
              </div>
            ) : null}

            {selectedOffer ? (
              <Modal
                title={`Offer details · ${describeOffer(selectedOffer, ownMatchIds).label}`}
                description="Both matches, each organiser's decision and the server-provided expiry."
                onClose={() => setSelectedOffer(null)}
                footer={
                  <button
                    type="button"
                    className="gm-btn"
                    onClick={() => setSelectedOffer(null)}
                  >
                    Close
                  </button>
                }
              >
                {(() => {
                  const view = describeOffer(selectedOffer, ownMatchIds);
                  const matches = Array.isArray(selectedOffer.matches)
                    ? selectedOffer.matches
                    : [];

                  const titleFor = (id: string) =>
                    matches.find((m) => m.id === id)?.title || `match ${id}`;

                  return (
                    <>
                      {matches.length > 0 ? (
                        <div className="gm-compare">
                          {matches.map((m) => (
                            <SideColumn
                              key={m.id}
                              heading={
                                ownMatchIds.has(m.id)
                                  ? "Your match"
                                  : "Other match"
                              }
                              info={fromOfferMatch(m, ownedById.get(m.id))}
                            />
                          ))}
                        </div>
                      ) : (
                        <p className="gm-live-copy">
                          Match details are not available for this offer.
                        </p>
                      )}

                      <h5
                        className="gm-live-detail-title"
                        style={{ marginTop: 16 }}
                      >
                        Independent organiser decisions
                      </h5>

                      {selectedOffer.decisions?.length ? (
                        <ul
                          className="gm-decisions"
                          aria-label="Independent organiser decisions"
                        >
                          {selectedOffer.decisions.map((d) => (
                            <li key={d.matchId}>
                              <strong>
                                {ownMatchIds.has(d.matchId)
                                  ? "You"
                                  : "Other organiser"}
                              </strong>{" "}
                              ({titleFor(d.matchId)}):{" "}
                              {decisionLabel(d.decision)}
                              {d.decidedAt
                                ? ` · ${formatCreatedAt(d.decidedAt)}`
                                : ""}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="gm-live-copy">
                          Decision details are not available.
                        </p>
                      )}

                      <div style={{ marginTop: 12 }}>
                        <ExpiryCountdown
                          expiresAt={selectedOffer.expiresAt}
                          active={view.active}
                          onElapsed={handleExpiryElapsed}
                        />
                      </div>

                      <p className="gm-live-copy">
                        Created at: not provided by the API · Offer ID:{" "}
                        {selectedOffer.id}
                      </p>

                      {selectedOffer.canonicalMatchId ? (
                        <p className="gm-live-copy">
                          Canonical match created:{" "}
                          <Link
                            href={`/play/${encodeURIComponent(selectedOffer.canonicalMatchId)}`}
                          >
                            View match
                          </Link>
                        </p>
                      ) : null}

                      {initiatedOfferIds.has(selectedOffer.id) && view.active ? (
                        <p className="gm-live-copy">
                          You initiated this offer in this page session.
                        </p>
                      ) : null}
                    </>
                  );
                })()}
              </Modal>
            ) : null}
          </section>
        )}

        {authChecked && authRequired && (
          <div className="gm-empty">
            <h3 className="gm-section-title">Sign in to use Group Merger</h3>
            <p className="gm-section-subtitle">
              Sign in to find merger candidates and manage your merger offers.
            </p>

            <div style={{ marginTop: 16 }}>
              <Link href="/signin" className="gm-btn gm-btn-primary">
                Sign in to PACEE
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
