"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { createGroup, fetchMyGroups, type Group } from "@/lib/profile";
import StyledDropdown from "./StyledDropdown";

type MatchOption = {
  id: string;
  title: string;
  sport: string;
  status: string;
  maxPlayers: number;
  currentPlayers: number;
  dateTime?: string | null;
  venue?: string | null;
};

type CreatedMatchOption = {
  id: string;
  title: string;
  sport?: string;
  dateTime?: string | null;
  venue?: string | null;
  maxPlayers?: number;
  currentPlayers?: number;
};

type MergeRequest = {
  id: string;
  matchId: string;
  requesterId: string;
  requesterName: string | null;
  requesterAvatarUrl?: string | null;
  conversationId: string | null;
  groupName: string;
  groupSport?: string | null;
  groupMemberCount: number;
  status: string;
  message: string | null;
  createdAt: string;
  updatedAt?: string | null;
  canRespond: boolean;
};

type MergeRequestsResponse = { mergeRequests: MergeRequest[] };

type MatchRequestsCard = {
  match: CreatedMatchOption;
  sport: string;
  dateTime: string | null;
  venue: string | null;
  maxPlayers: number | null;
  currentPlayers: number | null;
  requests: MergeRequest[];
  lastActivity: number;
  hasAccepted: boolean;
};

type RequestFilter = "all" | "pending" | "accepted" | "rejected";

const colors = {
  page: "#f7f6f2",
  card: "#ffffff",
  ink: "#191918",
  muted: "#6b6b65",
  border: "#e5e3dc",
  soft: "#f5f4f0",
  accent: "#e45436",
  accentSoft: "#fff0eb",
  success: "#176b3a",
  successSoft: "#eaf6ee",
  warning: "#8a5a00",
  warningSoft: "#fff4d6",
  danger: "#a11b1b",
  dangerSoft: "#fff0f0",
};

const sports = [
  "Badminton",
  "Basketball",
  "Cricket",
  "Cycling",
  "Football",
  "Running",
  "Swimming",
  "Table Tennis",
  "Tennis",
  "Trekking",
  "Volleyball",
  "Yoga",
  "Padel",
  "Pickleball",
  "Multi-sport",
  "Other",
];



const panelStyle: React.CSSProperties = {
  border: `1px solid ${colors.border}`,
  borderRadius: 16,
  padding: "clamp(16px, 3vw, 24px)",
  marginBottom: 0,
  background: colors.card,
  color: colors.ink,
  boxShadow: "0 4px 18px rgba(25, 25, 24, 0.035)",
  minWidth: 0,
  boxSizing: "border-box",
};

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 7,
  fontSize: 14,
  fontWeight: 600,
  minWidth: 0,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "11px 12px",
  border: `1px solid ${colors.border}`,
  borderRadius: 9,
  background: "#fff",
  color: colors.ink,
  font: "inherit",
  fontWeight: 400,
  outlineOffset: 2,
};

const primaryButtonStyle: React.CSSProperties = {
  border: 0,
  borderRadius: 9,
  padding: "10px 15px",
  background: colors.ink,
  color: "#fff",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 650,
  transition: "opacity 140ms ease, transform 140ms ease",
};

const secondaryButtonStyle: React.CSSProperties = {
  border: `1px solid ${colors.border}`,
  borderRadius: 9,
  padding: "9px 13px",
  background: "#fff",
  color: colors.ink,
  cursor: "pointer",
  font: "inherit",
  fontWeight: 600,
};

const disabledButtonStyle: React.CSSProperties = {
  opacity: 0.5,
  cursor: "not-allowed",
};

