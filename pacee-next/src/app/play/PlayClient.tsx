"use client";

import Loader from "@/components/ui/Loader";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FilterBar from "@/components/FilterBar";
import Reveal from "@/components/Reveal";
import { api } from "@/lib/api";
import { getAuthToken, waitForAuthUser } from "@/lib/auth";
import carouselStyles from "@/styles/Playcarousel.module.css";
import { requestPlayJoinWithPayments } from "@/lib/playJoinWithPayments";
import { useLocationPreference } from "@/components/LocationProvider";
import LocationControl from "@/components/LocationControl";
import { formatDistanceKm } from "@/lib/location";
import { createMatchFromPlayCall, fetchPlayCall, type PlayCall } from "@/lib/people";
import playStyles from "./PlayClient.module.css";

type Match = {
  id: string;
  title: string;
  sport: string;
  matchType: string;
  matchDate: string;
  startTime: string | null;
  endTime: string;
  timeFlexible: boolean;
  maxPlayers: number;
  currentPlayers: number;
  skillLevel: string | null;
  distanceKm?: number | null;
  depositAmount: number;
  visibility: string;
  locationText: string | null;
  status: string;
  creator: {
    id: string;
    displayName: string | null;
    photoUrl: string | null;
    skillLevel: string | null;
  };
  groupName: string | null;
  groupMemberCount: number | null;
};

type MatchesResponse = {
  matches: Match[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

type MyCreatedMatchesResponse = {
  matches: Match[];
};

type MyJoinRequest = {
  id?: string;
  matchId?: string;
  status?: string;
  match?: unknown;
  matchDetails?: unknown;
};

type MyJoinRequestsResponse = {
  joinRequests?: MyJoinRequest[];
  requests?: MyJoinRequest[];
  data?: {
    joinRequests?: MyJoinRequest[];
    requests?: MyJoinRequest[];
  };
};

type Sport = {
  id: string | number;
  name: string;
};

type SportsResponse = {
  sports: Sport[];
};

type CreateMatchForm = {
  title: string;
  sport: string;
  matchType: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  timeFlexible: boolean;
  maxPlayers: string;
  skillLevel: string;
  depositAmount: string;
  visibility: string;
  locationText: string;
  city: string;
};

const SKILL_LEVEL_FILTERS = [
  { label: "All skill levels", value: "" },
  { label: "Beginner", value: "beginner" },
  { label: "Intermediate", value: "intermediate" },
  { label: "Advanced", value: "advanced" },
  { label: "All levels", value: "all_levels" },
];

const MATCH_TYPE_FILTERS = [
  { label: "All match types", value: "" },
  { label: "Casual", value: "casual" },
  { label: "Competitive", value: "competitive" },
  { label: "Practice", value: "practice" },
];

const VISIBILITY_FILTERS = [
  { label: "All visibility", value: "" },
  { label: "Public", value: "public" },
  { label: "Group only", value: "group_only" },
  { label: "Private", value: "private" },
];

const CAROUSEL_INTERVAL_MS = 5000;

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isValidLocalDate(dateString: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }

  const parsedDate = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return false;
  }

  const normalizedDate = [
    parsedDate.getFullYear(),
    String(parsedDate.getMonth() + 1).padStart(2, "0"),
    String(parsedDate.getDate()).padStart(2, "0"),
  ].join("-");

  return normalizedDate === dateString;
}

