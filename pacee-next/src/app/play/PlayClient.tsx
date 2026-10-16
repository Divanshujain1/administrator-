"use client";

import GroupManagement from "@/app/play/GroupManagement";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import FilterBar from "@/components/FilterBar";
import Reveal from "@/components/Reveal";
import { api } from "@/lib/api";
import { getAuthToken, waitForAuthUser } from "@/lib/auth";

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

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatSkillLevel(level: string) {
  return level
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getVisualStyle(sport: string) {
  switch (sport.toLowerCase()) {
    case "football":
      return { background: "#171715", tag: "FOOTBALL" };
    case "badminton":
      return {
        background: "linear-gradient(135deg,#FA4402,#ff7e47)",
        tag: "BADMINTON",
      };
    case "pickleball":
      return { background: "#173E32", tag: "PICKLEBALL" };
    case "cricket":
      return { background: "#dad8cf", tag: "CRICKET" };
    case "basketball":
      return {
        background: "linear-gradient(135deg,#ffb38f,#FA4402)",
        tag: "BASKETBALL",
      };
    default:
      return { background: "#222", tag: sport.toUpperCase() };
  }
}

function getSpotsText(match: Match) {
  const spotsLeft = Math.max(
    match.maxPlayers - match.currentPlayers,
    0
  );

  if (spotsLeft === 0) return "Full";

  return `${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} left`;
}

/**
 * Normalizes text so capitalization and extra whitespace do not
 * cause otherwise identical match details to be treated differently.
 */
function normalizeMatchValue(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Creates a fingerprint from the match's meaningful details.
 *
 * Match IDs alone cannot detect duplicate records when identical
 * matches were saved with different UUIDs.
 */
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

/**
 * Safely extracts a complete match from supported response wrappers.
 */
function extractMatch(value: unknown): Match | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;

  const nested =
    record.match ??
    record.matchDetails ??
    record.data;

  if (nested && nested !== value) {
    const extracted = extractMatch(nested);

    if (extracted) return extracted;
  }

  const hasRequiredFields =
    typeof record.id === "string" &&
    typeof record.title === "string" &&
    typeof record.sport === "string" &&
    typeof record.matchDate === "string" &&
    typeof record.startTime === "string" &&
    typeof record.endTime === "string" &&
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

export default function PlayClient() {
  const [activeSport, setActiveSport] = useState("");
  const [activeSkillLevel, setActiveSkillLevel] = useState("");
  const [activeMatchType, setActiveMatchType] = useState("");
  const [activeVisibility, setActiveVisibility] = useState("");

  const [matches, setMatches] = useState<Match[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  const [requestedMatches, setRequestedMatches] = useState<Match[]>([]);
  const [loadingJoinRequests, setLoadingJoinRequests] = useState(true);

  const [createdMatches, setCreatedMatches] = useState<Match[]>([]);
  const [loadingCreatedMatches, setLoadingCreatedMatches] =
    useState(true);
  const [createdMatchesError, setCreatedMatchesError] = useState("");

  const [sports, setSports] = useState<Sport[]>([]);
  const [loadingSports, setLoadingSports] = useState(false);

  const [showCreateMatch, setShowCreateMatch] = useState(false);
  const [creatingMatch, setCreatingMatch] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");
  const [createForm, setCreateForm] =
    useState<CreateMatchForm>(getInitialForm);

  useEffect(() => {
    let cancelled = false;

    async function loadAvailableSports() {
      try {
        const user = await waitForAuthUser();

        if (!user) return;

        const token = await user.getIdToken();

        const response = await api<SportsResponse>(
          "/api/v1/sports",
          { token }
        );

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
              )?.name ?? availableSports[0]?.name ?? "",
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

  const loadMatches = useCallback(
    async (requestedPage: number, append = false) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setError("");
        }

        const token = await getAuthToken();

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
        });

        if (activeSport) {
          params.set("sport", activeSport);
        }

        if (activeSkillLevel) {
          params.set("skill_level", activeSkillLevel);
        }

        if (activeMatchType) {
          params.set("match_type", activeMatchType);
        }

        if (activeVisibility) {
          params.set("visibility", activeVisibility);
        }

        const data = await api<MatchesResponse>(
          `/api/v1/matches/feed?${params.toString()}`,
          { token }
        );

        const feedMatches = Array.isArray(data.matches)
          ? data.matches
          : [];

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
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load matches. Please try again."
        );

        if (!append) {
          setMatches([]);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      activeSport,
      activeSkillLevel,
      activeMatchType,
      activeVisibility,
    ]
  );

  const loadMyCreatedMatches = useCallback(async () => {
    try {
      setLoadingCreatedMatches(true);
      setCreatedMatchesError("");

      const token = await getAuthToken();

      if (!token) {
        setCreatedMatches([]);
        return;
      }

      const data = await api<MyCreatedMatchesResponse>(
        "/api/v1/matches/my/created",
        { token }
      );

      setCreatedMatches(
        Array.isArray(data.matches) ? data.matches : []
      );
    } catch (err) {
      setCreatedMatchesError(
        err instanceof Error
          ? err.message
          : "Unable to load your created matches."
      );
    } finally {
      setLoadingCreatedMatches(false);
    }
  }, []);

  const loadMyJoinRequests = useCallback(async () => {
    const token = await getAuthToken();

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
    void loadMatches(1);
  }, [loadMatches]);

  useEffect(() => {
    void loadMyCreatedMatches();
  }, [loadMyCreatedMatches]);

  useEffect(() => {
    let cancelled = false;

    async function restoreJoinRequests() {
      try {
        await loadMyJoinRequests();
      } catch (err) {
        if (!cancelled) {
          console.error(
            "Unable to restore join-request status:",
            err
          );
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
    setShowCreateMatch(true);

    if (sports.length > 0) return;

    setLoadingSports(true);

    try {
      const user = await waitForAuthUser();

      if (!user) {
        setShowCreateMatch(false);
        window.location.href = "/login";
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

    if (!createForm.sport) {
      setCreateError("Please select a sport.");
      return;
    }

    if (!createForm.title.trim()) {
      setCreateError("Please enter a match title.");
      return;
    }

    if (createForm.endTime <= createForm.startTime) {
      setCreateError("End time must be later than start time.");
      return;
    }

    if (createForm.matchDate < getLocalDate()) {
      setCreateError("Please choose today or a future date.");
      return;
    }

    const maxPlayers = Number(createForm.maxPlayers);
    const depositAmount = Number(createForm.depositAmount);

    if (!Number.isInteger(maxPlayers) || maxPlayers < 2) {
      setCreateError("Maximum players must be at least 2.");
      return;
    }

    if (!Number.isFinite(depositAmount) || depositAmount < 0) {
      setCreateError("Please enter a valid deposit amount.");
      return;
    }

    try {
      setCreatingMatch(true);

      const user = await waitForAuthUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      const token = await user.getIdToken();

      await api("/api/v1/matches", {
        method: "POST",
        token,
        body: {
          sportName: createForm.sport,
          title: createForm.title.trim(),
          matchType: createForm.matchType,
          matchDate: createForm.matchDate,
          startTime: createForm.startTime,
          endTime: createForm.endTime,
          timeFlexible: createForm.timeFlexible,
          maxPlayers,
          skillLevel: createForm.skillLevel,
          depositAmount,
          visibility: createForm.visibility,
          locationText: createForm.locationText.trim(),
        },
      });

      setCreateSuccess("Match created successfully!");
      setCreateForm(getInitialForm());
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

      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/signin";
        return;
      }

      await api(`/api/v1/matches/${matchId}/join`, {
        method: "POST",
        token,
      });

      setJoinedIds((current) =>
        current.includes(matchId) ? current : [...current, matchId]
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send the join request."
      );
    } finally {
      setJoiningId(null);
    }
  }

  /**
   * Remove current-user-created matches from discovery.
   * Deduplicate both repeated IDs and different IDs whose match
   * details are identical.
   *
   * The first occurrence is retained, so the feed remains the
   * primary source and recovered requested matches fill gaps.
   */
  const ownMatchIds = new Set(
    createdMatches.map((match) => String(match.id))
  );

  const uniqueMatches = new Map<string, Match>();
  const seenFingerprints = new Set<string>();

  for (const match of [...matches, ...requestedMatches]) {
    const matchId = String(match.id);

    if (ownMatchIds.has(matchId)) {
      continue;
    }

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

  const discoveryMatches = Array.from(uniqueMatches.values());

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

  const visibleCreatedMatches = activeSport
    ? createdMatches.filter(
        (match) =>
          match.sport?.trim().toLowerCase() ===
          activeSport.trim().toLowerCase()
      )
    : createdMatches;

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <GroupManagement
            matches={visibleMatches}
            createdMatches={createdMatches}
          />

          <div className="eyebrow">Play on PACEE</div>

          <h1>Find something to play.</h1>

          <p className="subhead">
            Games that match your sport, skill, place and time — with people
            you can actually count on.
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
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 20,
              }}
            >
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

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void loadMyCreatedMatches()}
                disabled={loadingCreatedMatches}
              >
                {loadingCreatedMatches ? "Refreshing..." : "Refresh"}
              </button>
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
              <p role="status" style={{ color: "#666" }}>
                Loading your matches...
              </p>
            ) : visibleCreatedMatches.length === 0 ? (
              !createdMatchesError && (
                <div
                  style={{
                    padding: "24px",
                    border: "1px dashed #d8d8d3",
                    borderRadius: 12,
                    textAlign: "center",
                    color: "#666",
                  }}
                >
                  <p style={{ margin: "0 0 12px" }}>
                    {activeSport
                      ? `You haven't created any ${activeSport} matches yet.`
                      : "You haven't created any matches yet."}
                  </p>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void openCreateMatch()}
                  >
                    + Create a Match
                  </button>
                </div>
              )
            ) : (
              <div className="listing-grid">
                {visibleCreatedMatches.map((match) => {
                  const visual = getVisualStyle(match.sport);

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
                          style={{ background: visual.background }}
                        >
                          <div className="field-lines" />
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
                            <span>
                              {match.matchType.replace(/_/g, " ")}
                            </span>
                            <span>{formatSkillLevel(match.skillLevel)}</span>
                            <span>{match.visibility}</span>
                          </div>

                          <div className="info">
                            {formatDate(match.matchDate)} ·{" "}
                            {formatTime(match.startTime)} ·{" "}
                            {formatTime(match.endTime)} · ₹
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
                              Status: {formatSkillLevel(match.status)}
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
                    </Reveal>
                  );
                })}
              </div>
            )}
          </section>

          <div
            style={{
              borderTop: "1px solid #e5e5e0",
              marginBottom: 32,
            }}
          />

          <div style={{ marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: 26 }}>
              Discover Matches
            </h2>

            <p style={{ margin: "6px 0 0", color: "#666" }}>
              Find upcoming games created by other players.
            </p>
          </div>

          <div
            className="page-tools-filters"
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 24,
            }}
          >
            <FilterBar
              labels={[
                "All sports",
                ...sports.map((sport) => sport.name),
              ]}
              activeValue={activeSport}
              values={[
                "",
                ...sports.map((sport) => sport.name),
              ]}
              onChange={(value) => setActiveSport(value)}
            />

            <select
              aria-label="Filter by skill level"
              value={activeSkillLevel}
              onChange={(event) =>
                setActiveSkillLevel(event.target.value)
              }
              style={filterSelectStyle}
            >
              {SKILL_LEVEL_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by match type"
              value={activeMatchType}
              onChange={(event) =>
                setActiveMatchType(event.target.value)
              }
              style={filterSelectStyle}
            >
              {MATCH_TYPE_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by visibility"
              value={activeVisibility}
              onChange={(event) =>
                setActiveVisibility(event.target.value)
              }
              style={filterSelectStyle}
            >
              {VISIBILITY_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
          </div>

          {/* Wait for the created-match list before displaying discovery. */}
          {loading || loadingCreatedMatches ? (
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
          ) : error && matches.length === 0 && visibleMatches.length === 0 ? (
            <div className="empty-state">
              <h3>Unable to load games</h3>
              <p>{error}</p>

              <Link href="/signin" className="btn btn-primary">
                Sign in →
              </Link>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void loadMatches(1)}
                style={{ marginLeft: 8 }}
              >
                Try again
              </button>
            </div>
          ) : visibleMatches.length === 0 ? (
            <div className="empty-state">
              <h3>No games found</h3>

              <p>
                {loadingJoinRequests
                  ? "Checking your previous join requests..."
                  : `There are no upcoming ${
                      activeSport ? `${activeSport} ` : ""
                    }games matching your filters right now.`}
              </p>

              {hasMore && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void loadMatches(page + 1, true)}
                  disabled={loadingMore}
                >
                  {loadingMore ? "Loading..." : "Load more"}
                </button>
              )}
            </div>
          ) : (
            <>
              {error && (
                <div className="empty-state">
                  <p>{error}</p>
                </div>
              )}

              <div className="listing-grid">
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
                          style={{ background: visual.background }}
                        >
                          <div className="field-lines" />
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
                            <span>
                              {match.matchType.replace(/_/g, " ")}
                            </span>
                            <span>{formatSkillLevel(match.skillLevel)}</span>
                            <span>{match.visibility}</span>
                          </div>

                          <div className="info">
                            {formatDate(match.matchDate)} ·{" "}
                            {formatTime(match.startTime)} ·{" "}
                            {formatSkillLevel(match.skillLevel)} · ₹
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
                              {joining
                                ? "Joining..."
                                : match.currentPlayers >= match.maxPlayers
                                  ? "Match full"
                                  : "Join →"}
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

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void openCreateMatch()}
          aria-label="Create a Match"
          style={{
            position: "fixed",
            right: 24,
            bottom: 24,
            zIndex: 1000,
            borderRadius: 999,
            padding: "14px 22px",
            boxShadow: "0 6px 20px rgba(0, 0, 0, 0.2)",
          }}
        >
          + Create a Match
        </button>
      </section>

      {showCreateMatch && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !creatingMatch) {
              setShowCreateMatch(false);
              setCreateError("");
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            background: "rgba(0, 0, 0, 0.58)",
            overflowY: "auto",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-match-title"
            style={{
              width: "100%",
              maxWidth: 680,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#fff",
              color: "#171715",
              borderRadius: 16,
              padding: 24,
              boxShadow: "0 20px 70px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 16,
                marginBottom: 20,
              }}
            >
              <div>
                <h2
                  id="create-match-title"
                  style={{ margin: 0, fontSize: 26 }}
                >
                  Create a Match
                </h2>

                <p style={{ margin: "8px 0 0", color: "#666" }}>
                  Set up your game and find people to play with.
                </p>
              </div>

              <button
                type="button"
                aria-label="Close create match form"
                disabled={creatingMatch}
                onClick={() => {
                  setShowCreateMatch(false);
                  setCreateError("");
                }}
                style={{
                  border: 0,
                  background: "#f2f2f0",
                  borderRadius: 8,
                  width: 36,
                  height: 36,
                  flexShrink: 0,
                  cursor: "pointer",
                  fontSize: 22,
                }}
              >
                ×
              </button>
            </div>

            {createError && (
              <div
                role="alert"
                style={{
                  marginBottom: 16,
                  padding: 12,
                  borderRadius: 8,
                  color: "#a11b1b",
                  background: "#fff0f0",
                }}
              >
                {createError}
              </div>
            )}

            {loadingSports ? (
              <p role="status">Loading available sports...</p>
            ) : (
              <form onSubmit={handleCreateMatch}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 16,
                  }}
                >
                  <label style={fieldStyle}>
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
                      style={inputStyle}
                    />
                  </label>

                  <label style={fieldStyle}>
                    Sport *
                    <select
                      name="sportName"
                      value={createForm.sport}
                      onChange={(event) =>
                        updateCreateField("sport", event.target.value)
                      }
                      required
                      disabled={creatingMatch || sports.length === 0}
                      style={inputStyle}
                    >
                      {sports.length === 0 && (
                        <option value="">No sports available</option>
                      )}

                      {sports.map((sport) => (
                        <option key={sport.id} value={sport.name}>
                          {sport.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={fieldStyle}>
                    Match type *
                    <select
                      name="matchType"
                      value={createForm.matchType}
                      onChange={(event) =>
                        updateCreateField("matchType", event.target.value)
                      }
                      required
                      disabled={creatingMatch}
                      style={inputStyle}
                    >
                      <option value="casual">Casual</option>
                      <option value="competitive">Competitive</option>
                    </select>
                  </label>

                  <label style={fieldStyle}>
                    Skill level *
                    <select
                      name="skillLevel"
                      value={createForm.skillLevel}
                      onChange={(event) =>
                        updateCreateField("skillLevel", event.target.value)
                      }
                      required
                      disabled={creatingMatch}
                      style={inputStyle}
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                      <option value="all_levels">All levels</option>
                    </select>
                  </label>

                  <label style={fieldStyle}>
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
                      style={inputStyle}
                    />
                  </label>

                  <label style={fieldStyle}>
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
                      style={inputStyle}
                    />
                  </label>

                  <label style={fieldStyle}>
                    Start time *
                    <input
                      type="time"
                      name="startTime"
                      value={createForm.startTime}
                      onChange={(event) =>
                        updateCreateField("startTime", event.target.value)
                      }
                      required
                      disabled={creatingMatch}
                      style={inputStyle}
                    />
                  </label>

                  <label style={fieldStyle}>
                    End time *
                    <input
                      type="time"
                      name="endTime"
                      value={createForm.endTime}
                      onChange={(event) =>
                        updateCreateField("endTime", event.target.value)
                      }
                      required
                      disabled={creatingMatch}
                      style={inputStyle}
                    />
                  </label>

                  <label style={fieldStyle}>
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
                      style={inputStyle}
                    />
                  </label>

                  <label style={fieldStyle}>
                    Visibility *
                    <select
                      name="visibility"
                      value={createForm.visibility}
                      onChange={(event) =>
                        updateCreateField("visibility", event.target.value)
                      }
                      required
                      disabled={creatingMatch}
                      style={inputStyle}
                    >
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                    </select>
                  </label>

                  <label
                    style={{
                      ...fieldStyle,
                      gridColumn: "1 / -1",
                    }}
                  >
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
                      style={inputStyle}
                    />
                  </label>
                </div>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginTop: 18,
                    cursor: creatingMatch ? "not-allowed" : "pointer",
                  }}
                >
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

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    flexWrap: "wrap",
                    gap: 12,
                    marginTop: 24,
                  }}
                >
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
                    {creatingMatch ? "Creating match..." : "Create Match"}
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

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 8,
  fontSize: 14,
  fontWeight: 600,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "11px 12px",
  border: "1px solid #d8d8d3",
  borderRadius: 8,
  background: "#fff",
  color: "#171715",
  font: "inherit",
  fontWeight: 400,
};

const filterSelectStyle: React.CSSProperties = {
  minWidth: 150,
  maxWidth: "100%",
  padding: "10px 12px",
  border: "1px solid #d8d8d3",
  borderRadius: 8,
  background: "#fff",
  color: "#171715",
  font: "inherit",
  cursor: "pointer",
};