function readableStatus(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizedStatus(
  status: string,
): "pending" | "accepted" | "rejected" | "other" {
  const value = status.toLowerCase();
  if (value === "pending") return "pending";
  if (value === "accepted" || value === "approved") return "accepted";
  if (value === "rejected" || value === "declined") return "rejected";
  return "other";
}

function timestamp(value?: string | null) {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function dateLabel(value?: string | null) {
  if (!value) return "Date not available";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function initials(value: string | null | undefined) {
  const parts = (value || "Player").trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function statusPillStyle(status: string): React.CSSProperties {
  const normalized = normalizedStatus(status);
  if (normalized === "pending") {
    return { background: colors.warningSoft, color: colors.warning };
  }
  if (normalized === "accepted") {
    return { background: colors.successSoft, color: colors.success };
  }
  if (normalized === "rejected") {
    return { background: colors.dangerSoft, color: colors.danger };
  }
  return { background: colors.soft, color: colors.muted };
}

function progressPercent(current: number, total: number) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (current / total) * 100));
}

function isAtCapacity(group: Group) {
  const limit = Number(group.maxMembers);
  const count = Number(group.memberCount ?? 0);

  // An absent or invalid limit should not introduce a new restriction.
  return Number.isFinite(limit) && limit > 0 && count >= limit;
}

function actionCannotFit(
  request: MergeRequest,
  availableSlots: number | null,
) {
  return (
    availableSlots !== null &&
    request.groupMemberCount > availableSlots
  );
}

export default function GroupManagement({
  matches,
  createdMatches,
}: {
  matches: MatchOption[];
  createdMatches: CreatedMatchOption[];
}) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  const [groupName, setGroupName] = useState("");
  const [groupSport, setGroupSport] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [maxMembers, setMaxMembers] = useState("10");
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupError, setGroupError] = useState("");
  const [groupSuccess, setGroupSuccess] = useState("");

  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [mergeMessage, setMergeMessage] = useState("");
  const [sendingMerge, setSendingMerge] = useState(false);
  const [mergeError, setMergeError] = useState("");
  const [mergeSuccess, setMergeSuccess] = useState("");

  const [matchRequestCards, setMatchRequestCards] =
    useState<MatchRequestsCard[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState("");
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [responseError, setResponseError] = useState("");
  const [responseSuccess, setResponseSuccess] = useState("");
  const [requestFilter, setRequestFilter] =
    useState<RequestFilter>("all");

  const loadGroups = useCallback(async () => {
    setLoadingGroups(true);
    setGroupError("");

    try {
      const token = await getAuthToken();

      if (!token) {
        setGroups([]);
        setGroupError("Please sign in to manage groups.");
        return;
      }

      const data = await fetchMyGroups(token);
      const nextGroups = Array.isArray(data.groups) ? data.groups : [];

      setGroups(nextGroups);
      setSelectedGroupId((current) =>
        nextGroups.some((group) => group.id === current)
          ? current
          : nextGroups[0]?.id ?? "",
      );
    } catch (err) {
      setGroupError(
        err instanceof Error
          ? err.message
          : "Unable to load your groups.",
      );
    } finally {
      setLoadingGroups(false);
    }
  }, []);
const [confirmRequest, setConfirmRequest] = useState<{
  request: MergeRequest;
  action: "accept" | "decline";
} | null>(null);
  const loadAllMatchRequests = useCallback(async () => {
    setLoadingRequests(true);
    setRequestsError("");
    setResponseError("");

    try {
      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/signin";
        return;
      }

      const results = await Promise.all(
        createdMatches.map(async (createdMatch) => {
          const response = await api<MergeRequestsResponse>(
            `/api/v1/matches/${createdMatch.id}/merge-requests`,
            { token },
          );

          const requests = Array.isArray(response.mergeRequests)
            ? response.mergeRequests
            : [];

          if (requests.length === 0) return null;

          const fullMatch = matches.find(
            (item) => item.id === createdMatch.id,
          );

          const requestActivity = requests.reduce(
            (latest, request) =>
              Math.max(
                latest,
                timestamp(request.updatedAt),
                timestamp(request.createdAt),
              ),
            0,
          );

          return {
            match: createdMatch,
            sport:
              fullMatch?.sport ||
              createdMatch.sport ||
              "Sport not specified",
            dateTime:
              fullMatch?.dateTime ?? createdMatch.dateTime ?? null,
            venue: fullMatch?.venue ?? createdMatch.venue ?? null,
            maxPlayers:
              fullMatch?.maxPlayers ?? createdMatch.maxPlayers ?? null,
            currentPlayers:
              fullMatch?.currentPlayers ??
              createdMatch.currentPlayers ??
              null,
            requests: [...requests].sort((a, b) => {
              const statusA = normalizedStatus(a.status);
              const statusB = normalizedStatus(b.status);

              if (statusA === "accepted" && statusB !== "accepted") {
                return -1;
              }
              if (statusB === "accepted" && statusA !== "accepted") {
                return 1;
              }

              return timestamp(b.createdAt) - timestamp(a.createdAt);
            }),
            lastActivity: requestActivity,
            hasAccepted: requests.some(
              (request) =>
                normalizedStatus(request.status) === "accepted",
            ),
          } satisfies MatchRequestsCard;
        }),
      );

      const cards = results.filter(
        (item): item is MatchRequestsCard => item !== null,
      );

      cards.sort((a, b) => {
        if (a.hasAccepted !== b.hasAccepted) {
          return a.hasAccepted ? -1 : 1;
        }
        return b.lastActivity - a.lastActivity;
      });

      setMatchRequestCards(cards);
    } catch (err) {
      setRequestsError(
        err instanceof Error
          ? err.message
          : "Unable to load merge requests. Please try again.",
      );
    } finally {
      setLoadingRequests(false);
    }
  }, [createdMatches, matches]);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  useEffect(() => {
    if (createdMatches.length === 0) {
      setMatchRequestCards([]);
      setLoadingRequests(false);
      return;
    }

    void loadAllMatchRequests();
  }, [loadAllMatchRequests, createdMatches.length]);
