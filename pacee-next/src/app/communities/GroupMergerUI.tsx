"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { fetchMyGroups, type Group } from "@/lib/profile";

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
  creator: {
    id?: string;
    name?: string | null;
    displayName?: string | null;
  };
  groupName?: string | null;
  groupMemberCount?: number;
};

type MergeRequest = {
  id: string;
  matchId: string;
  requesterId: string;
  requesterName: string | null;
  conversationId: string | null;
  groupName: string;
  groupMemberCount: number;
  status: string;
  message: string | null;
  createdAt: string;
  canRespond: boolean;
};

type FeedResponse = {
  matches: Match[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

type CreatedMatchesResponse = {
  matches: Match[];
};

type MergeRequestsResponse = {
  mergeRequests: MergeRequest[];
};

type MergeRequestActionResponse = {
  mergeRequest: MergeRequest & {
    addedMembers?: number;
    matchFull?: boolean;
  };
};

type JoinRequestsResponse = {
  joinRequests?: Array<{
    matchId?: string;
    match?: {
      id?: string;
    };
  }>;
};

type MatchDetailsResponse = Match | { match?: Match };

type RequestEntry = {
  match: Match;
  request: MergeRequest;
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

type MergerCandidateResponse = {
  sourceMatch: MergerMatchSummary;
  candidates: MergerCandidate[];
  pagination: { page: number; limit: number; total: number; hasMore: boolean };
};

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

type MergerOffer = {
  id: string;
  state: MergerOfferState;
  expiresAt: string | null;
  canonicalMatchId: string | null;
  matches?: Array<{
    id: string;
    title: string;
    startDate: string;
    startTime: string;
  }>;
  decisions?: MergerDecision[];
};

type MergerOffersResponse = {
  offers: MergerOffer[];
  pagination: { page: number; limit: number; total: number; hasMore: boolean };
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

type DemoStatus = "pending" | "accepted" | "declined" | "expired" | "completed";

type DemoMatch = {
  name: string;
  venue: string;
  scheduledTime: string;
  sortTime: number;
  currentPlayers: number;
  targetCapacity: number;
  skillLevel: string;
  reliability: number;
};

type DemoOpportunity = {
  id: string;
  sport: string;
  matchA: DemoMatch;
  matchB: DemoMatch;
  approximateDistanceKm: number | null;
  coordinatesValidated: boolean;
  timeDifferenceMinutes: number;
  combinedReliability: number;
  skillCompatibility: string;
  paymentsClear: boolean;
  initialStatus: DemoStatus;
  explanation: string;
};

const DEMO_OPPORTUNITIES: DemoOpportunity[] = [
  {
    id: "football-pending",
    sport: "Football",
    matchA: {
      name: "Pune Falcons vs Riverside FC",
      venue: "Wakad Sports Arena",
      scheduledTime: "22 Oct · 6:00 PM",
      sortTime: 1,
      currentPlayers: 8,
      targetCapacity: 14,
      skillLevel: "Intermediate",
      reliability: 91,
    },
    matchB: {
      name: "Westside United Pickup",
      venue: "Wakad Sports Arena · Field 2",
      scheduledTime: "22 Oct · 6:30 PM",
      sortTime: 2,
      currentPlayers: 6,
      targetCapacity: 14,
      skillLevel: "Intermediate",
      reliability: 87,
    },
    approximateDistanceKm: 0.6,
    coordinatesValidated: true,
    timeDifferenceMinutes: 30,
    combinedReliability: 89,
    skillCompatibility: "No illustrative skill gap",
    paymentsClear: true,
    initialStatus: "pending",
    explanation: "The illustrative venues are within 1 km, start times are close, and the combined squad reaches the retained match's capacity.",
  },
  {
    id: "badminton-blocked",
    sport: "Badminton",
    matchA: {
      name: "Court Crew Evening Doubles",
      venue: "Central Badminton Club",
      scheduledTime: "23 Oct · 7:00 PM",
      sortTime: 1,
      currentPlayers: 4,
      targetCapacity: 8,
      skillLevel: "Beginner",
      reliability: 82,
    },
    matchB: {
      name: "Shuttle Squad",
      venue: "Riverside Sports Hall",
      scheduledTime: "23 Oct · 7:45 PM",
      sortTime: 2,
      currentPlayers: 4,
      targetCapacity: 8,
      skillLevel: "Advanced",
      reliability: 76,
    },
    approximateDistanceKm: 0.8,
    coordinatesValidated: false,
    timeDifferenceMinutes: 45,
    combinedReliability: 79,
    skillCompatibility: "Illustrative skill gap: Beginner to Advanced",
    paymentsClear: false,
    initialStatus: "pending",
    explanation: "This preview is blocked because the coordinates are unverified and it includes an unresolved payment conflict.",
  },
  {
    id: "basketball-accepted",
    sport: "Basketball",
    matchA: {
      name: "Downtown Hoopers",
      venue: "City Courts",
      scheduledTime: "24 Oct · 5:00 PM",
      sortTime: 1,
      currentPlayers: 5,
      targetCapacity: 12,
      skillLevel: "Intermediate",
      reliability: 88,
    },
    matchB: {
      name: "North Court Run",
      venue: "City Courts · Court B",
      scheduledTime: "24 Oct · 5:20 PM",
      sortTime: 2,
      currentPlayers: 5,
      targetCapacity: 12,
      skillLevel: "Intermediate",
      reliability: 84,
    },
    approximateDistanceKm: 0.4,
    coordinatesValidated: true,
    timeDifferenceMinutes: 20,
    combinedReliability: 86,
    skillCompatibility: "No illustrative skill gap",
    paymentsClear: true,
    initialStatus: "accepted",
    explanation: "This is a read-only example of an accepted preview state; no real merge took place.",
  },
  {
    id: "cricket-declined",
    sport: "Cricket",
    matchA: {
      name: "Crease Club Weekend Match",
      venue: "Greenfield Nets",
      scheduledTime: "25 Oct · 8:00 AM",
      sortTime: 1,
      currentPlayers: 7,
      targetCapacity: 16,
      skillLevel: "Intermediate",
      reliability: 90,
    },
    matchB: {
      name: "Sunday Boundary XI",
      venue: "Greenfield Nets · Oval 2",
      scheduledTime: "25 Oct · 8:40 AM",
      sortTime: 2,
      currentPlayers: 6,
      targetCapacity: 16,
      skillLevel: "Advanced",
      reliability: 86,
    },
    approximateDistanceKm: 0.9,
    coordinatesValidated: true,
    timeDifferenceMinutes: 40,
    combinedReliability: 88,
    skillCompatibility: "Illustrative skill gap: Intermediate to Advanced",
    paymentsClear: true,
    initialStatus: "declined",
    explanation: "This is a read-only example of a declined preview state; both matches remain untouched.",
  },
  {
    id: "volleyball-expired",
    sport: "Volleyball",
    matchA: {
      name: "Net Setters",
      venue: "Eastside Recreation Centre",
      scheduledTime: "26 Oct · 6:00 PM",
      sortTime: 1,
      currentPlayers: 6,
      targetCapacity: 12,
      skillLevel: "Intermediate",
      reliability: 85,
    },
    matchB: {
      name: "Block Party",
      venue: "Eastside Recreation Centre · Court 2",
      scheduledTime: "26 Oct · 6:50 PM",
      sortTime: 2,
      currentPlayers: 4,
      targetCapacity: 12,
      skillLevel: "Intermediate",
      reliability: 81,
    },
    approximateDistanceKm: 0.3,
    coordinatesValidated: true,
    timeDifferenceMinutes: 50,
    combinedReliability: 83,
    skillCompatibility: "No illustrative skill gap",
    paymentsClear: true,
    initialStatus: "expired",
    explanation: "This is a read-only example of an expired preview state; no server countdown or expiry enforcement is involved.",
  },
  {
    id: "tennis-completed",
    sport: "Tennis",
    matchA: {
      name: "Baseline Rally",
      venue: "Lakeside Tennis Club",
      scheduledTime: "27 Oct · 7:00 AM",
      sortTime: 1,
      currentPlayers: 2,
      targetCapacity: 4,
      skillLevel: "Intermediate",
      reliability: 93,
    },
    matchB: {
      name: "Morning Court Pair",
      venue: "Lakeside Tennis Club · Court 3",
      scheduledTime: "27 Oct · 7:30 AM",
      sortTime: 2,
      currentPlayers: 2,
      targetCapacity: 4,
      skillLevel: "Intermediate",
      reliability: 89,
    },
    approximateDistanceKm: 0.2,
    coordinatesValidated: true,
    timeDifferenceMinutes: 30,
    combinedReliability: 91,
    skillCompatibility: "No illustrative skill gap",
    paymentsClear: true,
    initialStatus: "completed",
    explanation: "This is a read-only completed-state example. It does not mean a match was merged or players were transferred.",
  },
];

const PAGE_SIZE = 10;
const MAX_CAPACITY_INDICATORS = 20;

function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function getMergerErrorMessage(error: unknown, action: string): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your session expired. Sign in again, then refresh Group Merger.";
    if (error.status === 403) return "Only an organiser of one of these matches can perform this action.";
    if (error.status === 404) return "This match or offer is no longer available. Refresh to load the latest state.";
    if (error.status === 409) return "The offer or match changed before this action completed. Refresh the latest state before trying again.";
    if (error.status === 408 || error.status === 0) return `${action} could not be confirmed because the request timed out or the API is unreachable. Refresh before retrying.`;
  }

  return `${action} failed. ${getErrorMessage(error)}`;
}

function formatMergerState(state: string): string {
  return state.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getExpiryEstimate(expiresAt: string | null, now: number): string | null {
  if (!expiresAt) return null;
  const expiresAtMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresAtMs)) return null;
  const remainingSeconds = Math.max(0, Math.ceil((expiresAtMs - now) / 1000));
  if (remainingSeconds === 0) return "Expiry time passed; refresh to confirm the server state.";
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  return `Estimated time remaining: ${minutes}:${String(seconds).padStart(2, "0")} (server expiry is authoritative)`;
}

function formatMergerVenue(match: MergerMatchSummary): string {
  const venue = [match.venue?.name, match.venue?.city].filter(Boolean).join(" · ");
  return venue || match.locationText || "Venue details unavailable";
}

async function fetchMergerOffers(token: string): Promise<MergerOffer[]> {
  const offers: MergerOffer[] = [];
  let page = 1;
  let hasMore = true;
  while (hasMore) {
    const result = await api<MergerOffersResponse>(
      `/api/v1/match-merge-offers?page=${page}&limit=50`,
      { token },
    );
    const pageOffers = Array.isArray(result.offers) ? result.offers : [];
    offers.push(...pageOffers);
    hasMore = Boolean(result.pagination?.hasMore && pageOffers.length > 0);
    page += 1;
  }
  return offers;
}

async function fetchMergerCandidates(token: string, matchId: string): Promise<MergerCandidateResponse> {
  const candidates: MergerCandidate[] = [];
  let sourceMatch: MergerMatchSummary | null = null;
  let page = 1;
  let hasMore = true;
  let pagination: MergerCandidateResponse["pagination"] = {
    page: 1,
    limit: 50,
    total: 0,
    hasMore: false,
  };
  while (hasMore) {
    const result = await api<MergerCandidateResponse>(
      `/api/v1/match-merge-offers/candidates/${encodeURIComponent(matchId)}?page=${page}&limit=50`,
      { token },
    );
    sourceMatch ??= result.sourceMatch;
    const pageCandidates = Array.isArray(result.candidates) ? result.candidates : [];
    candidates.push(...pageCandidates);
    pagination = result.pagination;
    hasMore = Boolean(result.pagination?.hasMore && pageCandidates.length > 0);
    page += 1;
  }
  return { sourceMatch: sourceMatch as MergerMatchSummary, candidates, pagination };
}

function getValidPlayerCount(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return null;
  }

  return value;
}