function getInitialForm(): CreateMatchForm {
  return {
    title: "",
    sport: "",
    matchType: "casual",
    matchDate: getLocalDate(),
    startTime: "17:00",
    endTime: "18:00",
    timeFlexible: false,
    maxPlayers: "4",
    skillLevel: "beginner",
    depositAmount: "0",
    visibility: "public",
    locationText: "",
    city: "",
  };
}

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(time: string | null) {
  if (!time) return "Flexible time";
  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatTimeRange(startTime: string | null, endTime: string | null) {
  if (!startTime) return "Flexible time";
  return `${formatTime(startTime)}${endTime ? ` – ${formatTime(endTime)}` : ""}`;
}

function formatSkillLevel(level: string | null | undefined) {
  if (typeof level !== "string" || !level.trim()) return "Not specified";
  return level
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getVisualStyle(sport: string) {
  const normalizedSport = sport.trim().toLowerCase();

  const sportImages: Record<string, string> = {
    badminton: "/assets/1_badminton.jpeg",
    basketball: "/assets/1_basketball.jpeg",
    cycling: "/assets/1_cycle.jpeg",
    cycle: "/assets/1_cycle.jpeg",
    football: "/assets/1_football.jpeg",
    pickleball: "/assets/1_pickleball.jpeg",
    "table tennis": "/assets/1_tabletennis.jpeg",
    tabletennis: "/assets/1_tabletennis.jpeg",
    tennis: "/assets/1_tennis.jpeg",
    gym: "/assets/1_gym.jpeg",
    cricket: "/assets/1_cricket.jpeg",
    swimming: "/assets/1_swimming.jpeg",
    running: "/assets/1_running.jpeg",
    trekking: "/assets/1_trekking.jpeg",
    yoga: "/assets/1_yoga.jpeg",
    volleyball: "/assets/1_volleyball.jpeg",
  };

  return {
    image: sportImages[normalizedSport] ?? null,
    tag: normalizedSport.toUpperCase(),
  };
}

function isMatchEnded(match: Match) {
  if (!match.matchDate) return false;
  const datePart = String(match.matchDate).slice(0, 10);
  const timeRaw = String(match.endTime || match.startTime || "23:59").slice(0, 5);
  const timePart = /^\d{2}:\d{2}$/.test(timeRaw) ? timeRaw : "23:59";
  const endMs = Date.parse(`${datePart}T${timePart}:00+05:30`);
  if (Number.isNaN(endMs)) return false;
  return endMs < Date.now();
}

function getMatchDisplayStatus(match: Match) {
  const normalized = String(match.status || "").toLowerCase();
  if ((normalized === "open" || normalized === "full") && isMatchEnded(match)) {
    return "Ended";
  }
  return formatSkillLevel(match.status);
}

function getSpotsText(match: Match) {
  if (isMatchEnded(match)) return "Match ended";

  const spotsLeft = Math.max(match.maxPlayers - match.currentPlayers, 0);

  if (spotsLeft === 0) return "Full";

  return `${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} left`;
}

function normalizeMatchValue(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getMatchFingerprint(match: Match) {
  return JSON.stringify([
    normalizeMatchValue(match.title),
    normalizeMatchValue(match.sport),
    normalizeMatchValue(match.matchDate),
    normalizeMatchValue(match.startTime),
    normalizeMatchValue(match.endTime),
    normalizeMatchValue(match.locationText),
    normalizeMatchValue(match.matchType),
    normalizeMatchValue(match.skillLevel),
    normalizeMatchValue(match.maxPlayers),
    normalizeMatchValue(match.currentPlayers),
    normalizeMatchValue(match.depositAmount),
    normalizeMatchValue(match.visibility),
  ]);
}

function extractMatch(value: unknown): Match | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;

  const nested = record.match ?? record.matchDetails ?? record.data;

  if (nested && nested !== value) {
    const extracted = extractMatch(nested);

    if (extracted) return extracted;
  }

  const hasRequiredFields =
    typeof record.id === "string" &&
    typeof record.title === "string" &&
    typeof record.sport === "string" &&
    typeof record.matchDate === "string" &&
    (typeof record.startTime === "string" || record.startTime === null) &&
    (typeof record.endTime === "string" || record.endTime === null) &&
    typeof record.maxPlayers === "number" &&
    typeof record.currentPlayers === "number";

  return hasRequiredFields ? (record as unknown as Match) : null;
}

function getJoinRequests(value: unknown): MyJoinRequest[] {
  if (Array.isArray(value)) {
    return value as MyJoinRequest[];
  }

  if (!value || typeof value !== "object") {
    return [];
  }

  const response = value as MyJoinRequestsResponse;

  if (Array.isArray(response.joinRequests)) {
    return response.joinRequests;
  }

  if (Array.isArray(response.requests)) {
    return response.requests;
  }

  if (Array.isArray(response.data?.joinRequests)) {
    return response.data.joinRequests;
  }

  if (Array.isArray(response.data?.requests)) {
    return response.data.requests;
  }

  return [];
}

function isActiveJoinRequest(request: MyJoinRequest) {
  const status = request.status?.toLowerCase();

  return status === "pending" || status === "accepted";
}

function useMediaQuery(query: string, initial = false) {
  const [matches, setMatches] = useState(initial);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);

    update();
    media.addEventListener("change", update);

    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

export default function PlayClient({ initialPlayCallId }: { initialPlayCallId?: string }) {
  const router = useRouter();
  const { city, coords, requestLocation, geoStatus, geoMessage } = useLocationPreference();
  const [activeSport, setActiveSport] = useState("");
  const [activeSkillLevel, setActiveSkillLevel] = useState("");
  const [activeMatchType, setActiveMatchType] = useState("");
  const [activeVisibility, setActiveVisibility] = useState("");
  const [sortMode, setSortMode] = useState("soonest");

  const [matches, setMatches] = useState<Match[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [swipeNotice, setSwipeNotice] = useState("");
  const [swipeStart, setSwipeStart] = useState<{ x: number; y: number } | null>(null);
  const [swipeHandled, setSwipeHandled] = useState(false);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  const [requestedMatches, setRequestedMatches] = useState<Match[]>([]);
  const [loadingJoinRequests, setLoadingJoinRequests] = useState(true);

  const [createdMatches, setCreatedMatches] = useState<Match[]>([]);
  const [loadingCreatedMatches, setLoadingCreatedMatches] = useState(true);
  const [createdMatchesError, setCreatedMatchesError] = useState("");

  const [sports, setSports] = useState<Sport[]>([]);
  const [loadingSports, setLoadingSports] = useState(false);

  const [showCreateMatch, setShowCreateMatch] = useState(Boolean(initialPlayCallId));
  const [creatingMatch, setCreatingMatch] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");
  const [createForm, setCreateForm] =
    useState<CreateMatchForm>(getInitialForm);
  const [playCallContext, setPlayCallContext] = useState<PlayCall | null>(null);
  const [playCallLoading, setPlayCallLoading] = useState(Boolean(initialPlayCallId));

  // Request IDs prevent older/duplicated requests from overwriting newer data.
  // This is especially useful when React Strict Mode runs effects twice in dev.
  const matchesRequestId = useRef(0);
  const createdMatchesRequestId = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function loadAvailableSports() {
      try {
        const user = await waitForAuthUser();

        if (!user || cancelled) return;

        const token = await user.getIdToken();

        if (cancelled) return;

        const response = await api<SportsResponse>("/api/v1/sports", {
          token,
        });

        if (!cancelled) {
          const availableSports = Array.isArray(response.sports)
            ? response.sports
            : [];

          setSports(availableSports);

          setCreateForm((current) => ({
            ...current,
            sport:
              availableSports.find(
                (sport) => sport.name === current.sport
              )?.name ??
              availableSports[0]?.name ??
              "",
          }));
        }
      } catch {
        // The create-match modal handles its own loading errors.
      }
    }

    void loadAvailableSports();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!initialPlayCallId) return;
    let cancelled = false;

    void (async () => {
      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace("/signin");
          return;
        }
        const call = await fetchPlayCall(token, initialPlayCallId);
        if (call.status !== "accepted" || call.direction !== "outgoing") {
          throw new Error("Only an accepted Play Call you sent can create a match.");
        }
        if (cancelled) return;
        setPlayCallContext(call);
        setCreateForm((current) => ({
          ...current,
          sport: call.sport.name,
          title: `${call.sport.name} with ${call.recipient?.displayName || "your connection"}`,
          maxPlayers: "2",
        }));
      } catch (error) {
        if (!cancelled) {
          setCreateError(error instanceof Error ? error.message : "Could not load this Play Call.");
        }
      } finally {
        if (!cancelled) setPlayCallLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialPlayCallId, router]);

  const loadMatches = useCallback(
    async (requestedPage: number, append = false) => {
      const requestId = ++matchesRequestId.current;

      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setError("");
        }

        // Wait for Firebase auth to initialise before asking for a token.
        const user = await waitForAuthUser();
        const token = user ? await user.getIdToken() : null;

        if (requestId !== matchesRequestId.current) return;

        if (!token) {
          setMatches([]);
          setHasMore(false);
          setPage(1);
          setError("Please sign in to find games near you.");
          return;
        }

        const params = new URLSearchParams({
          page: String(requestedPage),
          limit: "10",
          sort: sortMode === "nearest" && !coords ? "soonest" : sortMode,
        });
        if (sortMode === "nearest" && coords) {
          params.set("lat", String(coords.lat));
          params.set("lng", String(coords.lng));
        }
        if (city.trim()) params.set("city", city.trim());

        if (activeSport) params.set("sport", activeSport);
        if (activeSkillLevel) params.set("skill_level", activeSkillLevel);
        if (activeMatchType) params.set("match_type", activeMatchType);
        if (activeVisibility) params.set("visibility", activeVisibility);

        const data = await api<MatchesResponse>(
          `/api/v1/matches/feed?${params.toString()}`,
          { token }
        );

        // Ignore responses from older requests, such as previous filters.
        if (requestId !== matchesRequestId.current) return;

        const feedMatches = Array.isArray(data.matches) ? data.matches : [];

        setMatches((current) => {
          if (!append) return feedMatches;

          const existingIds = new Set(
            current.map((match) => String(match.id))
          );

          const newMatches = feedMatches.filter(
            (match) => !existingIds.has(String(match.id))
          );

          return [...current, ...newMatches];
        });

        setHasMore(data.pagination?.hasMore ?? false);
        setPage(data.pagination?.page ?? requestedPage);
        setError("");
      } catch (err) {
        if (requestId !== matchesRequestId.current) return;

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load matches. Please try again."
        );

        // Preserve already-loaded cards if a refresh fails.
        // On an initial failure, the empty state below displays the error.
      } finally {
        // An older request must not stop the newer request's loading state.
        if (requestId === matchesRequestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [
      activeSport,
      activeSkillLevel,
      activeMatchType,
      activeVisibility,
      sortMode,
      coords,
      city,
    ]
  );

  const loadMyCreatedMatches = useCallback(async () => {
    const requestId = ++createdMatchesRequestId.current;

    try {
      setLoadingCreatedMatches(true);
      setCreatedMatchesError("");

      // Avoid requesting before the Firebase user is ready.
      const user = await waitForAuthUser();
      const token = user ? await user.getIdToken() : null;

      if (requestId !== createdMatchesRequestId.current) return;

      if (!token) {
        setCreatedMatches([]);
        setCreatedMatchesError("Please sign in to view your created matches.");
        return;
      }

      const data = await api<MyCreatedMatchesResponse>(
        "/api/v1/matches/my/created",
        { token }
      );

      if (requestId !== createdMatchesRequestId.current) return;

      setCreatedMatches(Array.isArray(data.matches) ? data.matches : []);
      setCreatedMatchesError("");
    } catch (err) {
      if (requestId !== createdMatchesRequestId.current) return;

      setCreatedMatchesError(
        err instanceof Error
          ? err.message
          : "Unable to load your created matches."
      );

      // Do not clear previously loaded matches just because refresh failed.
    } finally {
      if (requestId === createdMatchesRequestId.current) {
        setLoadingCreatedMatches(false);
      }
    }
  }, []);

  const loadMyJoinRequests = useCallback(async () => {
    const user = await waitForAuthUser();
    const token = user ? await user.getIdToken() : null;

    if (!token) {
      setJoinedIds([]);
      setRequestedMatches([]);
      setLoadingJoinRequests(false);
      return;
    }

    setLoadingJoinRequests(true);

    try {
      const response = await api<unknown>(
        "/api/v1/matches/my/join-requests",
        { token }
      );

      const requests = getJoinRequests(response);
      const activeRequests = requests.filter(isActiveJoinRequest);

      const matchIds = Array.from(
        new Set(
          activeRequests
            .map((request) => {
              const embeddedMatch =
                extractMatch(request.match) ??
                extractMatch(request.matchDetails);

              return request.matchId ?? embeddedMatch?.id;
            })
            .filter(
              (id): id is string =>
                typeof id === "string" && id.length > 0
            )
        )
      );

      setJoinedIds(matchIds);

      const recoveredMatches: Match[] = [];
      const recoveredIds = new Set<string>();

      for (const request of activeRequests) {
        const embeddedMatch =
          extractMatch(request.match) ??
          extractMatch(request.matchDetails);

        if (embeddedMatch && !recoveredIds.has(embeddedMatch.id)) {
          recoveredMatches.push(embeddedMatch);
          recoveredIds.add(embeddedMatch.id);
        }
      }

      const missingIds = matchIds.filter(
        (matchId) =>
          !matches.some((match) => match.id === matchId) &&
          !recoveredIds.has(matchId)
      );

      const fetchedMatches = await Promise.all(
        missingIds.map(async (matchId) => {
          try {
            const detail = await api<unknown>(
              `/api/v1/matches/${encodeURIComponent(matchId)}`,
              { token }
            );

            return extractMatch(detail);
          } catch {
            return null;
          }
        })
      );

      for (const match of fetchedMatches) {
        if (match && !recoveredIds.has(match.id)) {
          recoveredMatches.push(match);
          recoveredIds.add(match.id);
        }
      }

      setRequestedMatches(recoveredMatches);
    } finally {
      setLoadingJoinRequests(false);
    }
  }, [matches]);

  useEffect(() => {
  void Promise.resolve().then(() => loadMatches(1));
}, [loadMatches]);

useEffect(() => {
  void Promise.resolve().then(() => loadMyCreatedMatches());
}, [loadMyCreatedMatches]);

  useEffect(() => {
    let cancelled = false;

    async function restoreJoinRequests() {
      try {
        await loadMyJoinRequests();
      } catch (err) {
        if (!cancelled) {
          console.error("Unable to restore join-request status:", err);
        }
      }
    }

    void restoreJoinRequests();

    return () => {
      cancelled = true;
    };
  }, [loadMyJoinRequests]);

  async function openCreateMatch() {
    setCreateError("");
    setCreateSuccess("");

    // Reuse the loaded list and ensure the select has a valid value.
    if (sports.length > 0) {
      setCreateForm((current) => ({
        ...current,
        sport: sports.some((sport) => sport.name === current.sport)
          ? current.sport
          : sports[0].name,
      }));
      setShowCreateMatch(true);
      return;
    }

    setShowCreateMatch(true);
    setLoadingSports(true);

    try {
      const user = await waitForAuthUser();

      if (!user) {
        setShowCreateMatch(false);
        router.push("/signin");
        return;
      }

      const token = await user.getIdToken();

      const response = await api<SportsResponse>("/api/v1/sports", {
        token,
      });

      if (!response.sports?.length) {
        throw new Error("No sports are currently available.");
      }

      setSports(response.sports);

      setCreateForm((current) => ({
        ...current,
        sport: response.sports.some(
          (sport) => sport.name === current.sport
        )
          ? current.sport
          : response.sports[0].name,
      }));
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : "Unable to load available sports."
      );
    } finally {
      setLoadingSports(false);
    }
  }

  function updateCreateField(
    field: keyof CreateMatchForm,
    value: string | boolean
  ) {
    setCreateForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleCreateMatch(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setCreateError("");
    setCreateSuccess("");

    if (creatingMatch) return;

    if (
      !createForm.sport ||
      !sports.some((sport) => sport.name === createForm.sport)
    ) {
      setCreateError("Please select an available sport.");
      return;
    }

    const title = createForm.title.trim();

    if (!title) {
      setCreateError("Please enter a match title.");
      return;
    }

    if (title.length > 120) {
      setCreateError("Match title must be 120 characters or fewer.");
      return;
    }

    if (!["casual", "competitive"].includes(createForm.matchType)) {
      setCreateError("Please select a valid match type.");
      return;
    }

    if (
      !["beginner", "intermediate", "advanced", "all_levels"].includes(
        createForm.skillLevel
      )
    ) {
      setCreateError("Please select a valid skill level.");
      return;
    }

    if (!["public", "private"].includes(createForm.visibility)) {
      setCreateError("Please select a valid visibility setting.");
      return;
    }

    if (!isValidLocalDate(createForm.matchDate)) {
      setCreateError("Please choose a valid match date.");
      return;
    }

    const today = getLocalDate();

    if (createForm.matchDate < today) {
      setCreateError("Please choose today or a future date.");
      return;
    }

    const validTime = (time: string) =>
      /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

    if (
      !createForm.timeFlexible && (!validTime(createForm.startTime) || !validTime(createForm.endTime))
    ) {
      setCreateError("Please enter a valid start and end time.");
      return;
    }

    if (!createForm.timeFlexible && createForm.endTime <= createForm.startTime) {
      setCreateError("End time must be later than start time.");
      return;
    }

    // Avoid allowing a same-day match that has already started.
    if (createForm.matchDate === today && !createForm.timeFlexible) {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;

      if (createForm.startTime <= currentTime) {
        setCreateError(
          "Start time must be later than the current time for today's match."
        );
        return;
      }
    }

    const maxPlayers = Number(createForm.maxPlayers);

    if (
      !createForm.maxPlayers.trim() ||
      !Number.isInteger(maxPlayers) ||
      maxPlayers < 2
    ) {
      setCreateError("Maximum players must be a whole number of at least 2.");
      return;
    }

    const depositText = createForm.depositAmount.trim();
    const depositAmount = Number(depositText);

    if (
      !depositText ||
      !/^\d+(?:\.\d{1,2})?$/.test(depositText) ||
      !Number.isFinite(depositAmount) ||
      depositAmount < 0
    ) {
      setCreateError(
        "Deposit must be a non-negative amount with up to 2 decimal places."
      );
      return;
    }

    const locationText = createForm.locationText.trim();

    if (locationText.length > 250) {
      setCreateError("Location must be 250 characters or fewer.");
      return;
    }

    try {
      setCreatingMatch(true);

      const user = await waitForAuthUser();

      if (!user) {
        router.push("/signin");
        return;
      }

      const token = await user.getIdToken();

      const matchDetails = {
        sportName: createForm.sport,
        title,
        matchType: createForm.matchType,
        matchDate: createForm.matchDate,
        startTime: createForm.startTime,
        endTime: createForm.endTime,
        timeFlexible: createForm.timeFlexible,
        maxPlayers,
        skillLevel: createForm.skillLevel,
        depositAmount,
        visibility: createForm.visibility,
        locationText,
        city: createForm.city.trim(),
      };

      if (initialPlayCallId) {
        const created = await createMatchFromPlayCall(token, initialPlayCallId, matchDetails);
        setCreateSuccess("Match created and linked to your Play Call.");
        router.push(`/play/${encodeURIComponent(created.match.id)}`);
        return;
      }

      await api("/api/v1/matches", { method: "POST", token, body: matchDetails });

      setCreateSuccess("Match created successfully!");

      setCreateForm({
        ...getInitialForm(),
        sport: sports[0]?.name ?? "",
      });

      setShowCreateMatch(false);
      setCreateError("");

      void loadMyCreatedMatches();

      const hadActiveFilters = Boolean(
        activeSport ||
          activeSkillLevel ||
          activeMatchType ||
          activeVisibility
      );

      setActiveSport("");
      setActiveSkillLevel("");
      setActiveMatchType("");
      setActiveVisibility("");

      // If filters were active, the filter state changes trigger a new feed
      // request through the effect. Otherwise explicitly refresh the feed.
      if (!hadActiveFilters) {
        void loadMatches(1);
      }
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : "Unable to create the match. Please try again."
      );
    } finally {
      setCreatingMatch(false);
    }
  }
async function handleJoin(matchId: string) {
  try {
    setJoiningId(matchId);
    setError("");
    setSwipeNotice("");

    const token = await getAuthToken();

    if (!token) {
      router.push("/signin");
      return;
    }

    const joinMatch = async () => {
      const response = await api<{
        joinRequest?: { id?: string; matchId?: string };
      }>(`/api/v1/matches/${encodeURIComponent(matchId)}/join`, {
        method: "POST",
        token,
      });
      if (!response.joinRequest?.id || response.joinRequest.matchId !== matchId) {
        throw new Error("PACEE could not confirm that your join request was saved. Check your activity and try again.");
      }
      return response;
    };

    const joined = await requestPlayJoinWithPayments({
      matchId,
      join: joinMatch,
      api: (path, options) => api(path, { ...options, token }),
    });
    if (!joined) return;

    setJoinedIds((current) =>
      current.includes(matchId) ? current : [...current, matchId]
    );
    setSwipeNotice("Join request saved to your PACEE activity.");

    await loadMyJoinRequests();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to send the join request."
    );
  } finally {
    setJoiningId(null);
    setSwipeOffset(0);
  }
}