useEffect(() => {
  if (!confirmRequest) return;

  const previousOverflow = document.body.style.overflow;

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      setConfirmRequest(null);
    }
  }

  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", handleKeyDown);

  return () => {
    document.body.style.overflow = previousOverflow;
    document.removeEventListener("keydown", handleKeyDown);
  };
}, [confirmRequest]);
  async function handleCreateGroup(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setGroupError("");
    setGroupSuccess("");

    const name = groupName.trim();
    const description = groupDescription.trim();
    const memberLimit = Number(maxMembers);

    if (!name) {
      setGroupError("Enter a group name.");
      return;
    }

    if (
      !Number.isInteger(memberLimit) ||
      memberLimit < 1 ||
      memberLimit > 1000
    ) {
      setGroupError(
        "Maximum members must be a whole number between 1 and 1000.",
      );
      return;
    }

    if (description.length > 1000) {
      setGroupError("Description cannot exceed 1000 characters.");
      return;
    }

    try {
      setCreatingGroup(true);
      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/signin";
        return;
      }

      const result = await createGroup(token, {
        name,
        ...(groupSport.trim()
          ? { sportName: groupSport.trim() }
          : {}),
        description,
        maxMembers: memberLimit,
      });

      setGroupName("");
      setGroupSport("");
      setGroupDescription("");
      setMaxMembers("10");
      setGroupSuccess(
        `Group "${result.group.name}" created successfully.`,
      );

      await loadGroups();

      if (result.group?.id) {
        setSelectedGroupId(result.group.id);
      }
    } catch (err) {
      setGroupError(
        err instanceof Error
          ? err.message
          : "Unable to create the group.",
      );
    } finally {
      setCreatingGroup(false);
    }
  }

  const selectedGroup = groups.find(
    (group) => group.id === selectedGroupId,
  );

  const selectedGroupAtCapacity = selectedGroup
    ? isAtCapacity(selectedGroup)
    : false;

  async function handleRequestMerge(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setMergeError("");
    setMergeSuccess("");

    if (!selectedMatchId || !selectedGroupId) {
      setMergeError("Select both a match and a group.");
      return;
    }

    const group = groups.find(
      (item) => item.id === selectedGroupId,
    );

    if (!group) {
      setMergeError("That group is no longer available.");
      return;
    }

    // Client-side guard for immediate feedback.
    // The server must still enforce capacity and admin permissions.
    if (isAtCapacity(group)) {
      setMergeError(
        "Your group has reached its member limit and cannot request a merge.",
      );
      return;
    }

    const selectedMatch = matches.find(
      (match) => match.id === selectedMatchId,
    );

    if (!selectedMatch) {
      setMergeError(
        "That match is no longer available in the current list.",
      );
      return;
    }

    if (
      selectedMatch.status.toLowerCase() !== "open" ||
      selectedMatch.currentPlayers >= selectedMatch.maxPlayers
    ) {
      setMergeError(
        "Choose an open match with available player slots.",
      );
      return;
    }

    if (
      Number(group.memberCount ?? 0) >
      selectedMatch.maxPlayers - selectedMatch.currentPlayers
    ) {
      setMergeError(
        "There are not enough open player slots for all members of your group.",
      );
      return;
    }

    try {
      setSendingMerge(true);
      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/signin";
        return;
      }

      await api<{ mergeRequest: MergeRequest }>(
        `/api/v1/matches/${selectedMatchId}/merge-requests`,
        {
          method: "POST",
          token,
          body: {
            groupId: selectedGroupId,
            ...(mergeMessage.trim()
              ? { message: mergeMessage.trim() }
              : {}),
          },
        },
      );

      setMergeMessage("");
      setMergeSuccess("Merge request sent successfully.");
    } catch (err) {
      setMergeError(
        err instanceof Error
          ? err.message
          : "Unable to send the merge request.",
      );
    } finally {
      setSendingMerge(false);
    }
  }

    function handleRespond(
    request: MergeRequest,
    action: "accept" | "decline",
  ) {
    setResponseError("");
    setResponseSuccess("");

    const card = matchRequestCards.find(
      (item) => item.match.id === request.matchId,
    );

    const availableSlots =
      card?.maxPlayers != null && card.currentPlayers != null
        ? Math.max(0, card.maxPlayers - card.currentPlayers)
        : null;

    if (
      action === "accept" &&
      availableSlots !== null &&
      request.groupMemberCount > availableSlots
    ) {
      setResponseError(
        `Cannot accept "${request.groupName}": ${availableSlots} slot${availableSlots === 1 ? "" : "s"} available, but this group has ${request.groupMemberCount} members.`,
      );
      return;
    }

    setConfirmRequest({ request, action });
  }
async function confirmResponse() {
  if (!confirmRequest || respondingId) return;

  const { request, action } = confirmRequest;

  setConfirmRequest(null);
  setResponseError("");
  setResponseSuccess("");

  const previousCards = matchRequestCards;

  setRespondingId(request.id);

  setMatchRequestCards((current) =>
    current.map((matchCard) => ({
      ...matchCard,
      requests: matchCard.requests.map((item) =>
        item.id === request.id
          ? {
              ...item,
              status: action === "accept" ? "accepted" : "rejected",
            }
          : item,
      ),
      hasAccepted:
        matchCard.hasAccepted ||
        (action === "accept" &&
          matchCard.requests.some((item) => item.id === request.id)),
    })),
  );

  try {
    const token = await getAuthToken();

    if (!token) {
      setMatchRequestCards(previousCards);
      window.location.href = "/signin";
      return;
    }

    await api<{ mergeRequest: MergeRequest }>(
      `/api/v1/matches/${request.matchId}/merge-requests/${request.id}`,
      {
        method: "PATCH",
        token,
        body: { action },
      },
    );

    setResponseSuccess(
      action === "accept"
        ? "Merge request accepted."
        : "Merge request rejected.",
    );

    await loadAllMatchRequests();
  } catch (err) {
    setMatchRequestCards(previousCards);

    setResponseError(
      err instanceof Error
        ? err.message
        : `Unable to ${
            action === "accept" ? "accept" : "reject"
          } the merge request.`,
    );
  } finally {
    setRespondingId(null);
  }
}


  const eligibleMatches = matches.filter(
    (match) =>
      match.status.toLowerCase() === "open" &&
      match.currentPlayers < match.maxPlayers,
  );

  const visibleCards = useMemo(
    () =>
      matchRequestCards
        .map((card) => ({
          ...card,
          visibleRequests: card.requests.filter((request) =>
            requestFilter === "all"
              ? true
              : normalizedStatus(request.status) === requestFilter,
          ),
        }))
        .filter((card) => card.visibleRequests.length > 0),
    [matchRequestCards, requestFilter],
  );

  const pendingCount = matchRequestCards.reduce(
    (total, card) =>
      total +
      card.requests.filter(
        (request) => normalizedStatus(request.status) === "pending",
      ).length,
    0,
  );