function formatDateTime(date: string, time: string): string {
  if (!date) return "Date not specified";

  const value = `${date}T${time || "00:00"}`;
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return [date, time].filter(Boolean).join(" · ") || "Time not specified";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function formatMatchTimeWindow(match: Match): string {
  const start = formatDateTime(match.matchDate, match.startTime);

  const endDate =
    match.matchDate && match.endTime
      ? new Date(`${match.matchDate}T${match.endTime}`)
      : null;

  const validEnd = Boolean(endDate && !Number.isNaN(endDate.getTime()));

  const end = validEnd
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      }).format(endDate!)
    : "End time unavailable";

  return `${start} – ${end}${
    match.timeFlexible ? " · Flexible timing" : ""
  }`;
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getMatchStatus(match: Match): string {
  return (match.status || "unknown").toLowerCase();
}

/**
 * Returns false when the match has no usable date/time information.
 * This avoids treating an undated match as a confirmed active opportunity.
 *
 * If an end time is earlier than the start time, the match is treated as
 * crossing midnight.
 */
function isCurrentOrUpcomingMatch(match: Match): boolean {
  if (!match.matchDate || !match.startTime) return false;

  const start = new Date(`${match.matchDate}T${match.startTime}`);

  if (Number.isNaN(start.getTime())) return false;

  let end: Date;

  if (match.endTime) {
    end = new Date(`${match.matchDate}T${match.endTime}`);

    if (Number.isNaN(end.getTime())) {
      end = start;
    } else if (end.getTime() < start.getTime()) {
      end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
    }
  } else {
    end = start;
  }

  return end.getTime() > Date.now();
}

function getCapacity(match: Match) {
  const current = getValidPlayerCount(match.currentPlayers);
  const capacity = getValidPlayerCount(match.maxPlayers);

  if (current === null || capacity === null || capacity === 0) {
    return {
      current,
      capacity,
      remaining: null as number | null,
      valid: false,
    };
  }

  return {
    current,
    capacity,
    remaining: Math.max(0, capacity - current),
    valid: current <= capacity,
  };
}

function isOpenMatch(match: Match): boolean {
  const capacity = getCapacity(match);

  return (
    isCurrentOrUpcomingMatch(match) &&
    getMatchStatus(match) === "open" &&
    capacity.valid &&
    capacity.remaining !== null &&
    capacity.remaining > 0
  );
}

function getOpenSlots(match: Match): number {
  return getCapacity(match).remaining ?? 0;
}

function StatusPill({ status }: { status: string }) {
  const normalized = (status || "unknown").toLowerCase();

  const knownLabels: Record<string, string> = {
    pending: "Awaiting response",
    accepted: "Accepted",
    declined: "Declined",
    completed: "Completed",
    cancelled: "Cancelled",
    canceled: "Cancelled",
    open: "Open",
    full: "Full",
  };

  return (
    <span className={`gm-status gm-status--${normalized}`}>
      <span className="gm-status-dot" />
      {knownLabels[normalized] ||
        normalized.replace(/[_-]+/g, " ") ||
        "Unknown"}
    </span>
  );
}

function OpportunityDetail({
  label,
  value,
  unavailable = false,
}: {
  label: string;
  value: string;
  unavailable?: boolean;
}) {
  return (
    <div className="gm-opportunity-detail">
      <div className="gm-opportunity-label">{label}</div>
      <div
        className={`gm-opportunity-value${
          unavailable ? " gm-opportunity-unavailable" : ""
        }`}
      >
        {value}
      </div>
    </div>
  );
}

