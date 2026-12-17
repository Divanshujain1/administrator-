
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import FilterBar from "@/components/FilterBar";
import "./MatchDetail.css";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { connectChatSocket } from "@/lib/socket";
import { fetchMyProfile } from "@/lib/profile";
import MatchToMatchMerger from "./MatchToMatchMerger";
import MatchMergeOffers from "./MatchMergeOffers";
import { requestPlayJoinWithPayments } from "@/lib/playJoinWithPayments";
import {
  canEditPlayMatch,
  PlayMatchEditForm,
  toPlayMatchEditForm,
  validatePlayMatchEdit,
} from "@/lib/playMatchEdit";
type Match = {
  id: string;
  creatorId: string;
  sportId: string | number;
  title: string;
  matchType: string;
  matchDate: string;
  startTime: string | null;
  endTime: string | null;
  timeFlexible: boolean;
  maxPlayers: number;
  currentPlayers: number;
  skillLevel: string;
  depositAmount: number;
  visibility: string;
  city: string | null;
locationText: string | null;
  latitude: number | null;
  longitude: number | null;
  groupId: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  sport: string;
  creator: {
    id: string;
    displayName: string | null;
    photoUrl: string | null;
    skillLevel: string | null;
  };
  groupName: string | null;
  groupMemberCount: number | null;
};

type MatchResponse = { match: Match };

type JoinRequest = {
  id: string;
  matchId: string;
  requesterId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  requester?: {
    id: string;
    displayName: string | null;
    photoUrl: string | null;
    skillLevel: string | null;
  } | null;
};

type JoinRequestsResponse = { joinRequests?: JoinRequest[] };

type MyJoinRequest = {
  matchId?: string;
  status?: string;
  match?: { id?: string; matchId?: string };
};

type MyJoinRequestsResponse = { joinRequests?: MyJoinRequest[] };

type AttendanceStatus = "attended" | "no_show" | "late_cancel";

type AttendanceRecord = {
  userId: string;
  displayName: string | null;
  photoUrl: string | null;
  isCreator: boolean;
  status: AttendanceStatus | null;
  markedAt: string | null;
  markedBy: string | null;
};

type AttendanceResponse = { attendance: AttendanceRecord[] };

type MatchMvp = {
  userId: string;
  displayName: string | null;
  photoUrl: string | null;
  awardedBy: string;
  createdAt: string;
};

type MvpResponse = { mvp: MatchMvp | null };

type AttendanceSelections = Record<string, AttendanceStatus | "">;

const ATTENDANCE_OPTIONS: {
  label: string;
  value: AttendanceStatus | "";
}[] = [
  { label: "Not marked", value: "" },
  { label: "Attended", value: "attended" },
  { label: "No-show", value: "no_show" },
  { label: "Late cancellation", value: "late_cancel" },
];