// function confirmResponse() {
//   if (!confirmRequest) return;

//   const { request, action } = confirmRequest;
//   setConfirmRequest(null);
//   void handleRespond(request, action);
// }
  return (
    <>
      <style>{`
        .gm-input:focus-visible,
        .gm-button:focus-visible,
        .gm-filter:focus-visible,
        .gm-group-link:focus-visible {
          outline: 3px solid rgba(228, 84, 54, .35);
          outline-offset: 2px;
        }
.gm-input {
  min-height: 44px;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

select.gm-input {
  appearance: none;
  -webkit-appearance: none;
  padding-right: 42px !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b6b65' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  cursor: pointer;
}

.gm-input:focus {
  border-color: #e45436 !important;
  box-shadow: 0 0 0 3px rgba(228, 84, 54, 0.1);
}

.gm-input:disabled {
  background-color: #f5f4f0;
  cursor: not-allowed;
}
        .gm-button:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .gm-button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .gm-card {
          transition: box-shadow 160ms ease, border-color 160ms ease;
        }

        .gm-card:hover {
          border-color: #d7d3ca;
          box-shadow: 0 5px 18px rgba(25,25,24,.045);
        }

        .gm-group-link {
          display: block;
          color: inherit;
          text-decoration: none;
          border-radius: 12px;
        }

        .gm-group-link:focus-visible {
          outline-offset: 3px;
        }

        .gm-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.48fr) minmax(0, 1fr);
          gap: 24px;
          width: 100%;
          min-width: 0;
          align-items: stretch;
        }

        .gm-left-column {
          display: grid;
          align-content: start;
          gap: 20px;
          min-width: 0;
        }

        .gm-panel {
          min-width: 0;
          margin-bottom: 0 !important;
        }

        .gm-manage-panel {
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 680px;
          height: 100%;
        }

        .gm-request-list {
          display: grid;
          gap: 12px;
          min-height: 0;
          flex: 1;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding: 2px 6px 2px 2px;
          scrollbar-gutter: stable;
        }

        .gm-request-item + .gm-request-item {
          border-top: 1px solid ${colors.border};
          padding-top: 16px !important;
        }

        .gm-manage-status {
          flex: 0 0 auto;
        }

        @media (min-width: 1024px) {
          .gm-manage-panel {
            position: static;
            align-self: stretch;
          }

          .gm-request-list {
            max-height: 1000px;
          }
        }

        @media (max-width: 1023px) {
          .gm-layout {
            grid-template-columns: minmax(0, 1fr);
          }

          .gm-manage-panel {
            min-height: 500px;
            height: auto;
          }

          .gm-request-list {
            max-height: 650px;
          }
        }

        @media (max-width: 600px) {
          .gm-panel {
            padding: 16px !important;
          }

          .gm-header {
            align-items: flex-start !important;
          }

          .gm-manage-panel {
            min-height: 0;
          }

          .gm-request-list {
            max-height: 65vh;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gm-button, .gm-card {
            transition: none !important;
          }

          .gm-button:hover:not(:disabled) {
            transform: none;
          }
        }
      `}</style>

      <div className="gm-layout">
        <div className="gm-left-column">
          <section className="gm-panel" style={panelStyle}>
            <h3 style={{ margin: "0 0 7px", fontSize: 20, letterSpacing: "-.02em" }}>
              Create a Group
            </h3>
            <p style={{ color: colors.muted, margin: "0 0 18px", fontSize: 14, lineHeight: 1.5 }}>
              Create a group to organize your players. Group creation does not automatically link it to a match.
            </p>

            {groupError && (
              <p role="alert" style={{ color: colors.danger, background: colors.dangerSoft, padding: "10px 12px", borderRadius: 9 }}>
                {groupError}
              </p>
            )}
            {groupSuccess && (
              <p role="status" style={{ color: colors.success, background: colors.successSoft, padding: "10px 12px", borderRadius: 9 }}>
                {groupSuccess}
              </p>
            )}

            <form onSubmit={handleCreateGroup}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: 14, alignItems: "end" }}>
                <label style={fieldStyle}>
                  Group name *
                  <input
                    className="gm-input"
                    value={groupName}
                    onChange={(event) => setGroupName(event.target.value)}
                    maxLength={100}
                    required
                    disabled={creatingGroup}
                    placeholder="e.g. Weekend Padel Squad"
                    style={inputStyle}
                  />
                </label>

                <label style={fieldStyle}>
                  Sport (optional)
                  <StyledDropdown
  value={groupSport}
  onChange={setGroupSport}
  placeholder="Select a sport"
  disabled={creatingGroup}
  ariaLabel="Sport"
  options={sports.map((sport) => ({
    value: sport,
    label: sport,
  }))}