export default function GroupMergerUI() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [ownedMatches, setOwnedMatches] = useState<Match[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [requests, setRequests] = useState<RequestEntry[]>([]);

  const [filter, setFilter] = useState<"all" | "open">("all");
  const [search, setSearch] = useState("");
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submittingMatchId, setSubmittingMatchId] = useState<string | null>(
    null
  );
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const [token, setToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [requestSuccess, setRequestSuccess] = useState("");
  const [requestListError, setRequestListError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [demoStatuses, setDemoStatuses] = useState<Record<string, DemoStatus>>({});
  const [demoNotice, setDemoNotice] = useState("");

  const [selectedMergerMatchId, setSelectedMergerMatchId] = useState("");
  const [mergerSourceSummary, setMergerSourceSummary] = useState<MergerMatchSummary | null>(null);
  const [mergerCandidates, setMergerCandidates] = useState<MergerCandidate[]>([]);
  const [candidateLoading, setCandidateLoading] = useState(true);
  const [candidateError, setCandidateError] = useState("");
  const [candidateRetry, setCandidateRetry] = useState(0);
  const [creatingOfferFor, setCreatingOfferFor] = useState<string | null>(null);
  const [mergerOffers, setMergerOffers] = useState<MergerOffer[]>([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [offersError, setOffersError] = useState("");
  const [selectedOffer, setSelectedOffer] = useState<MergerOffer | null>(null);
  const [offerDetailLoading, setOfferDetailLoading] = useState(false);
  const [mergerActionId, setMergerActionId] = useState<string | null>(null);
  const [mergerNotice, setMergerNotice] = useState("");
  const [mergerActionError, setMergerActionError] = useState("");
  const [initiatedOfferIds, setInitiatedOfferIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [clockNow, setClockNow] = useState(() => Date.now());

  const [matchSourceNotice, setMatchSourceNotice] = useState("");

  const loadData = useCallback(
    async (isRefresh = false, currentToken?: string) => {
      const authToken = currentToken || token;

      if (!authToken) {
        setLoading(false);
        setAuthRequired(true);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setOffersLoading(true);

      setLoadError("");
      setRequestListError("");
      setRequestError("");
      setMatchSourceNotice("");

      try {
        const [feedOutcome, createdOutcome, groupsOutcome, offersOutcome] =
          await Promise.allSettled([
            api<FeedResponse>(
              `/api/v1/matches/feed?page=1&limit=${PAGE_SIZE}`,
              { token: authToken }
            ),
            api<CreatedMatchesResponse>("/api/v1/matches/my/created", {
              token: authToken,
            }),
            fetchMyGroups(authToken),
            fetchMergerOffers(authToken),
          ]);

        const firstFeedResult: FeedResponse =
          feedOutcome.status === "fulfilled"
            ? feedOutcome.value
            : ({} as FeedResponse);

        const createdResult: CreatedMatchesResponse =
          createdOutcome.status === "fulfilled"
            ? createdOutcome.value
            : ({} as CreatedMatchesResponse);

        const groupsResult: { groups: Group[] } =
          groupsOutcome.status === "fulfilled"
            ? groupsOutcome.value
            : ({} as { groups: Group[] });

        if (offersOutcome.status === "fulfilled") {
          setMergerOffers(offersOutcome.value);
          setOffersError("");
        } else {
          setOffersError(getMergerErrorMessage(offersOutcome.reason, "Loading merger offers"));
        }

        const initialErrors: string[] = [];

        if (feedOutcome.status === "rejected") {
          initialErrors.push("Available matches could not be loaded.");
        }
        if (createdOutcome.status === "rejected") {
          initialErrors.push("Your created matches could not be loaded.");
        }
        if (groupsOutcome.status === "rejected") {
          initialErrors.push("Your groups could not be loaded.");
        }

        setLoadError(initialErrors.join(" "));

        /*
         * Read every page provided by the existing feed API and deduplicate
         * results by ID.
         */
        const allFeedMatches: Match[] = [];
        const seenMatchIds = new Set<string>();

        const appendUniqueMatches = (pageMatches: Match[]) => {
          for (const match of pageMatches) {
            if (!match?.id || seenMatchIds.has(match.id)) continue;

            seenMatchIds.add(match.id);
            allFeedMatches.push(match);
          }
        };

        appendUniqueMatches(
          Array.isArray(firstFeedResult.matches)
            ? firstFeedResult.matches
            : []
        );

        let currentPage = 1;
        let hasMorePages = Boolean(firstFeedResult.pagination?.hasMore);

        while (hasMorePages) {
          const nextPage = currentPage + 1;

          try {
            const nextResult = await api<FeedResponse>(
              `/api/v1/matches/feed?page=${nextPage}&limit=${PAGE_SIZE}`,
              { token: authToken }
            );

            const nextMatches = Array.isArray(nextResult.matches)
              ? nextResult.matches
              : [];

            const countBeforeAppend = allFeedMatches.length;
            appendUniqueMatches(nextMatches);

            if (
              nextMatches.length === 0 ||
              allFeedMatches.length === countBeforeAppend
            ) {
              break;
            }

            currentPage = nextPage;
            hasMorePages = Boolean(nextResult.pagination?.hasMore);
          } catch {
            setLoadError((previous) =>
              [
                previous,
                "Some match-feed pages could not be loaded. Refresh to try again.",
              ]
                .filter(Boolean)
                .join(" ")
            );
            break;
          }
        }

        /*
         * Do not display expired feed records as available opportunities.
         * If the feed has no current/upcoming matches, try the existing
         * join-requests endpoint to discover match IDs known to this user.
         *
         * This is a limited fallback, not a replacement for the general feed.
         */
        let currentMatches = allFeedMatches.filter(
          isCurrentOrUpcomingMatch
        );

        let usedJoinRequestFallback = false;

        if (currentMatches.length === 0) {
          usedJoinRequestFallback = true;

          try {
            const joinRequestResult = await api<JoinRequestsResponse>(
              "/api/v1/matches/my/join-requests",
              { token: authToken }
            );

            const joinRequests = Array.isArray(
              joinRequestResult.joinRequests
            )
              ? joinRequestResult.joinRequests
              : [];

            const referencedMatchIds = Array.from(
              new Set(
                joinRequests
                  .map((entry) => entry.matchId || entry.match?.id || "")
                  .filter((id): id is string => Boolean(id))
              )
            );

            /*
             * The nested match in a join-request response may contain only
             * summary fields. Fetch the existing match-detail endpoint so
             * capacity, status, and dates are based on full match data.
             */
            const detailResults = await Promise.all(
              referencedMatchIds.map(async (matchId) => {
                try {
                  const detailResult = await api<MatchDetailsResponse>(
                    `/api/v1/matches/${encodeURIComponent(matchId)}`,
                    { token: authToken }
                  );

                  const resultRecord = detailResult as Match & {
                    match?: Match;
                  };

                  const fullMatch = resultRecord?.match ?? resultRecord;

                  if (
                    !fullMatch ||
                    typeof fullMatch.id !== "string" ||
                    fullMatch.id !== matchId
                  ) {
                    return null;
                  }

                  return fullMatch;
                } catch {
                  return null;
                }
              })
            );

            const uniqueFallbackMatches = new Map<string, Match>();

            for (const match of detailResults) {
              if (!match?.id) continue;
              if (!isCurrentOrUpcomingMatch(match)) continue;

              uniqueFallbackMatches.set(match.id, match);
            }

            currentMatches = Array.from(uniqueFallbackMatches.values());

            if (currentMatches.length > 0) {
              setMatchSourceNotice(
                "The general match feed returned no current or upcoming matches. These matches were recovered from your join-request history and reloaded from the match-detail API. This fallback cannot discover every public match."
              );
            } else if (referencedMatchIds.length > 0) {
              setMatchSourceNotice(
                "The general feed had no current or upcoming matches. Matches referenced in your join-request history were checked, but none could be confirmed as current or upcoming."
              );
            } else {
              setMatchSourceNotice(
                "The general feed returned no current or upcoming matches, and your join-request history did not contain any match IDs to check. A working general feed is needed to discover other matches."
              );
            }
          } catch {
            currentMatches = [];

            setMatchSourceNotice(
              "The general feed returned no current or upcoming matches, and the join-request fallback could not be loaded. Refresh to try again."
            );
          }
        }

        const ownedMatches = Array.isArray(createdResult.matches)
          ? createdResult.matches
          : [];

        const myGroups = Array.isArray(groupsResult.groups)
          ? groupsResult.groups
          : [];

        setMatches(currentMatches);
        setOwnedMatches(ownedMatches);
        setSelectedMergerMatchId((current) =>
          ownedMatches.some((match) => match.id === current)
            ? current
            : ownedMatches[0]?.id || "",
        );
        setGroups(myGroups);

        const requestResults = await Promise.all(
          ownedMatches.map(async (match) => {
            try {
              const result = await api<MergeRequestsResponse>(
                `/api/v1/matches/${encodeURIComponent(match.id)}/merge-requests`,
                { token: authToken }
              );

              return {
                match,
                requests: Array.isArray(result.mergeRequests)
                  ? result.mergeRequests
                  : [],
                error: "",
              };
            } catch {
              return {
                match,
                requests: [] as MergeRequest[],
                error: "Unable to load requests for one or more matches.",
              };
            }
          })
        );

        const entries: RequestEntry[] = [];

        for (const result of requestResults) {
          for (const request of result.requests) {
            entries.push({ match: result.match, request });
          }
        }

        entries.sort((a, b) => {
          const aTime = new Date(a.request.createdAt).getTime();
          const bTime = new Date(b.request.createdAt).getTime();

          return (
            (Number.isNaN(bTime) ? 0 : bTime) -
            (Number.isNaN(aTime) ? 0 : aTime)
          );
        });

        setRequests(entries);

        if (requestResults.some((result) => result.error)) {
          setRequestListError(
            "Some incoming merge requests could not be loaded. Refresh to try again."
          );
        }

        /*
         * Keep the source message only when the fallback was necessary.
         * The variable also makes the feed-vs-fallback behavior explicit.
         */
        if (!usedJoinRequestFallback) {
          setMatchSourceNotice("");
        }

        setAuthRequired(false);
      } catch (error) {
        setLoadError(getErrorMessage(error));
      } finally {
        setLoading(false);
        setRefreshing(false);
        setOffersLoading(false);
      }
    },
    [token]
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

        setToken(authToken);
        await loadData(false, authToken);
      } catch (error) {
        if (cancelled) return;

        setAuthChecked(true);
        setLoading(false);
        setLoadError(getErrorMessage(error));
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [loadData]);

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!token || !selectedMergerMatchId || authRequired) {
      return;
    }

    void fetchMergerCandidates(token, selectedMergerMatchId)
      .then((result) => {
        if (!cancelled) {
          setMergerSourceSummary(result.sourceMatch ?? null);
          setMergerCandidates(Array.isArray(result.candidates) ? result.candidates : []);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setMergerSourceSummary(null);
          setMergerCandidates([]);
          setCandidateError(getMergerErrorMessage(error, "Loading match candidates"));
        }
      })
      .finally(() => {
        if (!cancelled) setCandidateLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, selectedMergerMatchId, candidateRetry, authRequired]);

  async function refreshMergerOffers(currentToken = token): Promise<MergerOffer[]> {
    if (!currentToken) throw new Error("Sign in to load match merger offers.");
    setOffersLoading(true);
    setOffersError("");
    try {
      const nextOffers = await fetchMergerOffers(currentToken);
      setMergerOffers(nextOffers);
      return nextOffers;
    } catch (error) {
      setOffersError(getMergerErrorMessage(error, "Loading merger offers"));
      throw error;
    } finally {
      setOffersLoading(false);
    }
  }

  async function openMergerOffer(offerId: string) {
    if (offerDetailLoading) return;
    setOfferDetailLoading(true);
    setMergerActionError("");
    try {
      const authToken = (await getAuthToken()) || token;
      if (!authToken) throw new ApiError("Sign in to view this offer.", 401);
      const result = await api<MergerOfferResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}`,
        { token: authToken },
      );
      setSelectedOffer(result.offer);
    } catch (error) {
      setMergerActionError(getMergerErrorMessage(error, "Loading offer details"));
    } finally {
      setOfferDetailLoading(false);
    }
  }

  async function createMergerOffer(candidate: MergerCandidate) {
    if (!selectedMergerMatchId || creatingOfferFor || !token) return;
    setCreatingOfferFor(candidate.id);
    setMergerActionError("");
    setMergerNotice("");
    try {
      const authToken = (await getAuthToken()) || token;
      if (!authToken) throw new ApiError("Sign in to create an offer.", 401);
      const result = await api<MergerOfferResponse>("/api/v1/match-merge-offers", {
        method: "POST",
        token: authToken,
        body: {
          matchId: selectedMergerMatchId,
          counterpartMatchId: candidate.id,
          idempotencyKey: globalThis.crypto.randomUUID(),
        },
      });
      setInitiatedOfferIds((current) => new Set(current).add(result.offer.id));
      setMergerNotice("Offer sent. Both organisers must decide before the backend can complete a merge.");
      setSelectedOffer(result.offer);
      setCandidateRetry((current) => current + 1);
      try {
        await refreshMergerOffers(authToken);
      } catch {
        // The create succeeded; the separate offer-list error remains visible.
      }
    } catch (error) {
      setMergerActionError(getMergerErrorMessage(error, "Creating the offer"));
      setCandidateRetry((current) => current + 1);
      try {
        const authToken = (await getAuthToken()) || token;
        if (authToken) await refreshMergerOffers(authToken);
      } catch {
        // Preserve the original action error and the refresh error separately.
      }
    } finally {
      setCreatingOfferFor(null);
    }
  }

  async function decideMergerOffer(offerId: string, action: "accept" | "decline") {
    if (mergerActionId) return;
    setMergerActionId(offerId);
    setMergerActionError("");
    setMergerNotice("");
    try {
      const authToken = (await getAuthToken()) || token;
      if (!authToken) throw new ApiError("Sign in to respond to this offer.", 401);
      const result = await api<MergerDecisionResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}/decision`,
        { method: "POST", token: authToken, body: { action } },
      );
      const state = result.offer?.state;
      setMergerNotice(
        state === "completed"
          ? "Both organisers accepted. The backend completed the match merge."
          : state === "declined"
            ? "Offer declined. Neither source match was merged."
            : state === "expired"
              ? "The offer expired before both organisers accepted."
              : state === "invalidated"
                ? "A source match changed and the offer is no longer eligible."
                : `Your decision was recorded. Offer status: ${formatMergerState(state || "unknown")}.`,
      );
      const updatedOffers = await refreshMergerOffers(authToken);
      if (selectedOffer?.id === offerId) {
        const refreshed = await api<MergerOfferResponse>(
          `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}`,
          { token: authToken },
        );
        setSelectedOffer(refreshed.offer);
      } else if (!updatedOffers.some((offer) => offer.id === offerId)) {
        setSelectedOffer(null);
      }
    } catch (error) {
      setMergerActionError(getMergerErrorMessage(error, "Saving your decision"));
      try {
        const authToken = (await getAuthToken()) || token;
        if (authToken) await refreshMergerOffers(authToken);
      } catch {
        // Keep the action error and separate list refresh error visible.
      }
    } finally {
      setMergerActionId(null);
    }
  }

  async function cancelMergerOffer(offerId: string) {
    if (mergerActionId || !initiatedOfferIds.has(offerId)) return;
    setMergerActionId(offerId);
    setMergerActionError("");
    setMergerNotice("");
    try {
      const authToken = (await getAuthToken()) || token;
      if (!authToken) throw new ApiError("Sign in to cancel this offer.", 401);
      const result = await api<MergerOfferResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}/cancel`,
        { method: "POST", token: authToken },
      );
      setMergerNotice(`Offer status: ${formatMergerState(result.offer.state)}.`);
      setSelectedOffer(result.offer);
      await refreshMergerOffers(authToken);
    } catch (error) {
      setMergerActionError(getMergerErrorMessage(error, "Cancelling the offer"));
      try {
        const authToken = (await getAuthToken()) || token;
        if (authToken) await refreshMergerOffers(authToken);
      } catch {
        // Keep both action and refresh failures visible.
      }
    } finally {
      setMergerActionId(null);
    }
  }

  const incomingRequests = useMemo(
    () =>
      requests.filter(
        ({ request }) =>
          request.status.toLowerCase() === "pending" && request.canRespond
      ),
    [requests]
  );

  const ownMatchIds = useMemo(
    () => new Set(ownedMatches.map((match) => match.id)),
    [ownedMatches],
  );

  const visibleMatches = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return matches.filter((match) => {
      if (!isCurrentOrUpcomingMatch(match)) return false;
      if (filter === "open" && !isOpenMatch(match)) return false;

      if (!normalizedSearch) return true;

      return [
        match.title,
        match.sport,
        match.locationText,
        match.groupName || "",
      ].some((value) => value.toLowerCase().includes(normalizedSearch));
    });
  }, [matches, filter, search]);

  const eligibleGroups = useMemo(
    () => groups.filter((group) => Boolean(group.id)),
    [groups]
  );

  const openMatchCount = useMemo(
    () => matches.filter(isOpenMatch).length,
    [matches]
  );

  function openRequestDialog(match: Match) {
    setSelectedMatch(match);
    setSelectedGroupId(eligibleGroups[0]?.id || "");
    setMessage("");
    setRequestError("");
    setRequestSuccess("");
    setActionNotice("");
  }

  function closeRequestDialog() {
    if (submittingMatchId) return;

    setSelectedMatch(null);
    setRequestError("");
    setRequestSuccess("");
  }

  async function submitMergeRequest() {
    if (!token || !selectedMatch || submittingMatchId) return;

    if (!isOpenMatch(selectedMatch)) {
      setRequestError(
        "This match is no longer current or does not have confirmed open slots. Refresh the list before trying again."
      );
      return;
    }

    if (!selectedGroupId) {
      setRequestError("Select a group before sending a merge request.");
      return;
    }

    setSubmittingMatchId(selectedMatch.id);
    setRequestError("");
    setRequestSuccess("");
    setActionNotice("");

    try {
      await api<{ mergeRequest: MergeRequest }>(
        `/api/v1/matches/${encodeURIComponent(selectedMatch.id)}/merge-requests`,
        {
          method: "POST",
          token,
          body: {
            groupId: selectedGroupId,
            ...(message.trim() ? { message: message.trim() } : {}),
          },
        }
      );

      setRequestSuccess(
        "Your merge request was sent. The match creator must review it. Sending a request does not mean the groups or player records have been merged."
      );

      await loadData(true, token);
    } catch (error) {
      const originalError = getErrorMessage(error);

      try {
        await loadData(true, token);

        setRequestError(
          `We couldn't confirm the submission response. The latest server data has been refreshed. Check request status before retrying. Details: ${originalError}`
        );
      } catch {
        setRequestError(
          `We couldn't confirm whether the request was saved. Refresh and check its status before retrying. Details: ${originalError}`
        );
      }
    } finally {
      setSubmittingMatchId(null);
    }
  }

  async function respondToRequest(
    entry: RequestEntry,
    action: "accept" | "decline"
  ) {
    const { match, request } = entry;

    if (!token || respondingId || request.status.toLowerCase() !== "pending") {
      return;
    }

    setRespondingId(request.id);
    setActionNotice("");
    setRequestListError("");

    try {
      const result = await api<MergeRequestActionResponse>(
        `/api/v1/matches/${encodeURIComponent(match.id)}/merge-requests/${encodeURIComponent(request.id)}`,
        {
          method: "PATCH",
          token,
          body: { action },
        }
      );

      await loadData(true, token);

      if (action === "decline") {
        setActionNotice(
          "The request was declined. The groups remain separate."
        );
      } else {
        const addedMembers = result.mergeRequest?.addedMembers;

        if (typeof addedMembers === "number" && addedMembers > 0) {
          setActionNotice(
            `The request was accepted. The server reports ${addedMembers} member${addedMembers === 1 ? "" : "s"} added to the match.`
          );
        } else {
          setActionNotice(
            "The request was accepted, but the server did not report any members added. Check the match details to confirm its current membership."
          );
        }
      }
    } catch (error) {
      const originalError = getErrorMessage(error);

      try {
        await loadData(true, token);

        setActionNotice(
          `The response could not be confirmed. The latest server state has been refreshed; check the request status before taking further action. Details: ${originalError}`
        );
      } catch {
        setActionNotice(
          `The response could not be confirmed. Refresh the page and check the request status before trying again. Details: ${originalError}`
        );
      }
    } finally {
      setRespondingId(null);
    }
  }

  function recordDemoDecision(
    opportunity: DemoOpportunity,
    decision: "accepted" | "declined",
  ) {
    const status = demoStatuses[opportunity.id] ?? opportunity.initialStatus;
    const eligible =
      opportunity.coordinatesValidated &&
      opportunity.approximateDistanceKm !== null &&
      opportunity.approximateDistanceKm <= 1 &&
      opportunity.paymentsClear;

    if (status !== "pending" || !eligible) return;

    setDemoStatuses((current) => {
      if ((current[opportunity.id] ?? opportunity.initialStatus) !== "pending") {
        return current;
      }
      return { ...current, [opportunity.id]: decision };
    });
    setDemoNotice(
      `${opportunity.sport} demo offer marked ${decision}. This is a local preview only; no request or notification was sent and no match or player record changed.`,
    );
  }

  const selectedOfferExpiryEstimate = selectedOffer
    ? getExpiryEstimate(selectedOffer.expiresAt, clockNow)
    : null;
  const selectedOfferExpiryDate = selectedOffer?.expiresAt
    ? new Date(selectedOffer.expiresAt)
    : null;

  return (
    <section className="gm-shell" aria-labelledby="group-merger-title">
      <style>{`
        .gm-shell {
          --gm-ink:#171715;
          --gm-muted:#73736d;
          --gm-line:#e9e8e2;
          --gm-orange:#fa4402;
          --gm-green:#173e32;
          color:var(--gm-ink);
          padding:36px 0 64px;
        }
        .gm-shell * { box-sizing:border-box; }
        .gm-wrap { width:100%; max-width:1200px; margin:0 auto; padding:0 24px; }
        .gm-topline { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; margin-bottom:24px; }
        .gm-eyebrow { font-size:11px; letter-spacing:1.8px; text-transform:uppercase; font-weight:800; color:var(--gm-orange); }
        .gm-heading { display:flex; align-items:center; gap:12px; margin:8px 0 0; font-size:clamp(27px,3.5vw,39px); letter-spacing:-1.5px; line-height:1.1; font-weight:850; }
        .gm-heading-icon { width:43px; height:43px; flex-shrink:0; display:grid; place-items:center; background:#fff0e9; color:var(--gm-orange); border-radius:13px; }
        .gm-intro { max-width:650px; color:var(--gm-muted); font-size:14px; line-height:1.7; margin:12px 0 0; }
        .gm-actions { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
        .gm-btn { display:inline-flex; justify-content:center; align-items:center; gap:8px; border:1px solid var(--gm-line); background:white; color:var(--gm-ink); padding:11px 15px; border-radius:10px; font-size:12px; font-weight:750; cursor:pointer; transition:transform .16s,border-color .16s,background .16s; text-decoration:none; }
        .gm-btn:hover:not(:disabled) { transform:translateY(-1px); border-color:#bdbcb4; }
        .gm-btn:focus-visible,.gm-filter:focus-visible,.gm-close:focus-visible,.gm-input:focus-visible { outline:3px solid #fa440255; outline-offset:3px; }
        .gm-btn:disabled { opacity:.45; cursor:not-allowed; }
        .gm-btn-primary { background:var(--gm-orange); color:white; border-color:var(--gm-orange); }
        .gm-btn-primary:hover:not(:disabled) { background:#df3d02; border-color:#df3d02; }
        .gm-btn-dark { background:var(--gm-ink); color:white; border-color:var(--gm-ink); }
        .gm-btn-danger { color:#a52a20; border-color:#f0d2cf; background:#fffafa; }
        .gm-btn-full { width:100%; }
        .gm-badge { display:inline-flex; align-items:center; gap:6px; border-radius:5px; padding:5px 8px; background:#edf6ef; color:#24633a; font-size:9px; font-weight:850; letter-spacing:.7px; text-transform:uppercase; }
        .gm-dot { width:6px; height:6px; border-radius:50%; background:currentColor; }
        .gm-stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:28px 0 32px; }
        .gm-stat { border:1px solid var(--gm-line); border-radius:14px; padding:18px; background:#fff; min-width:0; }
        .gm-stat-top { display:flex; align-items:center; justify-content:space-between; gap:8px; color:var(--gm-muted); font-size:11px; font-weight:650; }
        .gm-stat-icon { width:31px; height:31px; display:grid; place-items:center; border-radius:9px; background:#f5f4ef; color:var(--gm-ink); font-size:15px; }
        .gm-stat-value { font-size:27px; letter-spacing:-1px; font-weight:850; margin-top:12px; line-height:1.1; }
        .gm-stat-note { color:var(--gm-muted); font-size:10px; line-height:1.5; margin-top:7px; }
        .gm-section-head { display:flex; align-items:end; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:17px; }
        .gm-section-title { font-size:20px; letter-spacing:-.65px; font-weight:850; margin:0; }
        .gm-section-subtitle { font-size:12px; line-height:1.6; color:var(--gm-muted); margin:6px 0 0; }
        .gm-filters { display:flex; gap:7px; flex-wrap:wrap; margin-bottom:19px; }
        .gm-filter { background:white; border:1px solid var(--gm-line); border-radius:9px; padding:9px 13px; font-size:11px; font-weight:750; color:#5f5f59; cursor:pointer; }
        .gm-filter[aria-pressed="true"] { background:var(--gm-ink); color:white; border-color:var(--gm-ink); }
        .gm-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; align-items:start; }
        .gm-card { border:1px solid var(--gm-line); border-radius:16px; overflow:hidden; background:white; min-width:0; transition:box-shadow .2s,transform .2s; }
        .gm-card:hover { box-shadow:0 10px 30px #1717150b; transform:translateY(-2px); }
        .gm-card-top { padding:17px 18px 14px; display:flex; justify-content:space-between; align-items:center; gap:10px; border-bottom:1px solid #f1f0eb; }
        .gm-sport { display:flex; align-items:center; gap:10px; min-width:0; }
        .gm-sport-icon { width:40px; height:40px; border-radius:12px; display:grid; place-items:center; color:white; background:var(--gm-green); font-size:10px; font-weight:900; flex-shrink:0; }
        .gm-sport-name { font-size:14px; font-weight:850; overflow-wrap:anywhere; }
        .gm-venue { font-size:10px; color:var(--gm-muted); margin-top:4px; overflow-wrap:anywhere; }
        .gm-card-body { padding:18px; }
        .gm-match-note { display:flex; gap:8px; align-items:flex-start; font-size:12px; line-height:1.55; color:#55554f; margin-bottom:17px; }
        .gm-meta { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:18px; }
        .gm-meta-item { border:1px solid #eeede7; background:#fbfaf7; border-radius:10px; padding:11px; min-width:0; }
        .gm-meta-label { color:var(--gm-muted); font-size:9px; text-transform:uppercase; letter-spacing:.7px; font-weight:750; }
        .gm-meta-value { font-size:12px; font-weight:850; margin-top:6px; overflow-wrap:anywhere; line-height:1.55; }
        .gm-squad { border:1px solid var(--gm-line); border-radius:12px; padding:14px; }
        .gm-squad-title { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:11px; font-weight:850; margin-bottom:13px; }
        .gm-squad-count { font-size:10px; color:var(--gm-muted); font-weight:650; text-align:right; }
        .gm-squad-row { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
        .gm-team { min-width:0; }
        .gm-team-name { font-size:10px; font-weight:750; color:#595951; }
        .gm-team-count { font-size:21px; letter-spacing:-.5px; font-weight:900; margin:4px 0 8px; }
        .gm-slots { display:flex; gap:4px; }
        .gm-slot { height:5px; flex:1; min-width:0; background:#e9e8e2; border-radius:3px; }
        .gm-slot-filled { background:var(--gm-green); }
        .gm-squad-divider { height:1px; background:#efeee9; margin:14px 0; }
        .gm-total-row { display:flex; justify-content:space-between; align-items:center; gap:8px; }
        .gm-total-label { font-size:11px; color:var(--gm-muted); }
        .gm-total-value { font-size:13px; font-weight:900; text-align:right; overflow-wrap:anywhere; }
        .gm-fit { margin-top:11px; border-radius:8px; padding:9px 10px; display:flex; align-items:flex-start; gap:8px; font-size:10px; line-height:1.5; font-weight:750; }
        .gm-fit-good { background:#edf6ef; color:#24633a; }
        .gm-fit-neutral { background:#f5f3e9; color:#796123; }
        .gm-card-foot { display:flex; gap:9px; padding:0 18px 18px; }
        .gm-card-foot .gm-btn { flex:1; }
        .gm-status { display:inline-flex; align-items:center; gap:6px; border-radius:6px; padding:6px 8px; font-size:9px; font-weight:800; white-space:nowrap; flex-shrink:0; }
        .gm-status-dot { width:6px; height:6px; border-radius:50%; background:currentColor; }
        .gm-status--pending { background:#fff5df; color:#93620b; }
        .gm-status--accepted,.gm-status--open { background:#edf6ef; color:#24633a; }
        .gm-status--declined,.gm-status--expired,.gm-status--cancelled,.gm-status--canceled { background:#f9eae8; color:#a52a20; }
        .gm-status--completed { background:#e9f2ff; color:#255c9b; }
        .gm-bottom-grid { display:grid; grid-template-columns:1.15fr .85fr; gap:16px; margin-top:30px; }
        .gm-panel { border:1px solid var(--gm-line); border-radius:15px; padding:20px; background:white; min-width:0; }
        .gm-panel-title { display:flex; align-items:center; gap:9px; font-size:14px; font-weight:850; margin:0; }
        .gm-panel-icon { display:grid; place-items:center; width:31px; height:31px; border-radius:9px; background:#f5f4ef; }
        .gm-timeline { display:grid; gap:0; margin-top:20px; }
        .gm-timeline-item { display:grid; grid-template-columns:29px minmax(0,1fr); gap:10px; padding-bottom:19px; }
        .gm-timeline-item:last-child { padding-bottom:0; }
        .gm-timeline-icon { width:27px; height:27px; display:grid; place-items:center; border:1px solid var(--gm-line); background:#fbfaf7; border-radius:50%; font-size:11px; }
        .gm-timeline-title { font-size:11px; font-weight:850; }
        .gm-timeline-copy { font-size:10px; line-height:1.6; color:var(--gm-muted); margin-top:4px; }
        .gm-notice { display:flex; align-items:flex-start; gap:11px; padding:13px 0; border-bottom:1px solid #f0efe9; }
        .gm-notice:last-child { border-bottom:0; }
        .gm-notice-icon { width:33px; height:33px; display:grid; place-items:center; background:#fff0e9; border-radius:10px; flex-shrink:0; }
        .gm-notice-title { font-size:11px; font-weight:850; overflow-wrap:anywhere; }
        .gm-notice-copy { font-size:10px; color:var(--gm-muted); line-height:1.6; margin-top:4px; overflow-wrap:anywhere; }
        .gm-notice-time { font-size:9px; color:#99988f; margin-top:6px; }
        .gm-callout { display:flex; align-items:flex-start; gap:12px; background:#f5f4ef; border-radius:12px; padding:15px; margin-top:18px; }
        .gm-callout strong { font-size:11px; }
        .gm-callout p { font-size:10px; line-height:1.7; color:#66665e; margin:5px 0 0; }
        .gm-empty { padding:35px 20px; text-align:center; border:1px dashed #d9d8d0; border-radius:14px; color:var(--gm-muted); font-size:12px; line-height:1.7; }
        .gm-error { border:1px solid #f0d2cf; border-radius:10px; background:#fffafa; color:#a52a20; padding:12px 14px; margin:0 0 16px; font-size:12px; line-height:1.6; overflow-wrap:anywhere; }
        .gm-success { border:1px solid #d7e8d9; border-radius:10px; background:#edf6ef; color:#24633a; padding:12px 14px; margin:0 0 16px; font-size:12px; line-height:1.6; overflow-wrap:anywhere; }
        .gm-input { display:block; width:100%; min-width:0; border:1px solid var(--gm-line); border-radius:10px; padding:12px; background:white; color:var(--gm-ink); font:inherit; font-size:12px; }
        .gm-field { display:grid; gap:7px; margin-top:16px; }
        .gm-field label { font-size:11px; font-weight:800; }
        .gm-help { font-size:10px; line-height:1.6; color:var(--gm-muted); }
        .gm-modal-backdrop { position:fixed; inset:0; z-index:1000; background:#11110fd1; display:flex; justify-content:center; align-items:center; padding:20px; overflow-y:auto; }
        .gm-modal { width:100%; max-width:680px; max-height:min(90vh,900px); overflow-y:auto; background:#fff; border-radius:18px; box-shadow:0 25px 90px #0003; }
        .gm-modal-head { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; padding:23px 24px; border-bottom:1px solid var(--gm-line); }
        .gm-modal-title { font-size:21px; letter-spacing:-.7px; font-weight:900; margin:7px 0 0; }
        .gm-close { width:34px; height:34px; display:grid; place-items:center; border:1px solid var(--gm-line); border-radius:9px; background:#fff; cursor:pointer; font-size:20px; flex-shrink:0; }
        .gm-modal-content { padding:22px 24px; }
        .gm-modal-foot { display:flex; gap:10px; padding:18px 24px 23px; border-top:1px solid var(--gm-line); }
        .gm-modal-foot .gm-btn { flex:1; }
        .gm-guide-list { display:grid; gap:14px; margin-top:18px; }
        .gm-guide-item { display:grid; grid-template-columns:30px minmax(0,1fr); gap:10px; }
        .gm-guide-num { width:28px; height:28px; display:grid; place-items:center; background:#fff0e9; color:var(--gm-orange); font-size:11px; font-weight:900; border-radius:9px; }
        .gm-guide-item strong { font-size:11px; }
        .gm-guide-item p { margin:4px 0 0; color:var(--gm-muted); font-size:10px; line-height:1.7; }
        .gm-opportunity-details { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin-bottom:16px; }
        .gm-opportunity-detail { min-width:0; padding:11px; border:1px solid #eeede7; border-radius:10px; background:#fbfaf7; }
        .gm-opportunity-label { color:var(--gm-muted); font-size:9px; font-weight:750; letter-spacing:.7px; text-transform:uppercase; }
        .gm-opportunity-value { margin-top:6px; font-size:12px; font-weight:800; line-height:1.55; overflow-wrap:anywhere; }
        .gm-opportunity-unavailable { color:var(--gm-muted); font-weight:600; }
        .gm-outcome { margin-top:12px; padding:11px; border-radius:9px; font-size:11px; font-weight:800; line-height:1.6; overflow-wrap:anywhere; }
        .gm-outcome-info { background:#f5f3e9; color:#796123; }
        .gm-outcome-good { background:#edf6ef; color:#24633a; }
        .gm-demo-section { margin:0 0 30px; padding:20px; border:1px solid #f1d6c8; border-radius:16px; background:linear-gradient(135deg,#fffaf6,#fff); }
        .gm-demo-label { display:inline-flex; align-items:center; border:1px solid #f0c4ad; border-radius:999px; padding:6px 10px; background:#fff0e9; color:#9c3510; font-size:10px; font-weight:850; letter-spacing:.35px; }
        .gm-demo-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:16px; }
        .gm-demo-card { min-width:0; padding:16px; border:1px solid var(--gm-line); border-radius:12px; background:#fff; }
        .gm-demo-card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
        .gm-demo-name { margin:0; font-size:13px; font-weight:850; line-height:1.5; }
        .gm-demo-copy { margin:8px 0 0; color:#55554f; font-size:11px; line-height:1.65; overflow-wrap:anywhere; }
        .gm-demo-metrics { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin-top:12px; }
        .gm-demo-metric { min-width:0; padding:9px; border-radius:9px; background:#fbfaf7; }
        .gm-demo-metric strong { display:block; margin-top:4px; font-size:11px; line-height:1.5; overflow-wrap:anywhere; }
        .gm-demo-details { margin-top:12px; border-top:1px solid #efeee9; padding-top:10px; }
        .gm-demo-details summary { width:fit-content; color:#7a3219; font-size:11px; font-weight:800; cursor:pointer; }
        .gm-demo-details summary:focus-visible { outline:3px solid #fa440255; outline-offset:3px; border-radius:3px; }
        .gm-demo-details[open] summary { margin-bottom:9px; }
        .gm-demo-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
        .gm-demo-state { margin:10px 0 0; color:#55554f; font-size:10px; line-height:1.6; }
        .gm-demo-notice { margin:14px 0 0; padding:10px 12px; border-radius:9px; background:#edf6ef; color:#24633a; font-size:11px; line-height:1.6; }
        .gm-demo-empty { margin-top:14px; padding:18px; border:1px dashed #d9d8d0; border-radius:12px; color:var(--gm-muted); font-size:12px; }
        .gm-live-section { margin:0 0 30px; padding:20px; border:1px solid #dce8df; border-radius:16px; background:linear-gradient(135deg,#f7fbf7,#fff); }
        .gm-live-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:16px; }
        .gm-live-card { min-width:0; padding:16px; border:1px solid var(--gm-line); border-radius:12px; background:#fff; }
        .gm-live-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
        .gm-live-name { margin:0; font-size:13px; font-weight:850; line-height:1.5; overflow-wrap:anywhere; }
        .gm-live-copy { margin:8px 0 0; color:#55554f; font-size:11px; line-height:1.65; overflow-wrap:anywhere; }
        .gm-live-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
        .gm-live-actions .gm-btn { flex:1; }
        .gm-live-detail { margin-top:14px; padding:14px; border:1px solid #dce8df; border-radius:11px; background:#fff; }
        .gm-live-detail-title { margin:0; font-size:12px; font-weight:850; }
        .gm-live-select { max-width:100%; min-width:min(100%,300px); }
        @media(max-width:800px) {
          .gm-stats { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .gm-grid { grid-template-columns:1fr; }
          .gm-demo-grid { grid-template-columns:1fr; }
          .gm-live-grid { grid-template-columns:1fr; }
          .gm-bottom-grid { grid-template-columns:1fr; }
        }
        @media(max-width:520px) {
          .gm-shell { padding:26px 0 42px; }
          .gm-wrap { padding:0 15px; }
          .gm-topline { align-items:flex-start; }
          .gm-heading { font-size:28px; }
          .gm-heading-icon { width:37px; height:37px; }
          .gm-intro { font-size:12px; }
          .gm-stats { gap:8px; margin:22px 0 26px; }
          .gm-stat { padding:13px; }
          .gm-stat-value { font-size:24px; }
          .gm-stat-top { font-size:10px; }
          .gm-meta,.gm-opportunity-details { gap:7px; }
          .gm-card-top,.gm-card-body { padding-left:14px; padding-right:14px; }
          .gm-card-foot { padding:0 14px 14px; }
          .gm-card-foot .gm-btn { padding:10px 8px; font-size:10px; }
          .gm-modal-backdrop { padding:10px; align-items:flex-end; }
          .gm-modal { max-height:92vh; border-radius:17px 17px 12px 12px; }
          .gm-modal-head,.gm-modal-content { padding:17px; }
          .gm-modal-foot { padding:14px 17px 18px; }
        }
        @media(max-width:380px) {
          .gm-opportunity-details { grid-template-columns:minmax(0,1fr); }
          .gm-squad-row { grid-template-columns:minmax(0,1fr); }
          .gm-card-top { align-items:flex-start; }
          .gm-status { white-space:normal; }
        }
        @media(prefers-reduced-motion:reduce) {
          .gm-card,.gm-btn { transition:none; }
          .gm-card:hover,.gm-btn:hover:not(:disabled) { transform:none; }
        }
      `}</style>

      <div className="gm-wrap">
        <div className="gm-topline">
          <div>
            <div className="gm-eyebrow">Community collaboration</div>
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
              Find your next squad.
            </h2>
            <p className="gm-intro">
              Discover real matches with available player slots. Send a group
              merge request and let the match creator review it.
            </p>
          </div>

          <div className="gm-actions">
            <span className="gm-badge">
              <span className="gm-dot" />
              Live match data
            </span>
            <button
              className="gm-btn"
              type="button"
              onClick={() => setShowNotifications((value) => !value)}
              aria-expanded={showNotifications}
            >
              <span aria-hidden="true">♧</span>
              Incoming requests
              {incomingRequests.length > 0 && (
                <span className="gm-request-count">
                  {incomingRequests.length}
                </span>
              )}
            </button>
            <button
              className="gm-btn gm-btn-dark"
              type="button"
              onClick={() => setShowGuide(true)}
            >
              How it works ↗
            </button>
          </div>
        </div>

        <section className="gm-demo-section" aria-labelledby="gm-demo-title">
          <div className="gm-section-head">
            <div>
              <span className="gm-demo-label">Demo data — not live offers</span>
              <h3 className="gm-section-title" id="gm-demo-title" style={{ marginTop: 10 }}>
                Match-to-match merger preview
              </h3>
              <p className="gm-section-subtitle">
                Illustrative details and state examples only. Preview decisions stay in this page and are not saved to PACEE.
              </p>
            </div>
          </div>

          {demoNotice ? <p className="gm-demo-notice" role="status" aria-live="polite">{demoNotice}</p> : null}

          {DEMO_OPPORTUNITIES.length === 0 ? (
            <div className="gm-demo-empty" role="status">No demo opportunities are configured.</div>
          ) : (
            <div className="gm-demo-grid">
              {DEMO_OPPORTUNITIES.map((opportunity) => {
                const status = demoStatuses[opportunity.id] ?? opportunity.initialStatus;
                const combinedPlayers = opportunity.matchA.currentPlayers + opportunity.matchB.currentPlayers;
                const targetCapacity = opportunity.matchA.targetCapacity;
                const remainingSlots = Math.max(0, targetCapacity - combinedPlayers);
                const venueEligible =
                  opportunity.coordinatesValidated &&
                  opportunity.approximateDistanceKm !== null &&
                  opportunity.approximateDistanceKm <= 1;
                const paymentEligible = opportunity.paymentsClear;
                const actionAllowed = status === "pending" && venueEligible && paymentEligible;
                const canonicalMatch =
                  opportunity.matchA.sortTime <= opportunity.matchB.sortTime
                    ? opportunity.matchA
                    : opportunity.matchB;

                return (
                  <article className="gm-demo-card" key={opportunity.id}>
                    <div className="gm-demo-card-head">
                      <div>
                        <div className="gm-eyebrow">{opportunity.sport} · illustrative</div>
                        <h4 className="gm-demo-name" style={{ marginTop: 6 }}>
                          {opportunity.matchA.name} + {opportunity.matchB.name}
                        </h4>
                      </div>
                      <StatusPill status={status} />
                    </div>

                    <div className="gm-demo-metrics" aria-label={`${opportunity.sport} illustrative merger details`}>
                      <div className="gm-demo-metric">
                        <span className="gm-meta-label">Venues · approximate distance</span>
                        <strong>{opportunity.matchA.venue} + {opportunity.matchB.venue}</strong>
                        <strong>
                          {opportunity.approximateDistanceKm === null
                            ? "Distance unavailable"
                            : `About ${opportunity.approximateDistanceKm.toFixed(1)} km${opportunity.coordinatesValidated ? " · demo coordinates validated" : " · coordinates unverified"}`}
                        </strong>
                      </div>
                      <div className="gm-demo-metric">
                        <span className="gm-meta-label">Scheduled times · difference</span>
                        <strong>{opportunity.matchA.scheduledTime} / {opportunity.matchB.scheduledTime}</strong>
                        <strong>{opportunity.timeDifferenceMinutes} minutes apart · illustrative</strong>
                      </div>
                      <div className="gm-demo-metric">
                        <span className="gm-meta-label">Players · target · remaining</span>
                        <strong>
                          {opportunity.matchA.currentPlayers}/{opportunity.matchA.targetCapacity} + {opportunity.matchB.currentPlayers}/{opportunity.matchB.targetCapacity}
                        </strong>
                        <strong>{combinedPlayers} combined · target {targetCapacity} · {remainingSlots} remaining</strong>
                      </div>
                      <div className="gm-demo-metric">
                        <span className="gm-meta-label">Skill · average reliability</span>
                        <strong>{opportunity.skillCompatibility} · illustrative</strong>
                        <strong>{opportunity.combinedReliability}% combined average · illustrative</strong>
                      </div>
                    </div>

                    <p className="gm-demo-copy">
                      {combinedPlayers >= targetCapacity
                        ? "Combined squad would complete the target capacity in this preview."
                        : `Combined squad would leave ${remainingSlots} slot${remainingSlots === 1 ? "" : "s"} in the target capacity.`}
                      {" "}{opportunity.explanation}
                    </p>

                    <details className="gm-demo-details">
                      <summary>Opportunity details and preview rules</summary>
                      <p className="gm-demo-copy">
                        Earlier scheduled start retains the canonical match in this preview: <strong>{canonicalMatch.name}</strong> at {canonicalMatch.venue}. This is a display rule only; no real match is changed.
                      </p>
                      <p className="gm-demo-copy">
                        Venue rule: {venueEligible ? "illustrative coordinates are within 1 km" : "blocked because validated coordinates within 1 km are unavailable"}. Payment rule: {paymentEligible ? "no unresolved payment conflict is shown in this illustrative record; existing payment records would be preserved" : "blocked by an illustrative unresolved payment conflict; existing payment records would be preserved"}.
                      </p>
                      <p className="gm-demo-copy">
                        Any status, count, skill, reliability, venue, and distance shown here is fabricated sample data for UI review, not an API response.
                      </p>
                    </details>

                    {status === "pending" ? (
                      <div className="gm-demo-actions" aria-label="Demo-only merge decisions">
                        <button
                          type="button"
                          className="gm-btn gm-btn-primary"
                          disabled={!actionAllowed}
                          onClick={() => recordDemoDecision(opportunity, "accepted")}
                        >
                          Accept Merge · preview
                        </button>
                        <button
                          type="button"
                          className="gm-btn gm-btn-danger"
                          disabled={!actionAllowed}
                          onClick={() => recordDemoDecision(opportunity, "declined")}
                        >
                          Decline · preview
                        </button>
                      </div>
                    ) : null}

                    <p className="gm-demo-state" role={status === "accepted" || status === "declined" ? "status" : undefined}>
                      {status === "pending"
                        ? actionAllowed
                          ? "Pending · Accept or Decline changes this local preview only."
                          : `Pending · Preview action blocked: ${!venueEligible ? "validated coordinates within 1 km are required" : "an unresolved payment conflict must be resolved"}.`
                        : status === "completed"
                          ? "Completed · demo state only; no match was merged and no players were transferred."
                          : `${status[0].toUpperCase()}${status.slice(1)} · demo state only; no backend operation occurred.`}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {!authRequired && (
          <section className="gm-live-section" aria-labelledby="gm-live-title">
            <div className="gm-section-head">
              <div>
                <span className="gm-demo-label">Live backend data</span>
                <h3 className="gm-section-title" id="gm-live-title" style={{ marginTop: 10 }}>
                  Match-to-match Group Merger
                </h3>
                <p className="gm-section-subtitle">
                  Offers use the backend&apos;s eligibility checks and require each match organiser&apos;s independent decision. The section above remains a clearly labelled local demo.
                </p>
              </div>
              <button type="button" className="gm-btn" disabled={offersLoading} onClick={() => void refreshMergerOffers()}>
                {offersLoading ? "Refreshing…" : "Refresh live offers"}
              </button>
            </div>

            {mergerNotice ? <div className="gm-success" role="status" aria-live="polite">{mergerNotice}</div> : null}
            {mergerActionError ? <div className="gm-error" role="alert">{mergerActionError}</div> : null}

            <div className="gm-panel">
              <div className="gm-section-head">
                <div>
                  <h4 className="gm-panel-title">Find eligible matches</h4>
                  <p className="gm-section-subtitle">
                    Select one of your matches. Candidate results come from the authenticated API; the server rechecks eligibility when an offer is created.
                  </p>
                </div>
                {selectedMergerMatchId ? (
                  <button type="button" className="gm-btn" disabled={candidateLoading} onClick={() => { setCandidateLoading(true); setCandidateError(""); setCandidateRetry((current) => current + 1); }}>
                    {candidateLoading ? "Checking…" : "Retry candidates"}
                  </button>
                ) : null}
              </div>

              {loading && !authChecked ? (
                <div className="gm-empty" role="status">Loading your authenticated match tools…</div>
              ) : ownedMatches.length === 0 ? (
                <div className="gm-empty">
                  <strong>You need an eligible match that you organise.</strong>
                  <p>Create a public, open match with a fixed start time and available capacity to check for merger candidates.</p>
                </div>
              ) : (
                <>
                  <div className="gm-field" style={{ maxWidth: 560 }}>
                    <label htmlFor="gm-source-match">Your source match</label>
                    <select
                      id="gm-source-match"
                      className="gm-input gm-live-select"
                      value={selectedMergerMatchId}
                      onChange={(event) => {
                        setCandidateLoading(true);
                        setCandidateError("");
                        setMergerSourceSummary(null);
                        setSelectedMergerMatchId(event.target.value);
                        setMergerCandidates([]);
                        setMergerNotice("");
                        setMergerActionError("");
                      }}
                    >
                      {ownedMatches.map((match) => (
                        <option key={match.id} value={match.id}>
                          {match.title} · {match.sport} · {match.matchDate || "Date unavailable"}
                        </option>
                      ))}
                    </select>
                  </div>

                  {mergerSourceSummary ? (
                    <div className="gm-live-detail" style={{ marginTop: 14 }}>
                      <h5 className="gm-live-detail-title">Your match · {mergerSourceSummary.sportName}</h5>
                      <div className="gm-opportunity-details" style={{ marginTop: 10, marginBottom: 0 }}>
                        <OpportunityDetail label="Venue / location" value={formatMergerVenue(mergerSourceSummary)} />
                        <OpportunityDetail label="Scheduled start" value={formatDateTime(mergerSourceSummary.startDate, mergerSourceSummary.startTime)} />
                        <OpportunityDetail label="Players · capacity · slots" value={`${mergerSourceSummary.playerCount}/${mergerSourceSummary.capacity} · ${mergerSourceSummary.remainingSlots} remaining`} />
                        <OpportunityDetail label="Skill level" value={mergerSourceSummary.skillLevel} />
                        <OpportunityDetail label="Organiser reliability score" value={mergerSourceSummary.organizerReliability === null ? "Not available" : String(mergerSourceSummary.organizerReliability)} unavailable={mergerSourceSummary.organizerReliability === null} />
                      </div>
                    </div>
                  ) : null}

                  {candidateError ? (
                    <div className="gm-error" role="alert" style={{ marginTop: 14 }}>
                      <p>{candidateError}</p>
                      <button type="button" className="gm-btn" disabled={candidateLoading} onClick={() => { setCandidateLoading(true); setCandidateError(""); setCandidateRetry((current) => current + 1); }}>Retry candidates</button>
                    </div>
                  ) : candidateLoading ? (
                    <div className="gm-live-copy" role="status" aria-live="polite">Loading eligible candidates…</div>
                  ) : mergerCandidates.length === 0 ? (
                    <div className="gm-live-copy" role="status">No eligible candidates were returned for this match.</div>
                  ) : (
                    <div className="gm-live-grid">
                      {mergerCandidates.map((candidate) => {
                        const source = ownedMatches.find((match) => match.id === selectedMergerMatchId);
                        const isCreating = creatingOfferFor === candidate.id;
                        return (
                          <article className="gm-live-card" key={candidate.id}>
                            <div className="gm-live-head">
                              <div>
                                <div className="gm-eyebrow">{candidate.sportName} · live candidate</div>
                                <h5 className="gm-live-name" style={{ marginTop: 6 }}>{candidate.title}</h5>
                              </div>
                              <StatusPill status="open" />
                            </div>
                            <div className="gm-opportunity-details" style={{ marginTop: 12 }}>
                              <OpportunityDetail label="Venue / location" value={formatMergerVenue(candidate)} />
                              <OpportunityDetail label="Scheduled start" value={formatDateTime(candidate.startDate, candidate.startTime)} />
                              <OpportunityDetail label="Location distance" value="Not returned by the API. The server has already checked venue or coordinate eligibility." unavailable />
                              <OpportunityDetail label="Start-time difference" value={`${candidate.timeDifferenceMinutes} minutes`} />
                              <OpportunityDetail label="Players · capacity · slots" value={`${candidate.playerCount}/${candidate.capacity} · ${candidate.remainingSlots} remaining`} />
                              <OpportunityDetail label="Combined players · capacity · slots" value={`${candidate.combinedPlayerCount}/${candidate.combinedCapacity} · ${candidate.combinedRemainingSlots} remaining`} />
                              <OpportunityDetail label="Skill compatibility" value={`${source?.skillLevel || "Source skill unavailable"} / ${candidate.skillLevel} · ${candidate.skillGap} skill-level step${candidate.skillGap === 1 ? "" : "s"} apart`} />
                              <OpportunityDetail label="Organiser reliability score" value={candidate.organizerReliability === null ? "Not available" : String(candidate.organizerReliability)} unavailable={candidate.organizerReliability === null} />
                            </div>
                            {candidate.depositTermsDiffer ? (
                              <p className="gm-live-copy" role="note">The API reports different deposit terms. This offer does not transfer or refund payments; review the canonical match details after completion.</p>
                            ) : null}
                            <div className="gm-live-actions">
                              <button type="button" className="gm-btn gm-btn-primary" disabled={Boolean(creatingOfferFor) || !selectedMergerMatchId} onClick={() => void createMergerOffer(candidate)}>
                                {isCreating ? "Sending offer…" : "Send merger offer"}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="gm-panel" style={{ marginTop: 16 }}>
              <div className="gm-section-head">
                <div>
                  <h4 className="gm-panel-title">Your live offers</h4>
                  <p className="gm-section-subtitle">Only offers involving matches you organise are returned by the backend. The API does not identify the initiator, so cancellation is shown only for offers created during this page session.</p>
                </div>
              </div>
              {offersError ? (
                <div className="gm-error" role="alert">
                  <p>{offersError}</p>
                  <button type="button" className="gm-btn" disabled={offersLoading} onClick={() => void refreshMergerOffers()}>
                    {offersLoading ? "Refreshing…" : "Retry offers"}
                  </button>
                </div>
              ) : offersLoading && mergerOffers.length === 0 ? (
                <div className="gm-empty" role="status">Loading your offers…</div>
              ) : mergerOffers.length === 0 ? (
                <div className="gm-empty" role="status">No live merger offers were returned for your account.</div>
              ) : (
                mergerOffers.map((offer) => {
                  const ownDecision = offer.decisions?.find((decision) => ownMatchIds.has(decision.matchId));
                  const active = offer.state === "pending" || offer.state === "accepted_by_one";
                  const canDecide = active && ownDecision?.decision === "pending";
                  const canCancel = active && initiatedOfferIds.has(offer.id);
                  const expiryEstimate = active ? getExpiryEstimate(offer.expiresAt, clockNow) : null;
                  return (
                    <article className="gm-notice" key={offer.id}>
                      <div className="gm-notice-icon" aria-hidden="true">↔</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="gm-live-head">
                          <div className="gm-notice-title">{offer.matches?.map((match) => match.title).join(" + ") || "Match merger offer"}</div>
                          <StatusPill status={offer.state} />
                        </div>
                        {offer.matches?.map((match) => (
                          <div className="gm-notice-copy" key={match.id}>{formatDateTime(match.startDate, match.startTime)}</div>
                        ))}
                        <div className="gm-notice-copy">Your decision: {ownDecision ? formatMergerState(ownDecision.decision) : "Organizer match not identified from loaded data"}</div>
                        {expiryEstimate ? <div className="gm-notice-time" aria-live="off">{expiryEstimate}</div> : null}
                        <div className="gm-live-actions">
                          <button type="button" className="gm-btn" disabled={offerDetailLoading} onClick={() => void openMergerOffer(offer.id)}>
                            {offerDetailLoading && selectedOffer?.id === offer.id ? "Loading details…" : "View offer details"}
                          </button>
                          {canDecide ? (
                            <>
                              <button type="button" className="gm-btn gm-btn-primary" disabled={mergerActionId !== null} onClick={() => void decideMergerOffer(offer.id, "accept")}>
                                {mergerActionId === offer.id ? "Saving…" : "Accept"}
                              </button>
                              <button type="button" className="gm-btn gm-btn-danger" disabled={mergerActionId !== null} onClick={() => void decideMergerOffer(offer.id, "decline")}>Decline</button>
                            </>
                          ) : null}
                          {canCancel ? (
                            <button type="button" className="gm-btn gm-btn-danger" disabled={mergerActionId !== null} onClick={() => void cancelMergerOffer(offer.id)}>Cancel offer</button>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}

              {offerDetailLoading && !selectedOffer ? <div className="gm-live-copy" role="status">Loading offer details…</div> : null}
              {selectedOffer ? (
                <div className="gm-live-detail" aria-live="polite">
                  <div className="gm-live-head">
                    <h5 className="gm-live-detail-title">Offer details · {formatMergerState(selectedOffer.state)}</h5>
                    <button type="button" className="gm-close" aria-label="Close offer details" onClick={() => setSelectedOffer(null)}>×</button>
                  </div>
                  <p className="gm-live-copy">Offer ID: {selectedOffer.id}</p>
                  {selectedOfferExpiryDate && !Number.isNaN(selectedOfferExpiryDate.getTime()) ? (
                    <p className="gm-live-copy">
                      Expires at {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(selectedOfferExpiryDate)}
                      {selectedOffer.state === "pending" || selectedOffer.state === "accepted_by_one" ? ` · ${selectedOfferExpiryEstimate || "Expiry estimate unavailable"}` : ""}
                    </p>
                  ) : null}
                  {selectedOffer.canonicalMatchId ? (
                    <p className="gm-live-copy">Canonical match created: <Link href={`/play/${encodeURIComponent(selectedOffer.canonicalMatchId)}`}>View match</Link></p>
                  ) : null}
                  {selectedOffer.decisions?.length ? (
                    <ul className="gm-live-copy" aria-label="Independent organiser decisions">
                      {selectedOffer.decisions.map((decision) => (
                        <li key={decision.matchId}>
                          Organiser for match {decision.matchId}: {formatMergerState(decision.decision)}
                          {decision.decidedAt ? ` · ${formatCreatedAt(decision.decidedAt)}` : ""}
                        </li>
                      ))}
                    </ul>
                  ) : <p className="gm-live-copy">Decision details are not available.</p>}
                  {initiatedOfferIds.has(selectedOffer.id) && (selectedOffer.state === "pending" || selectedOffer.state === "accepted_by_one") ? (
                    <p className="gm-live-copy">You initiated this offer in this page session. Only the initiating organiser can cancel it.</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>
        )}

        {authChecked && authRequired && (
          <div className="gm-empty">
            <h3 className="gm-section-title">Sign in to use Group Merger</h3>
            <p className="gm-section-subtitle">
              Sign in to view available matches, your groups, and incoming
              merge requests.
            </p>
            <div style={{ marginTop: 16 }}>
              <Link href="/signin" className="gm-btn gm-btn-primary">
                Sign in to PACEE
              </Link>
            </div>
          </div>
        )}

        {loadError && (
          <div className="gm-error" role="alert">
            <strong>Could not load the latest data.</strong>
            <p>{loadError}</p>
            <button
              type="button"
              className="gm-btn"
              disabled={refreshing}
              onClick={() => void loadData(true)}
            >
              {refreshing ? "Refreshing…" : "Retry"}
            </button>
          </div>
        )}

        {actionNotice && (
          <div className="gm-success" role="status">
            {actionNotice}
            <button
              type="button"
              className="gm-btn"
              style={{ marginLeft: 10 }}
              disabled={refreshing}
              onClick={() => void loadData(true)}
            >
              Refresh status
            </button>
          </div>
        )}

        {showNotifications && (
          <div className="gm-panel" style={{ marginBottom: 20 }}>
            <div className="gm-section-head">
              <div>
                <h3 className="gm-section-title">Incoming merge requests</h3>
                <p className="gm-section-subtitle">
                  Requests for matches you created. Only the match creator can
                  respond through the current API.
                </p>
              </div>
              <button
                type="button"
                className="gm-btn"
                onClick={() => setShowNotifications(false)}
              >
                Close
              </button>
            </div>

            {requestListError && (
              <div className="gm-error" role="alert">
                {requestListError}
              </div>
            )}

            {incomingRequests.length === 0 ? (
              <div className="gm-empty">
                No pending incoming requests were returned by the server.
              </div>
            ) : (
              incomingRequests.map((entry) => (
                <div className="gm-notice" key={entry.request.id}>
                  <div className="gm-notice-icon" aria-hidden="true">
                    ↔
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="gm-notice-title">
                      {entry.request.groupName} → {entry.match.title}
                    </div>
                    <div className="gm-notice-copy">
                      {entry.request.groupMemberCount} group members ·{" "}
                      {entry.match.sport} · {entry.match.locationText}
                    </div>
                    {entry.request.message && (
                      <div className="gm-notice-copy">
                        Message: {entry.request.message}
                      </div>
                    )}
                    <div className="gm-notice-time">
                      Received {formatCreatedAt(entry.request.createdAt)}
                    </div>
                    <div className="gm-actions" style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        className="gm-btn gm-btn-primary"
                        disabled={respondingId !== null}
                        onClick={() => void respondToRequest(entry, "accept")}
                      >
                        {respondingId === entry.request.id
                          ? "Processing…"
                          : "Accept request"}
                      </button>
                      <button
                        type="button"
                        className="gm-btn gm-btn-danger"
                        disabled={respondingId !== null}
                        onClick={() => void respondToRequest(entry, "decline")}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {!authRequired && (
          <>
            <div className="gm-stats" aria-label="Merge overview">
              <div className="gm-stat">
                <div className="gm-stat-top">
                  Matches loaded
                  <span className="gm-stat-icon" aria-hidden="true">↔</span>
                </div>
                <div className="gm-stat-value">
                  {loading ? "—" : matches.length}
                </div>
                <div className="gm-stat-note">
                  Current and upcoming unique matches loaded
                </div>
              </div>

              <div className="gm-stat">
                <div className="gm-stat-top">
                  Open matches
                  <span className="gm-stat-icon" aria-hidden="true">◷</span>
                </div>
                <div className="gm-stat-value">
                  {loading ? "—" : openMatchCount}
                </div>
                <div className="gm-stat-note">
                  Matches with valid, available capacity
                </div>
              </div>

              <div className="gm-stat">
                <div className="gm-stat-top">
                  Your groups
                  <span className="gm-stat-icon" aria-hidden="true">♧</span>
                </div>
                <div className="gm-stat-value">
                  {loading ? "—" : groups.length}
                </div>
                <div className="gm-stat-note">
                  Groups returned by your account API
                </div>
              </div>

              <div className="gm-stat">
                <div className="gm-stat-top">
                  Incoming requests
                  <span className="gm-stat-icon" aria-hidden="true">✓</span>
                </div>
                <div className="gm-stat-value">
                  {loading ? "—" : incomingRequests.length}
                </div>
                <div className="gm-stat-note">
                  Pending requests you can respond to
                </div>
              </div>
            </div>

            <div className="gm-section-head">
              <div>
                <h3 className="gm-section-title">Available matches</h3>
                <p className="gm-section-subtitle">
                  Review the actual match details and available capacity before
                  requesting a group merge. Final eligibility is checked by the
                  backend.
                </p>
              </div>
              <button
                className="gm-btn"
                type="button"
                disabled={loading || refreshing}
                onClick={() => void loadData(true)}
              >
                {refreshing ? "Refreshing…" : "↻ Refresh matches"}
              </button>
            </div>

            {matchSourceNotice && !loading && (
              <div className="gm-callout" role="status">
                <span aria-hidden="true">ⓘ</span>
                <div>
                  <strong>Match discovery notice</strong>
                  <p>{matchSourceNotice}</p>
                </div>
              </div>
            )}

            <div className="gm-filters" role="group" aria-label="Filter matches">
              <button
                type="button"
                className="gm-filter"
                aria-pressed={filter === "all"}
                onClick={() => setFilter("all")}
              >
                All matches
              </button>
              <button
                type="button"
                className="gm-filter"
                aria-pressed={filter === "open"}
                onClick={() => setFilter("open")}
              >
                Open slots only
              </button>
              <input
                className="gm-input"
                style={{ flex: "1 1 220px", width: "auto" }}
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search sport, match or venue…"
                aria-label="Search matches"
              />
            </div>

            {loading ? (
              <div className="gm-empty" role="status">
                Loading all matches, groups, and merge requests…
              </div>
            ) : visibleMatches.length === 0 ? (
              <div className="gm-empty">
                <strong>
                  {matches.length === 0
                    ? "No current or upcoming matches were found."
                    : "No matches match these filters."}
                </strong>
                <p>
                  Expired matches are excluded. Refresh to check the latest
                  server data. If the general feed remains empty, the fallback
                  can only check matches referenced in your join-request
                  history; it cannot discover all public matches.
                </p>
              </div>
            ) : (
              <div className="gm-grid">
                {visibleMatches.map((match) => {
                  const open = isOpenMatch(match);
                  const capacityInfo = getCapacity(match);
                  const current = capacityInfo.current;
                  const capacity = capacityInfo.capacity;
                  const slots = capacityInfo.remaining;

                  return (
                    <article className="gm-card" key={match.id}>
                      <div className="gm-card-top">
                        <div className="gm-sport">
                          <div className="gm-sport-icon" aria-hidden="true">
                            {(match.sport || "SP").slice(0, 3).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="gm-sport-name">
                              {match.title || match.sport || "Untitled match"}
                            </div>
                            <div className="gm-venue">
                              {match.sport || "Sport not specified"} ·{" "}
                              {match.locationText || "Venue not specified"}
                            </div>
                          </div>
                        </div>
                        <StatusPill status={match.status || "unknown"} />
                      </div>

                      <div className="gm-card-body">
                        <div className="gm-match-note">
                          <span aria-hidden="true">✦</span>
                          <span>
                            {match.groupName
                              ? `Hosted by ${match.groupName}.`
                              : "Review the match details and available capacity before requesting a merge."}
                          </span>
                        </div>

                        <div className="gm-opportunity-details">
                          <OpportunityDetail
                            label="Venue"
                            value={match.locationText || "Venue not specified"}
                            unavailable={!match.locationText}
                          />
                          <OpportunityDetail
                            label="Distance"
                            value="Unavailable from current API"
                            unavailable
                          />
                          <OpportunityDetail
                            label="Date & time"
                            value={formatMatchTimeWindow(match)}
                          />
                          <OpportunityDetail
                            label="Skill level"
                            value={match.skillLevel || "Not specified"}
                            unavailable={!match.skillLevel}
                          />
                          <OpportunityDetail
                            label="Match type"
                            value={match.matchType || "Not specified"}
                            unavailable={!match.matchType}
                          />
                          <OpportunityDetail
                            label="Visibility"
                            value={match.visibility || "Not specified"}
                            unavailable={!match.visibility}
                          />
                        </div>

                        <div className="gm-squad">
                          <div className="gm-squad-title">
                            <span>Current match capacity</span>
                            <span className="gm-squad-count">
                              {open ? "Open for requests" : "Check status"}
                            </span>
                          </div>

                          <div className="gm-squad-row">
                            <div className="gm-team">
                              <div className="gm-team-name">
                                Current players
                              </div>
                              <div className="gm-team-count">
                                {current === null ? "—" : current}
                                <span
                                  style={{
                                    fontSize: 11,
                                    color: "#73736d",
                                    fontWeight: 600,
                                  }}
                                >
                                  {" "}/ {capacity === null ? "—" : capacity}
                                </span>
                              </div>

                              {current !== null && capacity !== null && (
                                <div
                                  className="gm-slots"
                                  aria-label={`${current} current players out of ${capacity}`}
                                >
                                  {Array.from(
                                    {
                                      length: Math.min(
                                        capacity,
                                        MAX_CAPACITY_INDICATORS
                                      ),
                                    },
                                    (_, index) => (
                                      <span
                                        key={index}
                                        className={`gm-slot ${
                                          index < current
                                            ? "gm-slot-filled"
                                            : ""
                                        }`}
                                      />
                                    )
                                  )}
                                </div>
                              )}

                              {capacity !== null &&
                                capacity > MAX_CAPACITY_INDICATORS && (
                                  <div
                                    className="gm-help"
                                    style={{ marginTop: 7 }}
                                  >
                                    Capacity indicator capped visually; the
                                    displayed counts remain exact.
                                  </div>
                                )}
                            </div>

                            <div className="gm-team">
                              <div className="gm-team-name">
                                Available slots
                              </div>
                              <div className="gm-team-count">
                                {slots === null ? "—" : slots}
                              </div>
                              <div className="gm-help">
                                {slots === null
                                  ? "Capacity data is invalid or unavailable"
                                  : "Match capacity minus current players"}
                              </div>
                            </div>
                          </div>

                          <div className="gm-squad-divider" />

                          <div className="gm-total-row">
                            <span className="gm-total-label">
                              Combined squad size
                            </span>
                            <span className="gm-total-value">
                              Unavailable
                            </span>
                          </div>

                          <div className="gm-help" style={{ marginTop: 5 }}>
                            The current API does not provide enough information
                            to calculate a combined group-to-group squad.
                          </div>

                          <div className="gm-squad-divider" />

                          <div className="gm-total-row">
                            <span className="gm-total-label">Match status</span>
                            <span className="gm-total-value">
                              {match.status || "Unknown"}
                            </span>
                          </div>

                          <div
                            className={`gm-fit ${
                              open ? "gm-fit-good" : "gm-fit-neutral"
                            }`}
                          >
                            <span aria-hidden="true">
                              {open ? "✓" : "ⓘ"}
                            </span>
                            <span>
                              {!capacityInfo.valid
                                ? "Player counts are invalid or unavailable. Refresh the match data before proceeding."
                                : open
                                  ? `${slots} player slot${slots === 1 ? "" : "s"} currently available in this match. This is not a calculated group-merger outcome.`
                                  : "This match is not currently shown as open with available slots."}
                            </span>
                          </div>

                          <div
                            className="gm-opportunity-details"
                            style={{ marginTop: 12, marginBottom: 0 }}
                          >
                            <OpportunityDetail
                              label="Reliability"
                              value="Not provided by current API"
                              unavailable
                            />
                            <OpportunityDetail
                              label="Skill gap"
                              value="Cannot be calculated for both groups"
                              unavailable
                            />
                          </div>

                          <div className="gm-outcome gm-outcome-info">
                            {open
                              ? `Capacity check: ${slots} place${slots === 1 ? "" : "s"} available in this match. Final eligibility and member transfer depend on the backend response.`
                              : "No merge outcome can be confirmed from the current match data."}
                          </div>
                        </div>
                      </div>

                      <div className="gm-card-foot">
                        <button
                          className="gm-btn gm-btn-primary gm-btn-full"
                          type="button"
                          disabled={
                            !open ||
                            eligibleGroups.length === 0 ||
                            submittingMatchId !== null
                          }
                          onClick={() => openRequestDialog(match)}
                        >
                          {eligibleGroups.length === 0
                            ? "No groups available"
                            : !open
                              ? "Not available"
                              : "Request group merge →"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {!loading && eligibleGroups.length === 0 && (
              <div className="gm-callout">
                <span aria-hidden="true">ⓘ</span>
                <div>
                  <strong>No groups available for a merge request.</strong>
                  <p>
                    The groups API did not return any groups for your account.
                    Create or join a group and confirm you have the required
                    group-admin permissions before requesting a merge.
                  </p>
                </div>
              </div>
            )}

            <div className="gm-bottom-grid">
              <div className="gm-panel">
                <h3 className="gm-panel-title">
                  <span className="gm-panel-icon" aria-hidden="true">↔</span>
                  How a merge request works
                </h3>

                <div className="gm-timeline">
                  <div className="gm-timeline-item">
                    <span className="gm-timeline-icon">1</span>
                    <div>
                      <div className="gm-timeline-title">
                        Choose an available match
                      </div>
                      <div className="gm-timeline-copy">
                        Match availability is based on the real feed response
                        or verified match details from the fallback. Venue
                        proximity and schedule compatibility are not inferred
                        when the API does not provide those values.
                      </div>
                    </div>
                  </div>

                  <div className="gm-timeline-item">
                    <span className="gm-timeline-icon">2</span>
                    <div>
                      <div className="gm-timeline-title">
                        Send a request for your group
                      </div>
                      <div className="gm-timeline-copy">
                        Choose a group and optionally add a message. The server
                        validates group membership, permissions, capacity, and
                        duplicate requests.
                      </div>
                    </div>
                  </div>

                  <div className="gm-timeline-item">
                    <span className="gm-timeline-icon">3</span>
                    <div>
                      <div className="gm-timeline-title">
                        The match creator responds
                      </div>
                      <div className="gm-timeline-copy">
                        Incoming requests for matches you created can be
                        accepted or declined. Decisions are sent to the
                        existing backend endpoints.
                      </div>
                    </div>
                  </div>

                  <div className="gm-timeline-item">
                    <span className="gm-timeline-icon">4</span>
                    <div>
                      <div className="gm-timeline-title">
                        Confirm the server result
                      </div>
                      <div className="gm-timeline-copy">
                        The backend determines whether members were added.
                        Acceptance alone is not proof that a group&apos;s
                        members were transferred or that two matches were
                        combined.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="gm-panel">
                <h3 className="gm-panel-title">
                  <span className="gm-panel-icon" aria-hidden="true">♧</span>
                  Request activity
                </h3>

                {requestListError && (
                  <div className="gm-error" role="alert">
                    {requestListError}
                  </div>
                )}

                {requests.length === 0 ? (
                  <div className="gm-empty" style={{ marginTop: 16 }}>
                    No merge requests were returned for your created matches.
                  </div>
                ) : (
                  requests.slice(0, 5).map(({ match, request }) => (
                    <div className="gm-notice" key={request.id}>
                      <div className="gm-notice-icon" aria-hidden="true">
                        ↔
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="gm-notice-title">
                          {request.groupName} · {match.title}
                        </div>
                        <div className="gm-notice-copy">
                          {request.requesterName || "Group organiser"} ·{" "}
                          {request.groupMemberCount} members
                        </div>
                        <div className="gm-notice-time">
                          {formatCreatedAt(request.createdAt)}
                        </div>
                        <div style={{ marginTop: 7 }}>
                          <StatusPill status={request.status} />
                        </div>
                      </div>
                    </div>
                  ))
                )}

                <div className="gm-callout">
                  <span aria-hidden="true">ⓘ</span>
                  <div>
                    <strong>Real requests, server-controlled outcomes.</strong>
                    <p>
                      The current endpoints do not expose a dedicated nearby
                      opportunity feed, a server-confirmed expiry countdown,
                      or the proposed mutual-approval workflow. This screen
                      does not fabricate those features.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {selectedMatch && (
        <div
          className="gm-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeRequestDialog();
          }}
        >
          <section
            className="gm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gm-modal-title"
          >
            <div className="gm-modal-head">
              <div>
                <div className="gm-eyebrow">Group merger · Request</div>
                <h3 className="gm-modal-title" id="gm-modal-title">
                  Request a merge
                </h3>
                <p className="gm-section-subtitle">
                  {selectedMatch.title} · {selectedMatch.sport}
                </p>
              </div>
              <button
                type="button"
                className="gm-close"
                aria-label="Close merge request"
                disabled={submittingMatchId !== null}
                onClick={closeRequestDialog}
              >
                ×
              </button>
            </div>

            <div className="gm-modal-content">
              <div className="gm-meta">
                <div className="gm-meta-item">
                  <div className="gm-meta-label">Venue</div>
                  <div className="gm-meta-value">
                    {selectedMatch.locationText || "Not specified"}
                  </div>
                </div>
                <div className="gm-meta-item">
                  <div className="gm-meta-label">Match time</div>
                  <div className="gm-meta-value">
                    {formatMatchTimeWindow(selectedMatch)}
                  </div>
                </div>
                <div className="gm-meta-item">
                  <div className="gm-meta-label">Current players</div>
                  <div className="gm-meta-value">
                    {getValidPlayerCount(selectedMatch.currentPlayers) ??
                      "Unavailable"}
                  </div>
                </div>
                <div className="gm-meta-item">
                  <div className="gm-meta-label">Open slots</div>
                  <div className="gm-meta-value">
                    {getCapacity(selectedMatch).remaining ?? "Unavailable"}
                  </div>
                </div>
              </div>

              {requestError && (
                <div className="gm-error" role="alert">
                  {requestError}
                </div>
              )}

              {requestSuccess && (
                <div className="gm-success" role="status">
                  {requestSuccess}
                </div>
              )}

              {!requestSuccess && (
                <>
                  <div className="gm-field">
                    <label htmlFor="gm-group-select">
                      Select your group
                    </label>
                    <select
                      className="gm-input"
                      id="gm-group-select"
                      value={selectedGroupId}
                      onChange={(event) =>
                        setSelectedGroupId(event.target.value)
                      }
                      disabled={submittingMatchId !== null}
                    >
                      {eligibleGroups.length === 0 && (
                        <option value="">No groups available</option>
                      )}
                      {eligibleGroups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name} · {group.memberCount} members
                          {group.sportName ? ` · ${group.sportName}` : ""}
                        </option>
                      ))}
                    </select>
                    <p className="gm-help">
                      The backend verifies whether you have permission to
                      request a merge for the selected group.
                    </p>
                  </div>

                  <div className="gm-field">
                    <label htmlFor="gm-request-message">
                      Message to the match creator (optional)
                    </label>
                    <textarea
                      className="gm-input"
                      id="gm-request-message"
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="Introduce your group or share relevant details…"
                      rows={4}
                      maxLength={1000}
                      disabled={submittingMatchId !== null}
                    />
                    <p className="gm-help">
                      {message.length}/1000 characters
                    </p>
                  </div>

                  <div className="gm-callout">
                    <span aria-hidden="true">ⓘ</span>
                    <div>
                      <strong>
                        Sending a request is not a completed merge.
                      </strong>
                      <p>
                        The match creator must respond. The server checks
                        eligibility and capacity. A successful request does not
                        guarantee that members have been added.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="gm-modal-foot">
              <button
                type="button"
                className="gm-btn"
                disabled={submittingMatchId !== null}
                onClick={closeRequestDialog}
              >
                {requestSuccess ? "Close" : "Cancel"}
              </button>
              {!requestSuccess && (
                <button
                  type="button"
                  className="gm-btn gm-btn-primary"
                  disabled={
                    submittingMatchId !== null ||
                    !selectedGroupId ||
                    !isOpenMatch(selectedMatch)
                  }
                  onClick={() => void submitMergeRequest()}
                >
                  {submittingMatchId === selectedMatch.id
                    ? "Sending request…"
                    : "Send merge request"}
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {showGuide && (
        <div
          className="gm-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowGuide(false);
          }}
        >
          <section
            className="gm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gm-guide-title"
          >
            <div className="gm-modal-head">
              <div>
                <div className="gm-eyebrow">
                  PACEE · Community collaboration
                </div>
                <h3 className="gm-modal-title" id="gm-guide-title">
                  Better games happen together.
                </h3>
              </div>
              <button
                type="button"
                className="gm-close"
                aria-label="Close guide"
                onClick={() => setShowGuide(false)}
              >
                ×
              </button>
            </div>

            <div className="gm-modal-content">
              <p className="gm-section-subtitle">
                Group Merger currently uses PACEE&apos;s existing
                group-to-match merge-request workflow.
              </p>

              <div className="gm-guide-list">
                <div className="gm-guide-item">
                  <span className="gm-guide-num">1</span>
                  <div>
                    <strong>Choose a real match</strong>
                    <p>
                      Browse the match feed and review its sport, venue, time,
                      status, and reported capacity. If the feed is empty, the
                      component checks match IDs in your join-request history.
                    </p>
                  </div>
                </div>
                <div className="gm-guide-item">
                  <span className="gm-guide-num">2</span>
                  <div>
                    <strong>Send your group request</strong>
                    <p>
                      Select a group and optionally add a message. The backend
                      validates the request and prevents unsupported or
                      duplicate pending requests.
                    </p>
                  </div>
                </div>
                <div className="gm-guide-item">
                  <span className="gm-guide-num">3</span>
                  <div>
                    <strong>Respond to incoming requests</strong>
                    <p>
                      The creator of a match can accept or decline requests
                      submitted to that match. The decision is persisted by the
                      backend.
                    </p>
                  </div>
                </div>
                <div className="gm-guide-item">
                  <span className="gm-guide-num">4</span>
                  <div>
                    <strong>Check the actual result</strong>
                    <p>
                      Acceptance and player transfer are not interchangeable.
                      The current backend may accept a request without adding
                      members when a group has no linked conversation.
                    </p>
                  </div>
                </div>
              </div>

              <div className="gm-callout">
                <span aria-hidden="true">ⓘ</span>
                <div>
                  <strong>Important feature boundary</strong>
                  <p>
                    Nearby group discovery, automatic 1 km matching,
                    server-side expiry, mutual approval, and automatic
                    source-match closure are not implemented by the endpoints
                    used here. This component does not simulate them.
                  </p>
                </div>
              </div>
            </div>

            <div className="gm-modal-foot">
              <button
                type="button"
                className="gm-btn gm-btn-primary gm-btn-full"
                onClick={() => setShowGuide(false)}
              >
                Got it
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