async function handleDismiss(matchId: string) {
  try {
    setDismissingId(matchId);
    setError("");
    setSwipeNotice("");

    const token = await getAuthToken();
    if (!token) {
      router.push("/signin");
      return;
    }

    const result = await api<{
      dismissed?: boolean;
      record?: { user_id: string; match_id: string; created_at: string };
    }>(`/api/v1/matches/${encodeURIComponent(matchId)}/dismiss`, {
      method: "POST",
      token,
    });

    if (!result.dismissed || !result.record?.match_id) {
      throw new Error("PACEE could not confirm that your pass was saved. Try again.");
    }

    setMatches((current) => current.filter((match) => match.id !== matchId));
    setSwipeNotice("Pass saved to your PACEE activity.");
  } catch (err) {
    setError(err instanceof Error ? err.message : "Unable to save your pass.");
  } finally {
    setDismissingId(null);
    setSwipeOffset(0);
  }
}

  const ownMatchIds = new Set(
    createdMatches.map((match) => String(match.id))
  );

  const uniqueMatches = new Map<string, Match>();
  const seenFingerprints = new Set<string>();

  for (const match of [...matches, ...requestedMatches]) {
    const matchId = String(match.id);

    if (ownMatchIds.has(matchId)) continue;

    const fingerprint = getMatchFingerprint(match);

    if (
      uniqueMatches.has(matchId) ||
      seenFingerprints.has(fingerprint)
    ) {
      continue;
    }

    uniqueMatches.set(matchId, match);
    seenFingerprints.add(fingerprint);
  }

  // Discover Matches should only show matches scheduled for today or later.
  // Compare local calendar-date strings to avoid UTC timezone shifts.
  const today = getLocalDate();

  const discoveryMatches = Array.from(uniqueMatches.values()).filter(
    (match) => {
      if (!match.matchDate || !isValidLocalDate(match.matchDate)) {
        return false;
      }

      return match.matchDate >= today;
    }
  );

  const visibleMatches = discoveryMatches.filter((match) => {
    if (
      activeSport &&
      match.sport?.trim().toLowerCase() !==
        activeSport.trim().toLowerCase()
    ) {
      return false;
    }

    if (
      activeSkillLevel &&
      match.skillLevel?.toLowerCase() !== activeSkillLevel.toLowerCase()
    ) {
      return false;
    }

    if (
      activeMatchType &&
      match.matchType?.toLowerCase() !== activeMatchType.toLowerCase()
    ) {
      return false;
    }

    if (
      activeVisibility &&
      match.visibility?.toLowerCase() !== activeVisibility.toLowerCase()
    ) {
      return false;
    }

    return true;
  });

  const swipeMatches = visibleMatches.filter(
    (match) => !joinedIds.includes(match.id),
  );
  const currentSwipeMatch = swipeMatches[0] ?? null;
  const nextSwipeMatch = swipeMatches[1] ?? null;
  const swipeBusy = joiningId !== null || dismissingId !== null;

  useEffect(() => {
    if (loading || loadingMore || error || !hasMore || swipeMatches.length > 2) {
      return;
    }

    const timer = window.setTimeout(() => {
      void loadMatches(page + 1, true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [error, hasMore, loadMatches, loading, loadingMore, page, swipeMatches.length]);

  const visibleCreatedMatches = activeSport
    ? createdMatches.filter(
        (match) =>
          match.sport?.trim().toLowerCase() ===
          activeSport.trim().toLowerCase()
      )
    : createdMatches;

  // ----- My Created Matches carousel (presentation only) -----
  const isDesktop = useMediaQuery("(min-width: 1024px)", true);
  const isTablet = useMediaQuery("(min-width: 640px)", true);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const perView = isDesktop ? 3 : isTablet ? 2 : 1;
  const createdCount = visibleCreatedMatches.length;
  const maxCarouselIndex = Math.max(0, createdCount - perView);
  const canSlide = maxCarouselIndex > 0;

  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselHovered, setCarouselHovered] = useState(false);
  const [carouselFocused, setCarouselFocused] = useState(false);

  const activeCarouselIndex = Math.min(carouselIndex, maxCarouselIndex);

  // useEffect(() => {
  //   setCarouselIndex((current) => Math.min(current, maxCarouselIndex));
  // }, [maxCarouselIndex]);

  const carouselPaused =
    carouselHovered || carouselFocused || reducedMotion || !canSlide;

  useEffect(() => {
    if (carouselPaused) return;

    const timer = window.setTimeout(() => {
      setCarouselIndex(
        activeCarouselIndex >= maxCarouselIndex ? 0 : activeCarouselIndex + 1
      );
    }, CAROUSEL_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [carouselPaused, activeCarouselIndex, maxCarouselIndex]);

  function showPreviousCreated() {
    setCarouselIndex(
      activeCarouselIndex <= 0 ? maxCarouselIndex : activeCarouselIndex - 1
    );
  }

  function showNextCreated() {
    setCarouselIndex(
      activeCarouselIndex >= maxCarouselIndex ? 0 : activeCarouselIndex + 1
    );
  }

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 18,
  }}
>
  <div className="eyebrow">Play on PACEE</div>

  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      padding: "9px 16px",
      borderRadius: 999,
      background: "#fff0cc",
      border: "1px solid #e8bd68",
      color: "#805000",
      fontSize: 12,
      fontWeight: 900,
      letterSpacing: "0.09em",
      textTransform: "uppercase",
      boxShadow: "0 4px 14px rgba(138, 87, 0, 0.16)",
    }}
  >
    <span
      aria-hidden="true"
      style={{
        width: 9,
        height: 9,
        borderRadius: "50%",
        background: "#d89520",
        boxShadow: "0 0 0 3px rgba(216, 149, 32, 0.18)",
      }}
    />
    Swipe to discover
  </span>
</div>

          <h1>Find something to play.</h1>

          <p className="subhead">
            Join a match near you, or host one in seconds.
          </p>
        </div>
      </section>

      {createSuccess && (
        <div
          role="status"
          style={{
            maxWidth: 1200,
            margin: "16px auto",
            padding: "12px 20px",
            color: "#176b3a",
            background: "#e9f8ee",
            borderRadius: 8,
          }}
        >
          {createSuccess}
        </div>
      )}

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          <section
            aria-labelledby="my-created-matches-title"
            style={{ marginBottom: 40 }}
            onMouseEnter={() => setCarouselHovered(true)}
            onMouseLeave={() => setCarouselHovered(false)}
            onFocus={(event) => {
              let keyboardFocus = true;

              try {
                keyboardFocus = (event.target as HTMLElement).matches(
                  ":focus-visible"
                );
              } catch {
                // Keep the safe default in browsers without :focus-visible.
              }

              if (keyboardFocus) setCarouselFocused(true);
            }}
            onBlur={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null
                )
              ) {
                setCarouselFocused(false);
              }
            }}
          >
            <div className={carouselStyles.header}>
              <div>
                <h2
                  id="my-created-matches-title"
                  style={{ margin: 0, fontSize: 26 }}
                >
                  My Created Matches
                </h2>

                <p style={{ margin: "6px 0 0", color: "#666" }}>
                  Matches you have organized appear here.
                </p>
              </div>

              <div className={carouselStyles.actions}>
                {!loadingCreatedMatches && canSlide && (
                  <div className={carouselStyles.arrows}>
                    <button
                      type="button"
                      className={carouselStyles.arrow}
                      onClick={showPreviousCreated}
                      aria-label="Previous created matches"
                      aria-controls="my-created-matches-track"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 18 18"
                        fill="none"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path
                          d="M11 4 6 9l5 5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>

                    <button
                      type="button"
                      className={carouselStyles.arrow}
                      onClick={showNextCreated}
                      aria-label="Next created matches"
                      aria-controls="my-created-matches-track"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 18 18"
                        fill="none"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path
                          d="m7 4 5 5-5 5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void loadMyCreatedMatches()}
                  disabled={loadingCreatedMatches}
                >
                  {loadingCreatedMatches ? (
  <Loader variant="button" label="Refreshing..." />
) : (
  "Refresh"
)}
                </button>
              </div>
            </div>

            {createdMatchesError && (
              <div
                role="alert"
                className="empty-state"
                style={{ marginBottom: 20 }}
              >
                <p>{createdMatchesError}</p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void loadMyCreatedMatches()}
                  disabled={loadingCreatedMatches}
                >
                  Try again
                </button>
              </div>
            )}

            {loadingCreatedMatches ? (
  <Loader variant="section" label="Loading your matches..." />
) : visibleCreatedMatches.length === 0 ? (
              !createdMatchesError && (
                <div className="empty-state">
                  <p>You haven&apos;t created any matches yet.</p>
                </div>
              )
            ) : (
              <div className={carouselStyles.viewport}>
                <div
                  id="my-created-matches-track"
                  className={carouselStyles.track}
                  style={
                    {
                      "--per-view": perView,
                      "--index": activeCarouselIndex,
                    } as React.CSSProperties
                  }
                >
                  {visibleCreatedMatches.map((match, matchIndex) => {
                    const visual = getVisualStyle(match.sport);
                    const inView =
                      matchIndex >= activeCarouselIndex &&
                      matchIndex < activeCarouselIndex + perView;

                    return (
                      <div
                        key={match.id}
                        className={carouselStyles.slide}
                        aria-hidden={inView ? undefined : true}
                        ref={(element) => {
                          if (!element) return;

                          if (inView) element.removeAttribute("inert");
                          else element.setAttribute("inert", "");
                        }}
                      >
                        <article
                          className={`listing-card ${carouselStyles.card}`}
                        >
                          <Link
                            href={`/play/${match.id}`}
                            aria-label={`View details for ${match.title}`}
                            style={{
                              display: "block",
                              color: "inherit",
                              textDecoration: "none",
                              cursor: "pointer",
                            }}
                          >
                            <div
  className="visual"
  style={{ position: "relative", overflow: "hidden" }}
>
                              {visual.image && (
                                <img
                                  src={visual.image}
                                  alt={`${match.sport} match`}
                                  loading="lazy"
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    display: "block",
                                  }}
                                />
                              )}

                              <span className="visual-tag">
                                {visual.tag}
                              </span>
                            </div>
                          </Link>

                          <div className="body">
                            <Link
                              href={`/play/${match.id}`}
                              style={{
                                color: "inherit",
                                textDecoration: "none",
                              }}
                            >
                              <h3>{match.title}</h3>

                              <div className="match-card-meta">
                                <span>{match.sport}</span>
                                <span>
                                  {match.matchType.replace(/_/g, " ")}
                                </span>
                                <span>
                                  Skill: {formatSkillLevel(match.skillLevel)}
                                </span>
                                <span>{match.visibility}</span>
                              </div>

                              <div className="info">
                                {formatDate(match.matchDate)} ·{" "}
                                {formatTimeRange(match.startTime, match.endTime)} · ₹
                                {match.depositAmount}
                              </div>
                            </Link>

                            <div className="bottom">
                              <span>
                                <b>{getSpotsText(match)}</b>
                                <br />
                                <small>
                                  {match.locationText ||
                                    "Location to be shared"}
                                </small>
                                <br />
                                <small>
                                  Status: {getMatchDisplayStatus(match)}
                                </small>
                              </span>

                              <Link
                                href={`/play/${match.id}`}
                                className="btn btn-primary"
                              >
                                View Match →
                              </Link>
                            </div>
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <div
            style={{
              borderTop: "1px solid #e5e5e0",
              marginBottom: 32,
            }}
          />

          <div style={{ marginBottom: 24 }}>
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--font-display, 'Barlow Condensed', sans-serif)",
                fontSize: "clamp(30px, 3.4vw, 38px)",
                fontWeight: 800,
                letterSpacing: "-0.01em",
                lineHeight: 1.05,
              }}
            >
              Discover Matches
            </h2>

            <p style={{ margin: "8px 0 0", color: "var(--muted, #666)", fontSize: 16, lineHeight: 1.5 }}>
              Find upcoming games created by other players across your city.
            </p>
          </div>

          <div
            className="page-tools-filters"
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 14,
              marginBottom: 28,
            }}
          >
            <LocationControl />
            <FilterBar
              variant="dropdown"
              ariaLabel="Sort matches"
              labels={coords ? ["Soonest", "Nearest", "Reliable organizers"] : ["Soonest", "Reliable organizers"]}
              values={coords ? ["soonest", "nearest", "reliable_organizer"] : ["soonest", "reliable_organizer"]}
              activeValue={sortMode === "nearest" && !coords ? "soonest" : sortMode}
              onChange={setSortMode}
            />
            {!coords && <button className={playStyles.nearestLocationButton} type="button" onClick={() => void requestLocation()} disabled={geoStatus === "pending"}>
              {geoStatus === "pending" ? "Finding location…" : "Enable location for nearest"}
            </button>}
            {geoMessage && !coords && geoStatus !== "idle" && geoStatus !== "pending" && <span className={playStyles.locationStatus} role="status">{geoMessage}</span>}
            <FilterBar
              variant="dropdown"
              ariaLabel="Filter by sport"
              labels={["All sports", ...sports.map((sport) => sport.name)]}
              activeValue={activeSport}
              values={["", ...sports.map((sport) => sport.name)]}
              onChange={(value) => setActiveSport(value)}
            />

            <FilterBar
              variant="dropdown"
              ariaLabel="Filter by skill level"
              labels={SKILL_LEVEL_FILTERS.map((filter) => filter.label)}
              values={SKILL_LEVEL_FILTERS.map((filter) => filter.value)}
              activeValue={activeSkillLevel}
              onChange={setActiveSkillLevel}
            />

            <FilterBar
              variant="dropdown"
              ariaLabel="Filter by match type"
              labels={MATCH_TYPE_FILTERS.map((filter) => filter.label)}
              values={MATCH_TYPE_FILTERS.map((filter) => filter.value)}
              activeValue={activeMatchType}
              onChange={setActiveMatchType}
            />

            <FilterBar
              variant="dropdown"
              ariaLabel="Filter by visibility"
              labels={VISIBILITY_FILTERS.map((filter) => filter.label)}
              values={VISIBILITY_FILTERS.map((filter) => filter.value)}
              activeValue={activeVisibility}
              onChange={setActiveVisibility}
            />
          </div>

          <div className="quick-sport-chips" role="group" aria-label="Quick sport filters">
            {["", "Badminton", "Football", "Cricket", "Pickleball", "Tennis", "Basketball"].map((sportName) => {
              const isActive = activeSport.toLowerCase() === sportName.toLowerCase();
              return (
                <button
                  key={sportName || "all"}
                  type="button"
                  className={`quick-sport-chip${isActive ? " is-active" : ""}`}
                  aria-pressed={isActive}
                  onClick={() => setActiveSport(sportName)}
                >
                  {sportName || "All sports"}
                </button>
              );
            })}
          </div>

          {/* Discover has its own loading state; created-match requests no
              longer block this section from rendering. */}
          {loading ? (
            <div className="listing-grid">
              {Array.from({ length: 6 }).map((_, index) => (
                <article
                  key={index}
                  className="listing-card"
                  aria-hidden="true"
                >
                  <div
                    className="visual"
                    style={{ background: "#e8e6df", minHeight: 180 }}
                  />

                  <div className="body">
                    <div
                      style={{
                        height: 24,
                        width: "75%",
                        background: "#e8e6df",
                        borderRadius: 6,
                      }}
                    />

                    <div
                      style={{
                        height: 18,
                        width: "55%",
                        background: "#e8e6df",
                        borderRadius: 6,
                        marginTop: 12,
                      }}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : error && matches.length === 0 && swipeMatches.length === 0 ? (
            <div className="empty-state">
              <h3>Unable to load games</h3>
              <p>{error}</p>

              {error.toLowerCase().includes("sign in") && (
                <Link href="/signin" className="btn btn-primary">
                  Sign in →
                </Link>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void loadMatches(1)}
                style={{ marginLeft: 8 }}
              >
                Try again
              </button>
            </div>
          ) : swipeMatches.length === 0 ? (
            <div className="empty-state">
              <h3>No more games right now</h3>

              <p>
                {loadingJoinRequests
                  ? "Checking your previous join requests..."
                  : `There are no more upcoming ${
                      activeSport ? `${activeSport} ` : ""
                    }games matching your filters. Try changing a filter or load more games.`}
              </p>

              {hasMore && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void loadMatches(page + 1, true)}
                  disabled={loadingMore}
                >
                  {loadingMore ? (
  <Loader variant="button" label="Loading..." />
) : (
  "Load more"
)}
                </button>
              )}
            </div>
          ) : (
            <>
              {error && (
                <div className="empty-state" role="alert">
                  <p>{error}</p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void loadMatches(1)}
                    disabled={loading}
                  >
                    Try again
                  </button>
                </div>
              )}

              {currentSwipeMatch ? (() => {
                const match = currentSwipeMatch;
                const visual = getVisualStyle(match.sport);
                const full = match.currentPlayers >= match.maxPlayers;

                return (
                  <section className={playStyles.swipeSection} aria-label="Discover games">
                    <p className={playStyles.swipeInstructions}>
                      Swipe right to request a place, left to pass. Your choice is saved to your account.
                    </p>
                    <div className={playStyles.swipeDeck}>
                      {nextSwipeMatch ? <div className={playStyles.swipeCardBack} aria-hidden="true" /> : null}
                      <article
                        className={playStyles.swipeCard}
                        aria-roledescription="swipeable game card"
                        aria-label={`${match.title}, ${match.sport}, ${formatDate(match.matchDate)}`}
                        onPointerDown={(event) => {
                          if (swipeBusy || event.button !== 0) return;
                          setSwipeStart({ x: event.clientX, y: event.clientY });
                        }}
                        onPointerMove={(event) => {
                          const start = swipeStart;
                          if (!start || swipeBusy) return;
                          if (event.pointerType === "mouse" && event.buttons !== 1) return;
                          const dx = event.clientX - start.x;
                          const dy = event.clientY - start.y;
                          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.1) setSwipeOffset(dx);
                        }}
                        onPointerUp={(event) => {
                          const start = swipeStart;
                          setSwipeStart(null);
                          if (!start || swipeBusy) return;
                          const dx = event.clientX - start.x;
                          const dy = event.clientY - start.y;
                          if (Math.abs(dx) < 96 || Math.abs(dx) < Math.abs(dy) * 1.25) {
                            setSwipeOffset(0);
                            return;
                          }
                          setSwipeHandled(true);
                          window.setTimeout(() => { setSwipeHandled(false); }, 0);
                          if (dx < 0) {
                            void handleDismiss(match.id);
                          } else if (full) {
                            setError("This game is full, so you cannot request a place.");
                            setSwipeOffset(0);
                          } else {
                            void handleJoin(match.id);
                          }
                        }}
                        onPointerCancel={() => {
                          setSwipeStart(null);
                          setSwipeOffset(0);
                        }}
                        onClickCapture={(event) => {
                          if (!swipeHandled) return;
                          event.preventDefault();
                          event.stopPropagation();
                        }}
                        style={{
                          transform: `translate3d(${swipeOffset}px, 0, 0) rotate(${swipeOffset / 24}deg)`,
                          transition: swipeStart ? "none" : undefined,
                        }}
                      >
                        <div className={`${playStyles.swipeStamp} ${swipeOffset < -20 ? playStyles.passStamp : ""}`} aria-hidden="true">
                          {swipeOffset < -20 ? "PASS" : swipeOffset > 20 ? "JOIN" : ""}
                        </div>
                        <Link className={playStyles.swipeVisual} href={`/play/${match.id}`} aria-label={`View details for ${match.title}`}>
                          {visual.image ? <img src={visual.image} alt={`${match.sport} match`} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : null}
                          <span className="visual-tag">{visual.tag}</span>
                          <span className={playStyles.swipeSport}>{match.sport}</span>
                        </Link>
                        <div className={playStyles.swipeBody}>
                          <div className={playStyles.swipeTitleRow}>
                            <div>
                              <p className={playStyles.swipeEyebrow}>{match.matchType.replace(/_/g, " ")} · {formatSkillLevel(match.skillLevel)}</p>
                              <h3>{match.title}</h3>
                            </div>
                            <span className={playStyles.swipeSpots}>{getSpotsText(match)}</span>
                          </div>
                          <p className={playStyles.swipeMeta}>{formatDate(match.matchDate)} · {formatTimeRange(match.startTime, match.endTime)}</p>
                          <p className={playStyles.swipeLocation}>{match.locationText || "Location to be shared"}{sortMode === "nearest" && formatDistanceKm(match.distanceKm) ? ` · ${formatDistanceKm(match.distanceKm)} away` : ""}</p>
                          <p className={playStyles.swipeHost}>Hosted by {match.creator.displayName || "PACEE player"}</p>
                          <Link className={playStyles.detailsLink} href={`/play/${match.id}`}>View game details</Link>
                        </div>
                      </article>
                    </div>
                    <div className={playStyles.swipeActions} aria-label="Choose what to do with this game">
                      <button type="button" className={playStyles.passButton} onClick={() => void handleDismiss(match.id)} disabled={swipeBusy} aria-label="Pass on this game">
                        Pass
                      </button>
                      <button type="button" className={playStyles.joinButton} onClick={() => void handleJoin(match.id)} disabled={swipeBusy || full}>
                        {joiningId === match.id ? <Loader variant="button" label="Saving..." /> : full ? "Match full" : "Request to join"}
                      </button>
                    </div>
                    <p className={playStyles.swipeHint} aria-live="polite">
                      {swipeNotice || (nextSwipeMatch ? `${swipeMatches.length} games in your deck` : "Last game in your deck")}
                    </p>
                  </section>
                );
              })() : null}

              <div className={playStyles.legacyMatchGrid}>
                {visibleMatches.map((match) => {
                  const visual = getVisualStyle(match.sport);
                  const joined = joinedIds.includes(match.id);
                  const joining = joiningId === match.id;

                  return (
                    <Reveal
                      as="article"
                      className="listing-card"
                      key={match.id}
                    >
                      <Link
                        href={`/play/${match.id}`}
                        aria-label={`View details for ${match.title}`}
                        style={{
                          display: "block",
                          color: "inherit",
                          textDecoration: "none",
                          cursor: "pointer",
                        }}
                      >
                        <div
                          className="visual"
                          style={{
                            position: "relative",
                            overflow: "hidden",
                            background: "#e8e6df",
                          }}
                        >
                          {visual.image && (
                            <img
                              src={visual.image}
                              alt={`${match.sport} match`}
                              loading="lazy"
                              style={{
                                position: "absolute",
                                inset: 0,
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                display: "block",
                              }}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                          <span className="visual-tag">{visual.tag}</span>
                        </div>
                      </Link>

                      <div className="body">
                        <Link
                          href={`/play/${match.id}`}
                          style={{
                            color: "inherit",
                            textDecoration: "none",
                          }}
                        >
                          <h3>{match.title}</h3>

                          <div className="match-card-meta">
                            <span>{match.sport}</span>
                            <span>{match.matchType.replace(/_/g, " ")}</span>
                            <span>Skill: {formatSkillLevel(match.skillLevel)}</span>
                            {sortMode === "nearest" && formatDistanceKm(match.distanceKm) && (
                              <span>{formatDistanceKm(match.distanceKm)} away</span>
                            )}
                            <span>{match.visibility}</span>
                          </div>

                          <div className="info">
                            {formatDate(match.matchDate)} ·{" "}
                            {formatTimeRange(match.startTime, match.endTime)} ·{" "}
                            {formatSkillLevel(match.skillLevel)} · ₹
                            {match.depositAmount}
                          </div>
                        </Link>

                        <div className="bottom">
                          <span>
                            <b>{getSpotsText(match)}</b>
                            <br />
                            <small>
                              {match.locationText || "Location to be shared"}
                            </small>
                          </span>

                          {joined ? (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled
                            >
                              Request sent
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => void handleJoin(match.id)}
                              disabled={
                                joining ||
                                match.currentPlayers >= match.maxPlayers
                              }
                            >
                              {joining ? (
  <Loader variant="button" label="Joining..." />
) : match.currentPlayers >= match.maxPlayers ? (
  "Match full"
) : (
  "Join →"
)}
                            </button>
                          )}
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>

              {hasMore && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: 32,
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void loadMatches(page + 1, true)}
                    disabled={loadingMore}
                  >
                    {loadingMore ? "Loading..." : "Load more"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Single floating action group; independent of match-list state. */}
        <div
          style={{
            position: "fixed",
            right: 24,
            bottom: 24,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <Link
            href="/groups"
            className="btn btn-secondary"
            style={{
              borderRadius: 999,
              padding: "14px 20px",
              background: "#fff",
              color: "#171715",
              boxShadow: "0 6px 20px rgba(0, 0, 0, 0.12)",
              textDecoration: "none",
            }}
          >
            <span aria-hidden="true">👥 </span>
            Groups
          </Link>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void openCreateMatch()}
            aria-label="Create a Match"
            style={{
              borderRadius: 999,
              padding: "14px 22px",
              boxShadow: "0 6px 20px rgba(0, 0, 0, 0.2)",
            }}
          >
            + Create a Match
          </button>
        </div>
      </section>

      {showCreateMatch && (
        <div
          className={carouselStyles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !creatingMatch) {
              setShowCreateMatch(false);
              setCreateError("");
            }
          }}
        >
          <section
            className={carouselStyles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-match-title"
          >
            <div className={carouselStyles.modalHeader}>
              <div>
                <h2
                  id="create-match-title"
                  className={carouselStyles.modalTitle}
                >
                  Create a Match
                </h2>

                <p className={carouselStyles.modalSubtitle}>
                  Set up your game and find people to play with.
                </p>
                {initialPlayCallId && playCallContext ? (
                  <p className={carouselStyles.modalSubtitle}>
                    From your accepted Play Call with {playCallContext.recipient?.displayName || "your connection"}
                    {playCallContext.format ? ` · ${playCallContext.format}` : ""}. They’ll be added to the match.
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                className={carouselStyles.modalClose}
                aria-label="Close create match form"
                disabled={creatingMatch}
                onClick={() => {
                  setShowCreateMatch(false);
                  setCreateError("");
                }}
              >
                ×
              </button>
            </div>

            {createError && (
              <div role="alert" className={carouselStyles.modalError}>
                {createError}
              </div>
            )}

            {playCallLoading ? (
              <Loader variant="section" label="Checking your accepted Play Call..." />
            ) : loadingSports ? (
  <Loader variant="section" label="Loading available sports..." />
) : (
              <form onSubmit={handleCreateMatch}>
                <div className={carouselStyles.formGrid}>
                  <label
                    className={`${carouselStyles.field} ${carouselStyles.span2}`}
                  >
                    Match title *
                    <input
                      name="title"
                      value={createForm.title}
                      onChange={(event) =>
                        updateCreateField("title", event.target.value)
                      }
                      placeholder="e.g. Saturday football game"
                      required
                      maxLength={120}
                      disabled={creatingMatch}
                      className={carouselStyles.input}
                    />
                  </label>

                  <div className={carouselStyles.field}>
                    <span>Sport *</span>
                    <FilterBar
                      variant="dropdown"
                      ariaLabel="Sport"
                      labels={
                        sports.length === 0
                          ? ["No sports available"]
                          : sports.map((sport) => sport.name)
                      }
                      values={
                        sports.length === 0
                          ? [""]
                          : sports.map((sport) => sport.name)
                      }
                      activeValue={createForm.sport}
                      onChange={(value) =>
                        updateCreateField("sport", value)
                      }
                      disabled={creatingMatch || sports.length === 0 || Boolean(initialPlayCallId)}
                    />
                  </div>

                  <label className={carouselStyles.field}>
                    Date *
                    <input
                      type="date"
                      name="matchDate"
                      value={createForm.matchDate}
                      min={getLocalDate()}
                      onChange={(event) =>
                        updateCreateField("matchDate", event.target.value)
                      }
                      required
                      disabled={creatingMatch}
                      className={carouselStyles.input}
                    />
                  </label>

                  <label className={carouselStyles.field}>
                    Start time{createForm.timeFlexible ? " (optional)" : " *"}
                    <input
                      type="time"
                      name="startTime"
                      value={createForm.startTime}
                      onChange={(event) =>
                        updateCreateField("startTime", event.target.value)
                      }
                      required={!createForm.timeFlexible}
                      disabled={creatingMatch}
                      className={carouselStyles.input}
                    />
                  </label>

                  <label className={carouselStyles.field}>
                    End time{createForm.timeFlexible ? " (optional)" : " *"}
                    <input
                      type="time"
                      name="endTime"
                      value={createForm.endTime}
                      onChange={(event) =>
                        updateCreateField("endTime", event.target.value)
                      }
                      required={!createForm.timeFlexible}
                      disabled={creatingMatch}
                      className={carouselStyles.input}
                    />
                  </label>

                  <div className={carouselStyles.field}>
                    <span>Match type *</span>
                    <FilterBar
                      variant="dropdown"
                      ariaLabel="Match type"
                      labels={["Casual", "Competitive"]}
                      values={["casual", "competitive"]}
                      activeValue={createForm.matchType}
                      onChange={(value) =>
                        updateCreateField("matchType", value)
                      }
                      disabled={creatingMatch}
                    />
                  </div>

                  <div className={carouselStyles.field}>
                    <span>Skill level *</span>
                    <FilterBar
                      variant="dropdown"
                      ariaLabel="Skill level"
                      labels={[
                        "Beginner",
                        "Intermediate",
                        "Advanced",
                        "All levels",
                      ]}
                      values={[
                        "beginner",
                        "intermediate",
                        "advanced",
                        "all_levels",
                      ]}
                      activeValue={createForm.skillLevel}
                      onChange={(value) =>
                        updateCreateField("skillLevel", value)
                      }
                      disabled={creatingMatch}
                    />
                  </div>

                  <div className={carouselStyles.field}>
                    <span>Visibility *</span>
                    <FilterBar
                      variant="dropdown"
                      ariaLabel="Visibility"
                      labels={["Public", "Private"]}
                      values={["public", "private"]}
                      activeValue={createForm.visibility}
                      onChange={(value) =>
                        updateCreateField("visibility", value)
                      }
                      disabled={creatingMatch}
                    />
                  </div>

                  <label className={carouselStyles.field}>
                    Maximum players *
                    <input
                      type="number"
                      name="maxPlayers"
                      value={createForm.maxPlayers}
                      onChange={(event) =>
                        updateCreateField("maxPlayers", event.target.value)
                      }
                      min={2}
                      step={1}
                      required
                      disabled={creatingMatch}
                      className={carouselStyles.input}
                    />
                  </label>

                  <label className={carouselStyles.field}>
                    Deposit amount (₹) *
                    <input
                      type="number"
                      name="depositAmount"
                      value={createForm.depositAmount}
                      onChange={(event) =>
                        updateCreateField("depositAmount", event.target.value)
                      }
                      min={0}
                      step="0.01"
                      required
                      disabled={creatingMatch}
                      className={carouselStyles.input}
                    />
                  </label>

                  <label className={carouselStyles.toggle}>
                    <input
                      type="checkbox"
                      name="timeFlexible"
                      checked={createForm.timeFlexible}
                      onChange={(event) =>
                        updateCreateField("timeFlexible", event.target.checked)
                      }
                      disabled={creatingMatch}
                    />
                    <span>My match time is flexible</span>
                  </label>
                  <label className={carouselStyles.field}>
  City *
  <input
    id="city"
    name="city"
    type="text"
    value={createForm.city}
    onChange={(event) =>
      updateCreateField("city", event.target.value)
    }
    placeholder="e.g. Pune"
    maxLength={100}
    required
    disabled={creatingMatch}
    className={carouselStyles.input}
  />
</label>

<label className={carouselStyles.field}>
  Location
  <input
    name="locationText"
    value={createForm.locationText}
    onChange={(event) =>
      updateCreateField("locationText", event.target.value)
    }
    placeholder="Venue or area"
    maxLength={250}
    disabled={creatingMatch}
    className={carouselStyles.input}
  />
</label>
                </div>

                <div className={carouselStyles.modalActions}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={creatingMatch}
                    onClick={() => {
                      setShowCreateMatch(false);
                      setCreateError("");
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={creatingMatch || sports.length === 0}
                  >
                    {creatingMatch ? (
  <Loader variant="button" label="Creating match..." />
) : (
  "Create Match"
)}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