/>
                </label>

                <label style={fieldStyle}>
                  Maximum members *
                  <input
                    className="gm-input"
                    type="number"
                    value={maxMembers}
                    onChange={(event) => setMaxMembers(event.target.value)}
                    min={1}
                    max={1000}
                    step={1}
                    required
                    disabled={creatingGroup}
                    style={inputStyle}
                  />
                </label>

                <label style={{ ...fieldStyle, gridColumn: "1 / -1" }}>
                  Group description (optional)
                  <textarea
                    className="gm-input"
                    value={groupDescription}
                    onChange={(event) => setGroupDescription(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    disabled={creatingGroup}
                    placeholder="Describe your group, its goals, and the players you're looking for."
                    style={{ ...inputStyle, resize: "vertical" }}
                  />
                  <span style={{ color: colors.muted, fontSize: 12, fontWeight: 400, textAlign: "right" }}>
                    {groupDescription.length}/1000 characters
                  </span>
                </label>

                <div style={{ gridColumn: "1 / -1" }}>
                  <button
                    className="gm-button"
                    type="submit"
                    style={{ ...primaryButtonStyle, ...(creatingGroup ? disabledButtonStyle : {}) }}
                    disabled={creatingGroup}
                  >
                    {creatingGroup ? "Creating…" : "Create Group"}
                  </button>
                </div>
              </div>
            </form>

            <div style={{ marginTop: 24, borderTop: `1px solid ${colors.border}`, paddingTop: 18 }}>
              <div className="gm-header" style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
                <div>
                  <strong style={{ fontSize: 16 }}>Your Groups</strong>
                  <p style={{ margin: "3px 0 0", color: colors.muted, fontSize: 13 }}>
                    Select a group when requesting to join a match. Open a group to see its details and members.
                  </p>
                </div>
                <button
                  className="gm-button"
                  type="button"
                  style={{ ...secondaryButtonStyle, ...(loadingGroups ? disabledButtonStyle : {}) }}
                  onClick={() => void loadGroups()}
                  disabled={loadingGroups}
                >
                  {loadingGroups ? "Refreshing…" : "Refresh groups"}
                </button>
              </div>

              {loadingGroups ? (
                <div role="status" aria-label="Loading groups" style={{ display: "grid", gap: 8 }}>
                  {[1, 2].map((item) => (
                    <div key={item} style={{ height: 70, borderRadius: 10, background: colors.soft }} />
                  ))}
                </div>
              ) : groups.length === 0 ? (
                <div style={{ padding: 18, background: colors.soft, borderRadius: 12, textAlign: "center" }}>
                  <p style={{ margin: "0 0 5px", fontWeight: 650 }}>No groups yet</p>
                  <p style={{ margin: 0, color: colors.muted, fontSize: 14 }}>
                    Create your first group above to get started.
                  </p>
                </div>
              ) : (
                <div
  aria-label="Your groups"
  style={{
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(min(100%, 250px), 1fr))",
  gap: 10,
  maxHeight: 520,
  overflowY: "auto",
  overscrollBehavior: "contain",
  padding: "2px 6px 2px 2px",
  alignContent: "start",
}}
>
                  {groups.map((group) => {
                    const memberCount = Number(group.memberCount ?? 0);
                    const memberLimit = Number(group.maxMembers ?? 0);
                    const percent = memberLimit > 0
                      ? progressPercent(memberCount, memberLimit)
                      : 0;
                    const full = isAtCapacity(group);

                    return (
                      <Link
                        key={group.id}
                        href={`/groups/${encodeURIComponent(group.id)}`}
                        className="gm-group-link"
                        aria-label={`View ${group.name}, ${memberCount} of ${group.maxMembers ?? "unspecified"} members`}
                      >
                        <article
                          className="gm-card"
                          style={{
                            border: `1px solid ${colors.border}`,
                            borderRadius: 12,
                            padding: 14,
                            minWidth: 0,
                            height: "100%",
                            boxSizing: "border-box",
                            background: "#fff",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ display: "block", overflowWrap: "anywhere" }}>
                                {group.name}
                              </strong>
                              <span style={{ color: colors.muted, fontSize: 13, lineHeight: 1.6 }}>
                                {group.sportName || "Multi-sport"} · {memberCount} / {group.maxMembers ?? "—"} members
                              </span>
                              <span style={{ display: "block", color: colors.muted, fontSize: 11, marginTop: 4 }}>
                                Group reliability: Not available yet
                              </span>
                            </div>
                            <span aria-hidden="true" style={{ width: 34, height: 34, flex: "0 0 auto", display: "grid", placeItems: "center", borderRadius: 10, background: colors.accentSoft, color: colors.accent, fontWeight: 800 }}>
                              {initials(group.name)}
                            </span>
                          </div>

                          {memberLimit > 0 && (
                            <div
                              aria-label={`${memberCount} of ${memberLimit} members`}
                              role="progressbar"
                              aria-valuemin={0}
                              aria-valuemax={memberLimit}
                              aria-valuenow={Math.min(memberCount, memberLimit)}
                              style={{ marginTop: 12, height: 5, borderRadius: 99, background: colors.soft, overflow: "hidden" }}
                            >
                              <div style={{ height: "100%", width: `${percent}%`, background: colors.accent, borderRadius: 99 }} />
                            </div>
                          )}

                          <span style={{ display: "block", marginTop: 10, color: full ? colors.danger : colors.muted, fontSize: 12, fontWeight: 600 }}>
                            {full ? "Member limit reached" : "View group and members →"}
                          </span>
                        </article>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="gm-panel" style={panelStyle}>
            <h3 style={{ margin: "0 0 7px", fontSize: 20, letterSpacing: "-.02em" }}>
              Request a Group Merge
            </h3>
            <p style={{ color: colors.muted, margin: "0 0 18px", fontSize: 14, lineHeight: 1.5 }}>
              Ask a match creator to let your group join their match. The creator must approve the request, and enough slots must be available.
            </p>

            {mergeError && (
              <p role="alert" style={{ color: colors.danger, background: colors.dangerSoft, padding: "10px 12px", borderRadius: 9 }}>
                {mergeError}
              </p>
            )}
            {mergeSuccess && (
              <p role="status" style={{ color: colors.success, background: colors.successSoft, padding: "10px 12px", borderRadius: 9 }}>
                {mergeSuccess}
              </p>
            )}

            <form onSubmit={handleRequestMerge}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 14 }}>
                <label style={fieldStyle}>
                  Your group *
                  <StyledDropdown
  value={selectedGroupId}
  onChange={(value) => {
    setSelectedGroupId(value);
    setMergeError("");
    setMergeSuccess("");
  }}
  placeholder="Select a group"
  disabled={loadingGroups || groups.length === 0 || sendingMerge}
  required
  ariaLabel="Your group"
  options={groups.map((group) => ({
    value: group.id,
    label: `${group.name} (${group.memberCount ?? 0} members)${
      isAtCapacity(group) ? " — Limit reached" : ""
    }`,
  }))}
/>
                </label>

                <label style={fieldStyle}>
                  Match *
                  <StyledDropdown
  value={selectedMatchId}
  onChange={setSelectedMatchId}
  placeholder="Select an open match"
  disabled={eligibleMatches.length === 0 || sendingMerge}
  required
  ariaLabel="Match"
  options={eligibleMatches.map((match) => ({
    value: match.id,
    label: `${match.title} · ${match.sport} · ${
      match.maxPlayers - match.currentPlayers
    } slots left`,
  }))}
/>
                </label>

                {selectedGroupAtCapacity && (
                  <p
                    role="alert"
                    style={{
                      gridColumn: "1 / -1",
                      margin: 0,
                      color: colors.danger,
                      background: colors.dangerSoft,
                      padding: "10px 12px",
                      borderRadius: 9,
                      fontSize: 13,
                      lineHeight: 1.5,
                    }}
                  >
                    Your group has reached its member limit and cannot request a merge. Choose another group to continue.
                  </p>
                )}

                <label style={{ ...fieldStyle, gridColumn: "1 / -1" }}>
                  Message (optional)
                  <textarea
                    className="gm-input"
                    value={mergeMessage}
                    onChange={(event) => setMergeMessage(event.target.value)}
                    maxLength={500}
                    rows={3}
                    disabled={sendingMerge}
                    placeholder="Introduce your group to the match creator."
                    style={{ ...inputStyle, resize: "vertical" }}
                  />
                  <span style={{ color: colors.muted, fontSize: 12, fontWeight: 400, textAlign: "right" }}>
                    {mergeMessage.length}/500 characters
                  </span>
                </label>

                {eligibleMatches.length === 0 && (
                  <p style={{ margin: 0, color: colors.muted, fontSize: 13, gridColumn: "1 / -1" }}>
                    No open matches with available slots are currently in the loaded discovery results.
                  </p>
                )}

                <div style={{ gridColumn: "1 / -1" }}>
                  <button
                    className="gm-button"
                    type="submit"
                    style={{
                      ...primaryButtonStyle,
                      ...(sendingMerge || loadingGroups || !selectedGroupId || !selectedMatchId || selectedGroupAtCapacity
                        ? disabledButtonStyle
                        : {}),
                    }}
                    disabled={
                      sendingMerge ||
                      loadingGroups ||
                      !selectedGroupId ||
                      !selectedMatchId ||
                      selectedGroupAtCapacity
                    }
                  >
                    {sendingMerge ? "Sending request…" : "Request Group Merge"}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>

        <section className="gm-panel gm-manage-panel" style={panelStyle}>
          <div className="gm-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap", marginBottom: 8 }}>
            <div style={{ minWidth: 0, flex: "1 1 220px" }}>
              <h3 style={{ margin: "0 0 7px", fontSize: 20, letterSpacing: "-.02em" }}>
                Manage Requests for My Matches
              </h3>
              <p style={{ color: colors.muted, margin: 0, fontSize: 14, lineHeight: 1.5 }}>
                All matches you created are checked automatically. Matches appear here only when they have merge requests.
              </p>
            </div>
            <button
              className="gm-button"
              type="button"
              style={{ ...secondaryButtonStyle, ...(loadingRequests ? disabledButtonStyle : {}) }}
              onClick={() => void loadAllMatchRequests()}
              disabled={loadingRequests || createdMatches.length === 0}
            >
              {loadingRequests ? "Refreshing…" : "Refresh requests"}
            </button>
          </div>

          {responseError && (
            <p role="alert" style={{ color: colors.danger, background: colors.dangerSoft, padding: "10px 12px", borderRadius: 9 }}>
              {responseError}
            </p>
          )}
          {responseSuccess && (
            <p role="status" style={{ color: colors.success, background: colors.successSoft, padding: "10px 12px", borderRadius: 9 }}>
              {responseSuccess}
            </p>
          )}
          {requestsError && (
            <p role="alert" style={{ color: colors.danger, background: colors.dangerSoft, padding: "10px 12px", borderRadius: 9 }}>
              {requestsError}
            </p>
          )}

          {createdMatches.length === 0 ? (
            <div style={{ marginTop: 16, padding: 22, textAlign: "center", background: colors.soft, borderRadius: 12 }}>
              <p style={{ margin: "0 0 5px", fontWeight: 650 }}>No matches to manage yet</p>
              <p style={{ margin: 0, color: colors.muted, fontSize: 14 }}>
                Create a match first to manage its merge requests.
              </p>
            </div>
          ) : loadingRequests && matchRequestCards.length === 0 ? (
            <div role="status" aria-label="Loading merge requests" style={{ display: "grid", gap: 10, marginTop: 16 }}>
              {[1, 2].map((item) => (
                <div key={item} style={{ height: 110, borderRadius: 12, background: colors.soft }} />
              ))}
            </div>
          ) : matchRequestCards.length === 0 && !requestsError ? (
            <div style={{ marginTop: 16, padding: 24, textAlign: "center", background: colors.soft, borderRadius: 12 }}>
              <div aria-hidden="true" style={{ width: 44, height: 44, margin: "0 auto 10px", display: "grid", placeItems: "center", borderRadius: 14, background: "#fff", fontSize: 22 }}>
                ✉
              </div>
              <p style={{ margin: 0, color: colors.muted, lineHeight: 1.6 }}>
                No merge requests yet. When another group asks to join your match, it&apos;ll appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="gm-manage-status" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "18px 0 14px" }}>
                <span style={{ color: colors.muted, fontSize: 13, marginRight: 3 }}>
                  {pendingCount} pending
                </span>

                {(["all", "pending", "accepted", "rejected"] as RequestFilter[]).map((filter) => {
                  const active = requestFilter === filter;

                  return (
                    <button
                      key={filter}
                      className="gm-filter"
                      type="button"
                      onClick={() => setRequestFilter(filter)}
                      aria-pressed={active}
                      style={{
                        border: `1px solid ${active ? colors.ink : colors.border}`,
                        borderRadius: 999,
                        padding: "7px 12px",
                        background: active ? colors.ink : "#fff",
                        color: active ? "#fff" : colors.ink,
                        font: "inherit",
                        fontSize: 13,
                        fontWeight: 650,
                        cursor: "pointer",
                      }}
                    >
                      {filter[0].toUpperCase() + filter.slice(1)}
                    </button>
                  );
                })}
              </div>

              {visibleCards.length === 0 ? (
                <p style={{ color: colors.muted, padding: 12 }}>
                  No {requestFilter} requests right now.
                </p>
              ) : (
                <div className="gm-request-list" aria-label="Match merge requests">
                  {visibleCards.map((card) => {
                    const currentPlayers = card.currentPlayers ?? 0;
                    const maxPlayers = card.maxPlayers ?? 0;
                    const slotsKnown =
                      card.currentPlayers !== null && card.maxPlayers !== null;
                    const availableSlots = slotsKnown
                      ? Math.max(0, maxPlayers - currentPlayers)
                      : null;

                    const pendingForMatch = card.requests.filter(
                      (request) => normalizedStatus(request.status) === "pending",
                    ).length;

                    return (
                      <article
                        key={card.match.id}
                        className="gm-card"
                        style={{
                          border: `1px solid ${colors.border}`,
                          borderRadius: 14,
                          overflow: "hidden",
                          background: "#fff",
                        }}
                      >
                        <div style={{ padding: 16, color: colors.ink }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                            <div style={{ minWidth: 0, flex: "1 1 200px" }}>
                              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 7 }}>
                                <h4 style={{ margin: 0, fontSize: 17, overflowWrap: "anywhere" }}>
                                  {card.match.title}
                                </h4>
                                <span style={{ padding: "4px 8px", borderRadius: 999, background: colors.accentSoft, color: colors.accent, fontSize: 11, fontWeight: 800 }}>
                                  {card.sport}
                                </span>
                              </div>
                              <p style={{ margin: 0, color: colors.muted, fontSize: 13, lineHeight: 1.6 }}>
                                {dateLabel(card.dateTime)}
                                {card.venue ? ` · ${card.venue}` : ""}
                              </p>
                            </div>

                            <span style={{ padding: "6px 9px", borderRadius: 8, background: pendingForMatch ? colors.warningSoft : colors.soft, color: pendingForMatch ? colors.warning : colors.muted, fontSize: 12, fontWeight: 750 }}>
                              {pendingForMatch} pending
                            </span>
                          </div>

                          {slotsKnown && (
                            <div style={{ marginTop: 13 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, color: colors.muted, fontSize: 12, marginBottom: 6 }}>
                                <span>Match capacity</span>
                                <span>
                                  {currentPlayers}/{maxPlayers} players · {availableSlots} slots left
                                </span>
                              </div>
                              <div style={{ height: 6, borderRadius: 99, background: colors.soft, overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${progressPercent(currentPlayers, maxPlayers)}%`, background: colors.accent, borderRadius: 99 }} />
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ borderTop: `1px solid ${colors.border}`, padding: 14, display: "grid", gap: 10, background: "#fdfdfb" }}>
                          {card.visibleRequests.map((request) => {
                            const status = normalizedStatus(request.status);
                            const pending = status === "pending";
                            const canRespond = request.canRespond && pending;
                            const responding = respondingId === request.id;
                            const cannotFit = actionCannotFit(request, availableSlots);

                            return (
                              <div key={request.id} className="gm-request-item" style={{ padding: "12px 2px", background: "transparent" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                                  <div style={{ display: "flex", gap: 11, alignItems: "center", minWidth: 0 }}>
                                    <div aria-hidden="true" style={{ width: 42, height: 42, flex: "0 0 auto", borderRadius: 50, overflow: "hidden", display: "grid", placeItems: "center", background: colors.accentSoft, color: colors.accent, fontWeight: 800 }}>
                                      {request.requesterAvatarUrl ? (
                                        <img src={request.requesterAvatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                      ) : (
                                        initials(request.requesterName)
                                      )}
                                    </div>

                                    <div style={{ minWidth: 0 }}>
                                      <h5 style={{ margin: "0 0 3px", fontSize: 15, overflowWrap: "anywhere" }}>
                                        {request.groupName}
                                      </h5>
                                      <p style={{ margin: 0, color: colors.muted, fontSize: 13 }}>
                                        {request.groupSport || card.sport} · {request.groupMemberCount} {request.groupMemberCount === 1 ? "member" : "members"}
                                      </p>
                                      <p style={{ margin: "3px 0 0", color: colors.muted, fontSize: 12 }}>
                                        Requested by {request.requesterName || "A player"}
                                      </p>
                                    </div>
                                  </div>

                                  <span style={{ ...statusPillStyle(request.status), padding: "5px 9px", borderRadius: 999, fontSize: 12, fontWeight: 750, whiteSpace: "nowrap" }}>
                                    {readableStatus(request.status)}
                                  </span>
                                </div>

                                {request.message && (
                                  <p style={{ margin: "12px 0 0", padding: 11, borderRadius: 8, background: colors.soft, whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 14, lineHeight: 1.5 }}>
                                    {request.message}
                                  </p>
                                )}

                                <p style={{ margin: "10px 0 0", color: colors.muted, fontSize: 12 }}>
                                  Requested {dateLabel(request.createdAt)}
                                </p>

                                {pending && cannotFit && (
                                  <p role="status" style={{ margin: "10px 0 0", color: colors.danger, background: colors.dangerSoft, padding: "9px 10px", borderRadius: 8, fontSize: 13 }}>
                                    Cannot accept: only {availableSlots} slot{availableSlots === 1 ? "" : "s"} available, but this group has {request.groupMemberCount} members.
                                  </p>
                                )}

                                {canRespond ? (
                                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 13 }}>
                                    <button
                                      className="gm-button"
                                      type="button"
                                      style={{ ...primaryButtonStyle, ...(responding || cannotFit ? disabledButtonStyle : {}) }}
                                      disabled={responding || cannotFit}
                                      title={cannotFit ? "Not enough available player slots" : "Accept merge request"}
                                      onClick={() => void handleRespond(request, "accept")}
                                    >
                                      {responding ? "Processing…" : "Accept"}
                                    </button>

                                    <button
                                      className="gm-button"
                                      type="button"
                                      style={{ ...secondaryButtonStyle, ...(responding ? disabledButtonStyle : {}) }}
                                      disabled={responding}
                                      onClick={() => void handleRespond(request, "decline")}
                                    >
                                      {responding ? "Processing…" : "Reject"}
                                    </button>
                                  </div>
                                ) : (
                                  <p style={{ margin: "11px 0 0", color: colors.muted, fontSize: 13 }}>
                                    {pending
                                      ? "Only the match creator can respond to this request."
                                      : "This request has already been handled."}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              {confirmRequest && (
  <div
    role="presentation"
    onClick={() => setConfirmRequest(null)}
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 1000,
      display: "grid",
      placeItems: "center",
      padding: 20,
      background: "rgba(20, 20, 18, 0.48)",
      backdropFilter: "blur(4px)",
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="gm-confirm-title"
      onClick={(event) => event.stopPropagation()}
      style={{
        width: "100%",
        maxWidth: 420,
        padding: 24,
        borderRadius: 18,
        background: "#fff",
        color: colors.ink,
        boxShadow: "0 24px 80px rgba(0,0,0,.2)",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          display: "grid",
          placeItems: "center",
          width: 44,
          height: 44,
          marginBottom: 16,
          borderRadius: 13,
          background:
            confirmRequest.action === "accept"
              ? colors.successSoft
              : colors.dangerSoft,
          color:
            confirmRequest.action === "accept"
              ? colors.success
              : colors.danger,
          fontSize: 22,
        }}
      >
        {confirmRequest.action === "accept" ? "✓" : "!"}
      </div>

      <h3
        id="gm-confirm-title"
        style={{ margin: "0 0 8px", fontSize: 21 }}
      >
        {confirmRequest.action === "accept"
          ? "Accept merge request?"
          : "Reject merge request?"}
      </h3>

      <p style={{ margin: "0 0 22px", color: colors.muted, lineHeight: 1.6 }}>
        {confirmRequest.action === "accept"
          ? `Allow "${confirmRequest.request.groupName}" to merge with your match?`
          : `Are you sure you want to reject the request from "${confirmRequest.request.groupName}"?`}
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <button
          className="gm-button"
          type="button"
          style={secondaryButtonStyle}
          onClick={() => setConfirmRequest(null)}
        >
          Cancel
        </button>

        <button
          className="gm-button"
          type="button"
          style={{
            ...primaryButtonStyle,
            background:
              confirmRequest.action === "accept"
                ? colors.success
                : colors.danger,
          }}
          onClick={confirmResponse}
        >
          {confirmRequest.action === "accept"
            ? "Yes, accept"
            : "Yes, reject"}
        </button>
      </div>
    </section>
  </div>
)}
            </>
          )}
        </section>
      </div>
    </>
  );
}