function formatDate(date: string) {
  const parsed = new Date(`${date}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(time: string | null) {
  if (!time) return "Flexible end time";
  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatSkillLevel(level: string | null | undefined) {
  if (typeof level !== "string" || !level.trim()) return "Not specified";
  return level
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatMatchType(type: string) {
  const normalized = (type ?? "")
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();

  if (!normalized) return "Match type not specified";
  if (normalized === "casual") return "Casual Match";

  return normalized.replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function formatDisplayLabel(value: string) {
  const normalized = (value ?? "")
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

  if (!normalized) return "Not specified";

  return normalized.replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function getSpotsText(match: Match) {
  const spotsLeft = Math.max(
    match.maxPlayers - match.currentPlayers,
    0
  );

  if (spotsLeft === 0) return "Match is full";

  return `${spotsLeft} ${
    spotsLeft === 1 ? "spot" : "spots"
  } remaining`;
}

function getStatusLabel(status: string) {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getErrorMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback;
}

function normalizeJoinStatus(status?: string | null) {
  return status?.trim().toLowerCase().replace(/[\s-]+/g, "_") ?? "";
}

export default function MatchDetailClient({
  matchId,
}: {
  matchId: string;
}) {
  const router = useRouter();

  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [joinStatus, setJoinStatus] = useState("");
  const [error, setError] = useState("");
  const [viewerMessage, setViewerMessage] = useState("");

  const [isCreator, setIsCreator] = useState(false);
  const [creatorCheckComplete, setCreatorCheckComplete] = useState(false);
  const [managementLoading, setManagementLoading] = useState(false);
  const [managementError, setManagementError] = useState("");
  const [managementMessage, setManagementMessage] = useState("");
  const [editForm, setEditForm] = useState<PlayMatchEditForm | null>(null);
  const [editSports, setEditSports] = useState<string[]>([]);
  const [loadingEditForm, setLoadingEditForm] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editSavedMessage, setEditSavedMessage] = useState("");

  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [attendanceSelections, setAttendanceSelections] =
    useState<AttendanceSelections>({});
  const [mvp, setMvp] = useState<MatchMvp | null>(null);
  const [selectedMvpUserId, setSelectedMvpUserId] = useState("");
  const [respondingRequestId, setRespondingRequestId] = useState("");
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingMvp, setSavingMvp] = useState(false);

  async function openEditForm() {
    if (!match || !isCreator || !canEditPlayMatch(match) || loadingEditForm) return;
    try {
      setLoadingEditForm(true);
      setManagementError("");
      setManagementMessage("");
      setEditSavedMessage("");
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in again to edit this match.");
      const response = await api<{ sports?: Array<{ name: string }> }>("/api/v1/sports", { token });
      const names = (response.sports ?? []).map((sport) => sport.name).filter(Boolean);
      if (!names.includes(match.sport)) names.unshift(match.sport);
      setEditSports(names);
      setEditForm(toPlayMatchEditForm(match));
    } catch (err) {
      setManagementError(getErrorMessage(err, "Unable to open the match editor."));
    } finally {
      setLoadingEditForm(false);
    }
  }

  async function saveMatchEdits(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!match || !editForm || !isCreator || savingEdit) return;
    const validationMessage = validatePlayMatchEdit(editForm, match.currentPlayers, editSports);
    if (validationMessage) {
      setManagementError(validationMessage);
      return;
    }
    if (!canEditPlayMatch(match)) {
      setManagementError("This match can no longer be edited because it has started or is no longer active.");
      return;
    }

    try {
      setSavingEdit(true);
      setManagementError("");
      setManagementMessage("");
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in again to edit this match.");
      const response = await api<MatchResponse>(`/api/v1/matches/${encodeURIComponent(matchId)}`, {
        method: "PATCH",
        token,
        body: {
          title: editForm.title.trim(),
          sportName: editForm.sportName,
          matchType: editForm.matchType,
          matchDate: editForm.matchDate,
          startTime: editForm.startTime,
          endTime: editForm.endTime || null,
          timeFlexible: editForm.timeFlexible,
          skillLevel: editForm.skillLevel,
          visibility: editForm.visibility,
          locationText: editForm.locationText.trim(),
          city: editForm.city.trim(),
          depositAmount: Number(editForm.depositAmount),
          maxPlayers: Number(editForm.maxPlayers),
        },
      });
      setMatch((current) => current ? {
        ...current,
        ...response.match,
        sport: editForm.sportName,
        creator: current.creator,
      } : current);
      setEditForm(null);
      setEditSavedMessage("Match details saved.");
    } catch (err) {
      setManagementError(getErrorMessage(err, "Unable to save match changes."));
    } finally {
      setSavingEdit(false);
    }
  }

  const loadMatch = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setViewerMessage("");
      setCreatorCheckComplete(false);
      setIsCreator(false);

      const token = await getAuthToken();

      if (!token) {
        setMatch(null);
        setError("Please sign in to view this match.");
        return;
      }

      const encodedMatchId = encodeURIComponent(matchId);

      const data = await api<MatchResponse>(
        `/api/v1/matches/${encodedMatchId}`,
        { token }
      );

      setMatch(data.match);

      try {
        const requestData = await api<MyJoinRequestsResponse>(
          "/api/v1/matches/my/join-requests",
          { token }
        );

        const myRequest = (requestData.joinRequests ?? []).find(
          (request) => {
            const requestMatchId =
              request.matchId ??
              request.match?.id ??
              request.match?.matchId;

            return requestMatchId === data.match.id;
          }
        );

        setJoinStatus(normalizeJoinStatus(myRequest?.status));
      } catch {
        setJoinStatus("");
      }
    } catch (err) {
      setMatch(null);
      setError(getErrorMessage(err, "Failed to load match details."));
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  const loadManagement = useCallback(async () => {
    if (!match) return;

    setCreatorCheckComplete(false);
    setManagementError("");
    setManagementMessage("");

    try {
      const token = await getAuthToken();

      if (!token) {
        setIsCreator(false);
        setJoinRequests([]);
        setAttendance([]);
        setAttendanceSelections({});
        setMvp(null);
        setSelectedMvpUserId("");
        return;
      }

      const { profile } = await fetchMyProfile(token);

      if (profile.id !== match.creatorId) {
        setIsCreator(false);
        setJoinRequests([]);
        setAttendance([]);
        setAttendanceSelections({});
        setMvp(null);
        setSelectedMvpUserId("");
        return;
      }

      setIsCreator(true);
      setManagementLoading(true);

      const encodedMatchId = encodeURIComponent(matchId);

      const [requestsResult, attendanceResult, mvpResult] =
        await Promise.allSettled([
          api<JoinRequestsResponse>(
            `/api/v1/matches/${encodedMatchId}/join-requests`,
            { token }
          ),
          api<AttendanceResponse>(
            `/api/v1/matches/${encodedMatchId}/attendance`,
            { token }
          ),
          api<MvpResponse>(
            `/api/v1/matches/${encodedMatchId}/mvp`,
            { token }
          ),
        ]);

      if (requestsResult.status === "fulfilled") {
        setJoinRequests(requestsResult.value.joinRequests ?? []);
      }

      if (attendanceResult.status === "fulfilled") {
        const records = attendanceResult.value.attendance ?? [];

        setAttendance(records);
        setAttendanceSelections(
          Object.fromEntries(
            records.map((record) => [
              record.userId,
              record.status ?? "",
            ])
          )
        );
      }

      if (mvpResult.status === "fulfilled") {
        const currentMvp = mvpResult.value.mvp ?? null;

        setMvp(currentMvp);
        setSelectedMvpUserId(currentMvp?.userId ?? "");
      }

      if (
        requestsResult.status === "rejected" ||
        attendanceResult.status === "rejected" ||
        mvpResult.status === "rejected"
      ) {
        setManagementError(
          "Some management information could not be loaded. Refresh the management panels to try again."
        );
      }
    } catch (err) {
      setIsCreator(false);
      setManagementError(
        getErrorMessage(
          err,
          "Unable to load management information. Please try again."
        )
      );
    } finally {
      setManagementLoading(false);
      setCreatorCheckComplete(true);
    }
  }, [match, matchId]);

  // Defer effect-triggered loading to a microtask. This avoids
  // synchronously starting state updates during the effect itself.
  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) void loadMatch();
    });

    return () => {
      cancelled = true;
    };
  }, [loadMatch]);

  useEffect(() => {
    let active = true;
    let socket: Awaited<ReturnType<typeof connectChatSocket>> | null = null;
    const subscribe = () => {
      socket?.emit("match:subscribe", matchId, () => {});
    };
    const onMatchChanged = (payload: unknown) => {
      if (!payload || typeof payload !== "object") return;
      const event = payload as { matchId?: unknown; changeType?: unknown };
      if (event.matchId === matchId && typeof event.changeType === "string") void loadMatch();
    };

    void connectChatSocket().then((connectedSocket) => {
      if (!active) return;
      socket = connectedSocket;
      socket.on("connect", subscribe);
      socket.on("match:changed", onMatchChanged);
      subscribe();
    }).catch(() => {
      // The match REST endpoints remain authoritative and continue to work offline.
    });

    return () => {
      active = false;
      socket?.off("connect", subscribe);
      socket?.off("match:changed", onMatchChanged);
      if (socket?.connected) socket.emit("match:unsubscribe", matchId);
    };
  }, [matchId, loadMatch]);

  useEffect(() => {
    if (!match) return;

    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) void loadManagement();
    });

    return () => {
      cancelled = true;
    };
  }, [match, loadManagement]);
async function handleJoin() {
  if (!match || joining) return;

  try {
    setJoining(true);
    setError("")

    const token = await getAuthToken();

    if (!token) {
      router.push("/signin");
      return;
    }

    if (match.currentPlayers >= match.maxPlayers) {
      setError("This match is already full.")
      return;
    }

    const joinMatch = () =>
      api(`/api/v1/matches/${encodeURIComponent(matchId)}/join`, {
        method: "POST",
        token,
      });

    const joined = await requestPlayJoinWithPayments({
      matchId,
      join: joinMatch,
      api: (path, options) => api(path, { ...options, token }),
    });
    if (!joined) return;

    await loadMatch();
  } catch (err) {
    setError(
  err instanceof Error ? err.message : "Unable to join this match."
);
  } finally {
    setJoining(false);
  }
}

  async function handleJoinRequest(
    requestId: string,
    action: "accept" | "reject"
  ) {
    if (respondingRequestId) return;

    try {
      setRespondingRequestId(requestId);
      setManagementError("");
      setManagementMessage("");

      const token = await getAuthToken();

      if (!token) {
        setManagementError("Please sign in again to manage join requests.");
        return;
      }

      await api(
        `/api/v1/matches/join-requests/${encodeURIComponent(requestId)}`,
        {
          method: "PATCH",
          token,
          body: { action },
        }
      );

      const updatedMatch = await api<MatchResponse>(
        `/api/v1/matches/${encodeURIComponent(matchId)}`,
        { token }
      );

      setMatch(updatedMatch.match);

      const requestsData = await api<JoinRequestsResponse>(
        `/api/v1/matches/${encodeURIComponent(matchId)}/join-requests`,
        { token }
      );

      setJoinRequests(requestsData.joinRequests ?? []);
      setManagementMessage(
        action === "accept"
          ? "Join request accepted."
          : "Join request rejected."
      );
    } catch (err) {
      setManagementError(
        getErrorMessage(err, "Unable to update the join request.")
      );
    } finally {
      setRespondingRequestId("");
    }
  }

  async function manageBench(userId: string, invite = false) {
    if (respondingRequestId) return;
    try {
      setRespondingRequestId(userId);
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in again to manage the roster.");
      await api(`/api/v1/matches/${encodeURIComponent(matchId)}/bench${invite ? "/invitations" : ""}`, {
        method: "POST", token, body: { userId },
      });
      const [updated, requests] = await Promise.all([
        api<MatchResponse>(`/api/v1/matches/${encodeURIComponent(matchId)}`, { token }),
        api<JoinRequestsResponse>(`/api/v1/matches/${encodeURIComponent(matchId)}/join-requests`, { token }),
      ]);
      setMatch(updated.match);
      setJoinRequests(requests.joinRequests ?? []);
      setManagementMessage(invite ? "Replacement invitation sent." : "Player moved to the bench.");
    } catch (err) {
      setManagementError(getErrorMessage(err, "Unable to update the match bench."));
    } finally {
      setRespondingRequestId("");
    }
  }

  async function respondToReplacement(action: "accept" | "reject") {
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in again to respond.");
      await api(`/api/v1/matches/${encodeURIComponent(matchId)}/bench/invitation`, {
        method: "PATCH", token, body: { action },
      });
      await loadMatch();
      setManagementMessage(action === "accept" ? "Replacement invitation accepted." : "Replacement invitation declined.");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to respond to the replacement invitation."));
    }
  }


async function handleSaveAttendance() {
  const records = Object.entries(attendanceSelections)
    .filter(
      (entry): entry is [string, AttendanceStatus] => entry[1] !== ""
    )
    .map(([userId, status]) => ({ userId, status }));

  if (records.length === 0) {
    setManagementError(
      "Choose an attendance status for at least one participant."
    );
    return;
  }

  try {
    setSavingAttendance(true);
    setManagementError("");
    setManagementMessage("");

    const token = await getAuthToken();

    if (!token) {
      setManagementError("Please sign in again to record attendance.");
      return;
    }

    const result = await api<AttendanceResponse>(
      `/api/v1/matches/${encodeURIComponent(matchId)}/attendance`,
      {
        method: "POST",
        token,
        body: { attendance: records },
      }
    );

    const updatedAttendance = (result.attendance ?? []).map((updatedRecord) => {
      const existingRecord = attendance.find(
        (record) => record.userId === updatedRecord.userId
      );

      return {
        ...existingRecord,
        ...updatedRecord,
        displayName:
          updatedRecord.displayName?.trim() &&
          updatedRecord.displayName.trim() !== "PACEE player"
            ? updatedRecord.displayName
            : existingRecord?.displayName ?? updatedRecord.displayName,
        photoUrl: updatedRecord.photoUrl ?? existingRecord?.photoUrl ?? null,
      };
    });

    setAttendance(updatedAttendance);

    setAttendanceSelections(
      Object.fromEntries(
        updatedAttendance.map((record) => [
          record.userId,
          record.status ?? "",
        ])
      )
    );

    setManagementMessage("Attendance saved successfully.");
  } catch (err) {
    setManagementError(
      getErrorMessage(err, "Unable to save attendance.")
    );
  } finally {
    setSavingAttendance(false);
  }
}


  async function handleSaveMvp() {
    if (!selectedMvpUserId) {
      setManagementError("Select an eligible participant for MVP.");
      return;
    }

    const candidateIsEligible = attendance.some(
      (record) =>
        record.userId === selectedMvpUserId &&
        record.status === "attended" &&
        !record.isCreator
    );

    if (!candidateIsEligible) {
      setManagementError(
        "The MVP must be a non-host participant marked as attended."
      );
      return;
    }

    try {
      setSavingMvp(true);
      setManagementError("");
      setManagementMessage("");

      const token = await getAuthToken();

      if (!token) {
        setManagementError("Please sign in again to select the MVP.");
        return;
      }

      const result = await api<MvpResponse>(
        `/api/v1/matches/${encodeURIComponent(matchId)}/mvp`,
        {
          method: "PUT",
          token,
          body: { userId: selectedMvpUserId },
        }
      );

      setMvp(result.mvp ?? null);
      setSelectedMvpUserId(result.mvp?.userId ?? "");
      setManagementMessage("MVP selection saved successfully.");
    } catch (err) {
      setManagementError(
        getErrorMessage(
          err,
          "Unable to select the MVP. The match must have occurred and the participant must be eligible."
        )
      );
    } finally {
      setSavingMvp(false);
    }
  }

  if (loading) {
    return (
      <main className="match-detail-page">
        <section className="section">
          <div className="container">
            <div className="match-detail-loading">
              <div className="match-skeleton match-skeleton-large" />
              <div className="match-skeleton match-skeleton-title" />
              <div className="match-skeleton match-skeleton-line" />
              <div className="match-skeleton match-skeleton-line short" />
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (error && !match) {
    return (
      <main className="match-detail-page">
        <section className="section">
          <div className="container">
            <div className="empty-state">
              <Link href="/play" className="page-back-link">
                ← Back to Play
              </Link>
              <h3>Unable to load match</h3>
              <p>{error}</p>

              <div className="match-detail-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void loadMatch()}
                >
                  Try again
                </button>

                <Link href="/signin" className="btn btn-secondary">
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (!match) return null;

  const isFull = match.currentPlayers >= match.maxPlayers;

  const pendingRequests = joinRequests.filter(
    (request) => normalizeJoinStatus(request.status) === "pending"
  );
  const activeRequests = joinRequests.filter((request) => request.status === "accepted");
  const invitedRequests = joinRequests.filter((request) => request.status === "bench_invited");

  const eligibleMvpCandidates = attendance.filter(
    (record) => record.status === "attended" && !record.isCreator
  );

  const joinStatusLabel: Record<string, string> = {
    pending: "Request pending",
    accepted: "Join request accepted",
    rejected: "Previous request rejected",
    bench_invited: "Replacement spot offered",
    benched: "On the match bench",
  };

  return (
    <main className="match-detail-page">
      <section className="match-detail-hero">
        <div className="container">
          <Link href="/play" className="page-back-link match-back-link">
            ← Back to Play
          </Link>

          <div
            className={`match-detail-hero-grid ${
              !creatorCheckComplete || isCreator ? "is-host-view" : ""
            }`}
          >
            <div>
              <div className="eyebrow">Match details</div>
              <h1>{match.title}</h1>

              <p className="match-detail-description">
                Join this {match.sport.toLowerCase()} game and play with
                people matched to the game.
              </p>

              <div className="match-detail-tags">
                <span>{match.sport}</span>
                <span>{formatMatchType(match.matchType)}</span>
                <span>{formatSkillLevel(match.skillLevel)}</span>
                <span>{getStatusLabel(match.status)}</span>
              </div>
              {creatorCheckComplete && isCreator && (
                <div className="match-edit-actions">
                  {canEditPlayMatch(match) ? (
                    <button type="button" className="btn btn-secondary" onClick={() => void openEditForm()} disabled={loadingEditForm || savingEdit}>
                      {loadingEditForm ? "Loading editor…" : "Edit match"}
                    </button>
                  ) : (
                    <p role="status" className="match-edit-unavailable">
                      Editing is unavailable after a match starts, completes, or is cancelled.
                    </p>
                  )}
                  {editSavedMessage && <p role="status">{editSavedMessage}</p>}
                </div>
              )}
            </div>

            {creatorCheckComplete && !isCreator && (
              <div className="match-detail-join-card">
                <div>
                  <span className="match-detail-price-label">Deposit</span>
                  <strong>₹{match.depositAmount}</strong>
                </div>

                <div className="match-detail-spots">
                  {getSpotsText(match)}
                </div>

                {match.status.toLowerCase() === "cancelled" ? (
                  <p role="status" className="match-detail-error">
                    This match was cancelled by the organizer. Joining is closed; its details remain available for reference.
                  </p>
                ) : null}
                {match.status.toLowerCase() === "completed" ? (
                  <p role="status" className="match-detail-error">
                    This match has completed and is no longer accepting join requests.
                  </p>
                ) : null}

                {joinStatus === "bench_invited" ? (
                  <div className="match-detail-actions">
                    <button type="button" className="btn btn-primary" onClick={() => void respondToReplacement("accept")}>Accept replacement spot</button>
                    <button type="button" className="btn btn-secondary" onClick={() => void respondToReplacement("reject")}>Decline</button>
                  </div>
                ) : joinStatus === "pending" || joinStatus === "accepted" || joinStatus === "benched" ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled
                  >
                    {joinStatusLabel[joinStatus]}
                  </button>
                ) : (
                  <>
                    {joinStatus === "rejected" && (
                      <p role="status">
                        Your previous request was rejected. You may submit
                        another request if the match is still accepting
                        players.
                      </p>
                    )}

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => void handleJoin()}
                      disabled={joining || isFull || match.status.toLowerCase() !== "open"}
                    >
                      {joining
                        ? "Joining..."
                        : match.status.toLowerCase() === "cancelled"
                          ? "Match cancelled"
                          : match.status.toLowerCase() === "completed"
                            ? "Match completed"
                            : isFull
                          ? "Match full"
                          : "Join match →"}
                    </button>
                  </>
                )}

                {error && (
                  <p className="match-detail-error" role="alert">
                    {error}
                  </p>
                )}

                {viewerMessage && (
                  <p className="match-detail-error" role="status">
                    {viewerMessage}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section match-detail-content">
        <div className="container">
          {creatorCheckComplete && isCreator && editForm && (
            <section className="match-detail-card match-edit-panel" aria-labelledby="match-edit-heading">
              <div className="match-detail-card-heading">
                <div>
                  <div className="eyebrow">Organizer tools</div>
                  <h2 id="match-edit-heading">Edit match</h2>
                </div>
              </div>
              <p>Confirmed participants keep the price they originally agreed to. Deposit changes are locked once someone has requested or paid to join.</p>
              <form className="match-edit-form" onSubmit={(event) => void saveMatchEdits(event)}>
                <label className="match-edit-field">
                  Match title
                  <input value={editForm.title} maxLength={120} required disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, title: event.target.value } : current)} />
                </label>
                <label className="match-edit-field">
                  Sport
                  <select value={editForm.sportName} required disabled={savingEdit || loadingEditForm} onChange={(event) => setEditForm((current) => current ? { ...current, sportName: event.target.value } : current)}>
                    {editSports.map((sport) => <option value={sport} key={sport}>{sport}</option>)}
                  </select>
                </label>
                <label className="match-edit-field">
                  Match type
                  <select value={editForm.matchType} disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, matchType: event.target.value } : current)}>
                    <option value="casual">Casual</option>
                    <option value="competitive">Competitive</option>
                    <option value="practice">Practice</option>
                  </select>
                </label>
                <label className="match-edit-field">
                  Skill level
                  <select value={editForm.skillLevel} disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, skillLevel: event.target.value } : current)}>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="all_levels">All levels</option>
                  </select>
                </label>
                <label className="match-edit-field">
                  Visibility
                  <select value={editForm.visibility} disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, visibility: event.target.value } : current)}>
                    <option value="public">Public</option>
                    <option value="group_only">Group only</option>
                    <option value="private">Private</option>
                  </select>
                </label>
                <label className="match-edit-field">
                  Date
                  <input type="date" value={editForm.matchDate} required disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, matchDate: event.target.value } : current)} />
                </label>
                <label className="match-edit-field">
                  Start time
                  <input type="time" value={editForm.startTime} required disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, startTime: event.target.value } : current)} />
                </label>
                <label className="match-edit-field">
                  End time (optional)
                  <input type="time" value={editForm.endTime} disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, endTime: event.target.value } : current)} />
                </label>
                <label className="match-edit-field">
                  City
                  <input value={editForm.city} maxLength={100} required disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, city: event.target.value } : current)} />
                </label>
                <label className="match-edit-field">
                  Venue or location
                  <input value={editForm.locationText} maxLength={250} disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, locationText: event.target.value } : current)} />
                </label>
                <label className="match-edit-field">
                  Deposit (₹)
                  <input type="number" min="0" step="0.01" value={editForm.depositAmount} required disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, depositAmount: event.target.value } : current)} />
                </label>
                <label className="match-edit-field">
                  Maximum players
                  <input type="number" min="2" step="1" value={editForm.maxPlayers} required disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, maxPlayers: event.target.value } : current)} />
                </label>
                <label className="match-edit-toggle">
                  <input type="checkbox" checked={editForm.timeFlexible} disabled={savingEdit} onChange={(event) => setEditForm((current) => current ? { ...current, timeFlexible: event.target.checked } : current)} />
                  Time is flexible
                </label>
                {managementError && <p className="match-detail-error" role="alert">{managementError}</p>}
                <div className="match-detail-actions match-edit-submit">
                  <button type="button" className="btn btn-secondary" disabled={savingEdit} onClick={() => { setEditForm(null); setManagementError(""); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                    {savingEdit ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            </section>
          )}
          <div className="match-detail-grid">
            <div className="match-detail-main">
              <section className="match-detail-card">
                <div className="match-detail-card-heading">
                  <div>
                    <div className="eyebrow">When & where</div>
                    <h2>Match information</h2>
                  </div>
                </div>

                <div className="match-info-grid">
  <div className="match-info-item">
    <span>Date</span>
    <strong>{formatDate(match.matchDate)}</strong>
  </div>

  <div className="match-info-item">
    <span>Time</span>
    <strong>
      {match.startTime ? `${formatTime(match.startTime)}${match.endTime ? ` – ${formatTime(match.endTime)}` : ""}` : "Flexible time"}
    </strong>
  </div>

  <div className="match-info-item">
    <span>Location / Venue</span>
    <strong>
      {match.locationText || "Location to be shared"}
      {match.city?.trim() && ` (${match.city.trim()})`}
    </strong>
  </div>

  <div className="match-info-item">
    <span>Match type</span>
    <strong>{formatMatchType(match.matchType)}</strong>
  </div>
</div>
              </section>

              <section className="match-detail-card">
                <div className="match-detail-card-heading">
                  <div>
                    <div className="eyebrow">Players</div>
                    <h2>Who&apos;s playing</h2>
                  </div>

                  <span className="match-player-count">
                    {match.currentPlayers}/{match.maxPlayers}
                  </span>
                </div>

                <div className="match-player-list">
                  <div className="match-player">
                    <div className="match-player-avatar">
                      {match.creator.displayName?.charAt(0).toUpperCase() ||
                        "P"}
                    </div>

                    <div>
                      <strong>
                        {match.creator.displayName || "Match creator"}
                      </strong>

                      <span>
                        {match.creator.skillLevel
                          ? formatSkillLevel(match.creator.skillLevel)
                          : "Creator"}
                      </span>
                    </div>

                    <span className="match-player-role">Host</span>
                  </div>
                </div>

                <div className="match-empty-players">
                  <span>
                    {Math.max(
                      match.maxPlayers - match.currentPlayers,
                      0
                    )}
                  </span>{" "}
                  player spots available.
                </div>
              </section>

              <section className="match-detail-card">
                <div className="match-detail-card-heading">
                  <div>
                    <div className="eyebrow">Match setup</div>
                    <h2>Format & sides</h2>
                  </div>
                </div>

                <div className="match-setup-grid">
                  <div className="match-setup-item">
                    <span>Sport</span>
                    <strong>{match.sport || "Not specified"}</strong>
                  </div>

                  <div className="match-setup-item">
                    <span>Match category</span>
                    <strong>{formatMatchType(match.matchType)}</strong>
                  </div>

                  <div className="match-setup-item">
                    <span>Player capacity</span>
                    <strong>
                      {match.currentPlayers} / {match.maxPlayers} players
                    </strong>
                  </div>

                  <div className="match-setup-item">
                    <span>Skill level</span>
                    <strong>
                      {match.skillLevel
                        ? formatSkillLevel(match.skillLevel)
                        : "Not specified"}
                    </strong>
                  </div>

                  <div className="match-setup-item">
                    <span>Visibility</span>
                    <strong>{formatDisplayLabel(match.visibility)}</strong>
                  </div>
                </div>

                <div className="match-sides-info">
                  <h3>Playing format & team assignments</h3>

                  <div className="match-setup-grid">
                    <div className="match-setup-item">
                      <span>Playing format</span>
                      <strong>Not specified</strong>
                    </div>

                    <div className="match-setup-item">
                      <span>Team assignments</span>
                      <strong>Not assigned</strong>
                    </div>
                  </div>

                  <p>
                    The available match details do not specify a playing
                    format, such as singles or doubles, or assign players
                    to teams. Please confirm the format and team
                    arrangements with the match host.
                  </p>
                </div>
              </section>

              <MatchMergeOffers matchId={match.id} />

                {isCreator && match.status === "open" && (
                  <MatchToMatchMerger matchId={match.id} />
                )}

              {isCreator && (
                <>
                  <section className="match-detail-card">
                    <div className="match-detail-card-heading">
                      <div>
                        <div className="eyebrow">Host tools</div>
                        <h2>Join requests</h2>
                      </div>

                      <span className="match-player-count">
                        {pendingRequests.length} pending
                      </span>
                    </div>

                    {managementLoading ? (
                      <p>Loading join requests...</p>
                    ) : pendingRequests.length === 0 && activeRequests.length === 0 && invitedRequests.length === 0 ? (
                      <p>No pending join requests.</p>
                    ) : (
                      <div className="match-player-list">
                        {activeRequests.map((request) => (
                          <div className="match-player" key={request.id}>
                            <div><strong>{request.requester?.displayName || "PACEE player"}</strong><span>Accepted participant</span></div>
                            <button type="button" className="btn btn-secondary" disabled={respondingRequestId !== ""} onClick={() => void manageBench(request.requesterId)}>Move to bench</button>
                          </div>
                        ))}
                        {invitedRequests.map((request) => (
                          <div className="match-player" key={request.id}><div><strong>{request.requester?.displayName || "PACEE player"}</strong><span>Replacement invitation sent</span></div></div>
                        ))}
                        {pendingRequests.map((request) => (
                          <div className="match-player" key={request.id}>
                            <div className="match-player-avatar">
                              {request.requester?.displayName
                                ?.charAt(0)
                                .toUpperCase() || "P"}
                            </div>

                            <div>
                              <strong>
                                {request.requester?.displayName ||
                                  `Player ${request.requesterId.slice(0, 8)}`}
                              </strong>

                              <span>
                                {request.requester?.skillLevel
                                  ? formatSkillLevel(
                                      request.requester.skillLevel
                                    )
                                  : "Player profile unavailable"}
                              </span>

                              <span>
                                Requested{" "}
                                {new Date(
                                  request.createdAt
                                ).toLocaleDateString("en-IN")}
                              </span>
                            </div>

                            <div className="match-detail-actions">
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={respondingRequestId !== ""}
                                onClick={() =>
                                  void handleJoinRequest(request.id, "accept")
                                }
                              >
                                {respondingRequestId === request.id
                                  ? "Updating..."
                                  : "Accept"}
                              </button>
                              <button type="button" className="btn btn-secondary" disabled={respondingRequestId !== ""} onClick={() => void manageBench(request.requesterId, true)}>Invite as replacement</button>

                              <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={respondingRequestId !== ""}
                                onClick={() =>
                                  void handleJoinRequest(request.id, "reject")
                                }
                              >
                                {respondingRequestId === request.id
                                  ? "Updating..."
                                  : "Reject"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="match-detail-card">
                    <div className="match-detail-card-heading">
                      <div>
                        <div className="eyebrow">Host tools</div>
                        <h2>Record attendance</h2>
                      </div>
                    </div>

                    {managementLoading ? (
                      <p>Loading attendance...</p>
                    ) : attendance.length === 0 ? (
                      <p>
                        No participants are available for attendance
                        recording.
                      </p>
                    ) : (
                      <>
                        <div className="match-player-list">
                          {attendance.map((record) => (
                            <div className="match-player" key={record.userId}>
                              <div className="match-player-avatar">
                                {record.displayName
                                  ?.charAt(0)
                                  .toUpperCase() || "P"}
                              </div>

                              <div>
                                <strong>
                                  {record.displayName || "PACEE player"}
                                </strong>

                                <span>
                                  {record.isCreator ? "Host" : "Participant"}
                                </span>
                              </div>

                              <div className="match-select">
                                <FilterBar
                                  variant="dropdown"
                                  ariaLabel={`Attendance for ${
                                    record.displayName || "participant"
                                  }`}
                                  labels={ATTENDANCE_OPTIONS.map(
                                    (option) => option.label
                                  )}
                                  values={ATTENDANCE_OPTIONS.map(
                                    (option) => option.value
                                  )}
                                  activeValue={
                                    attendanceSelections[record.userId] ?? ""
                                  }
                                  onChange={(value) => {
                                    setAttendanceSelections((current) => ({
                                      ...current,
                                      [record.userId]: value as
                                        | AttendanceStatus
                                        | "",
                                    }));
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void handleSaveAttendance()}
                          disabled={savingAttendance}
                        >
                          {savingAttendance
                            ? "Saving attendance..."
                            : "Save attendance"}
                        </button>
                      </>
                    )}
                  </section>

                  <section className="match-detail-card">
                    <div className="match-detail-card-heading">
                      <div>
                        <div className="eyebrow">Host tools</div>
                        <h2>Match MVP</h2>
                      </div>
                    </div>

                    {mvp ? (
                      <p className="match-mvp-current" role="status">
                        Current MVP:{" "}
                        <strong>
                          {mvp.displayName || "Selected participant"}
                        </strong>
                      </p>
                    ) : (
                      <p className="match-mvp-empty" role="status">
                        MVP not selected yet.
                      </p>
                    )}

                    <p>
                      Only non-host participants marked as attended are
                      offered as candidates. The backend validates match
                      timing and eligibility when saving.
                    </p>

                    {managementLoading ? (
                      <p>Loading MVP information...</p>
                    ) : eligibleMvpCandidates.length === 0 ? (
                      <p>
                        No eligible participants yet. Record attendance
                        first.
                      </p>
                    ) : (
                      <>
                        <span className="match-field-label">
                          Select participant
                        </span>

                        <div className="match-select match-select-wide">
                          <FilterBar
                            variant="dropdown"
                            ariaLabel="Select MVP participant"
                            labels={[
                              "Choose an MVP",
                              ...eligibleMvpCandidates.map(
                                (candidate) =>
                                  candidate.displayName || "PACEE player"
                              ),
                            ]}
                            values={[
                              "",
                              ...eligibleMvpCandidates.map(
                                (candidate) => candidate.userId
                              ),
                            ]}
                            activeValue={selectedMvpUserId}
                            onChange={(value) =>
                              setSelectedMvpUserId(value)
                            }
                          />
                        </div>

                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void handleSaveMvp()}
                          disabled={savingMvp || !selectedMvpUserId}
                        >
                          {savingMvp ? "Saving MVP..." : "Save MVP"}
                        </button>
                      </>
                    )}
                  </section>

                  {managementError && !editForm && (
                    <p className="match-detail-error" role="alert">
                      {managementError}
                    </p>
                  )}

                  {managementMessage && (
                    <p role="status">{managementMessage}</p>
                  )}

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void loadManagement()}
                    disabled={managementLoading}
                  >
                    {managementLoading
                      ? "Refreshing..."
                      : "Refresh management panels"}
                  </button>
                </>
              )}
            </div>

            <aside className="match-detail-sidebar">
              <section className="match-detail-card">
                <div className="eyebrow">Host</div>

                <div className="match-host">
                  <div className="match-host-avatar">
                    {match.creator.displayName?.charAt(0).toUpperCase() ||
                      "P"}
                  </div>

                  <div>
                    <strong>
                      {match.creator.displayName || "Match creator"}
                    </strong>

                    <span>
                      {match.creator.skillLevel
                        ? formatSkillLevel(match.creator.skillLevel)
                        : "PACEE player"}
                    </span>
                  </div>
                </div>
              </section>

              <section className="match-detail-card match-detail-note">
                <div className="eyebrow">Good to know</div>
                <h3>Show up ready to play.</h3>
                <p>
                  Check the match time and location before joining.
                </p>
              </section>

              {match.groupName && (
                <section className="match-detail-card">
                  <div className="eyebrow">Community</div>
                  <h3>{match.groupName}</h3>

                  {match.groupMemberCount !== null && (
                    <p>{match.groupMemberCount} community members</p>
                  )}
                </section>
              )}
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
