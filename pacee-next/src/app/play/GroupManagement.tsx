
"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import {
  createGroup,
  fetchMyGroups,
  type Group,
} from "@/lib/profile";

type MatchOption = {
  id: string;
  title: string;
  sport: string;
  status: string;
  maxPlayers: number;
  currentPlayers: number;
};

type CreatedMatchOption = {
  id: string;
  title: string;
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

type MergeRequestsResponse = {
  mergeRequests: MergeRequest[];
};

type Props = {
  matches: MatchOption[];
  createdMatches: CreatedMatchOption[];
};

const panelStyle: React.CSSProperties = {
  border: "1px solid #e5e5e0",
  borderRadius: 14,
  padding: 20,
  marginBottom: 20,
  background: "#fff",
  color: "#171715",
};

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 7,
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

const primaryButtonStyle: React.CSSProperties = {
  border: 0,
  borderRadius: 8,
  padding: "10px 15px",
  background: "#171715",
  color: "#fff",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 600,
};

const secondaryButtonStyle: React.CSSProperties = {
  border: "1px solid #d8d8d3",
  borderRadius: 8,
  padding: "9px 13px",
  background: "#fff",
  color: "#171715",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 600,
};

function readableStatus(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function GroupManagement({
  matches,
  createdMatches,
}: Props) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [groupName, setGroupName] = useState("");
  const [groupSport, setGroupSport] = useState("");
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupError, setGroupError] = useState("");
  const [groupSuccess, setGroupSuccess] = useState("");

  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [mergeMessage, setMergeMessage] = useState("");
  const [sendingMerge, setSendingMerge] = useState(false);
  const [mergeError, setMergeError] = useState("");
  const [mergeSuccess, setMergeSuccess] = useState("");

  const [selectedCreatedMatchId, setSelectedCreatedMatchId] = useState("");
  const [mergeRequests, setMergeRequests] = useState<MergeRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState("");
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [responseError, setResponseError] = useState("");
  const [responseSuccess, setResponseSuccess] = useState("");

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
          : nextGroups[0]?.id ?? ""
      );
    } catch (err) {
      setGroupError(
        err instanceof Error ? err.message : "Unable to load your groups."
      );
    } finally {
      setLoadingGroups(false);
    }
  }, []);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  async function handleCreateGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGroupError("");
    setGroupSuccess("");

    const name = groupName.trim();

    if (!name) {
      setGroupError("Enter a group name.");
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
        ...(groupSport.trim() ? { sportName: groupSport.trim() } : {}),
      });

      setGroupName("");
      setGroupSport("");
      setGroupSuccess(`Group "${result.group.name}" created successfully.`);

      await loadGroups();

      if (result.group?.id) {
        setSelectedGroupId(result.group.id);
      }
    } catch (err) {
      setGroupError(
        err instanceof Error ? err.message : "Unable to create the group."
      );
    } finally {
      setCreatingGroup(false);
    }
  }

  async function handleRequestMerge(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMergeError("");
    setMergeSuccess("");

    if (!selectedMatchId || !selectedGroupId) {
      setMergeError("Select both a match and a group.");
      return;
    }

    const selectedMatch = matches.find(
      (match) => match.id === selectedMatchId
    );

    if (!selectedMatch) {
      setMergeError("That match is no longer available in the current list.");
      return;
    }

    if (
      selectedMatch.status.toLowerCase() !== "open" ||
      selectedMatch.currentPlayers >= selectedMatch.maxPlayers
    ) {
      setMergeError("Choose an open match with available player slots.");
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
        }
      );

      setMergeMessage("");
      setMergeSuccess("Merge request sent successfully.");
    } catch (err) {
      setMergeError(
        err instanceof Error
          ? err.message
          : "Unable to send the merge request."
      );
    } finally {
      setSendingMerge(false);
    }
  }

  async function loadMergeRequests(matchId: string) {
    setSelectedCreatedMatchId(matchId);
    setMergeRequests([]);
    setRequestsError("");
    setResponseError("");
    setResponseSuccess("");

    if (!matchId) return;

    try {
      setLoadingRequests(true);
      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/signin";
        return;
      }

      const data = await api<MergeRequestsResponse>(
        `/api/v1/matches/${matchId}/merge-requests`,
        { token }
      );

      setMergeRequests(
        Array.isArray(data.mergeRequests) ? data.mergeRequests : []
      );
    } catch (err) {
      setRequestsError(
        err instanceof Error
          ? err.message
          : "Unable to load merge requests."
      );
    } finally {
      setLoadingRequests(false);
    }
  }

  async function handleRespond(
    request: MergeRequest,
    action: "accept" | "decline"
  ) {
    setResponseError("");
    setResponseSuccess("");

    try {
      setRespondingId(request.id);
      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/signin";
        return;
      }

      await api<{ mergeRequest: MergeRequest }>(
        `/api/v1/matches/${request.matchId}/merge-requests/${request.id}`,
        {
          method: "PATCH",
          token,
          body: { action },
        }
      );

      setResponseSuccess(
        action === "accept"
          ? "Merge request accepted."
          : "Merge request declined."
      );

      await loadMergeRequests(request.matchId);
    } catch (err) {
      setResponseError(
        err instanceof Error
          ? err.message
          : `Unable to ${action} the merge request.`
      );
    } finally {
      setRespondingId(null);
    }
  }

  const eligibleMatches = matches.filter(
    (match) =>
      match.status.toLowerCase() === "open" &&
      match.currentPlayers < match.maxPlayers
  );

  return (
    <section aria-labelledby="group-management-title" style={{ marginBottom: 36 }}>
      <div style={{ marginBottom: 18 }}>
        <h2 id="group-management-title" style={{ margin: 0, fontSize: 26 }}>
          Groups & Merge Requests
        </h2>
        <p style={{ margin: "6px 0 0", color: "#666" }}>
          Create a group, request to join another match as a group, or manage
          requests for matches you organize.
        </p>
      </div>

      <div style={panelStyle}>
        <h3 style={{ margin: "0 0 8px", fontSize: 20 }}>Create a Group</h3>
        <p style={{ color: "#666", margin: "0 0 16px", fontSize: 14 }}>
          Create a group to organize your players. Group creation does not
          automatically link it to a match.
        </p>

        {groupError && <p role="alert" style={{ color: "#a11b1b" }}>{groupError}</p>}
        {groupSuccess && <p role="status" style={{ color: "#176b3a" }}>{groupSuccess}</p>}

        <form onSubmit={handleCreateGroup}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 14,
              alignItems: "end",
            }}
          >
            <label style={fieldStyle}>
              Group name *
              <input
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
              <input
                value={groupSport}
                onChange={(event) => setGroupSport(event.target.value)}
                maxLength={80}
                disabled={creatingGroup}
                placeholder="e.g. Padel"
                style={inputStyle}
              />
            </label>

            <button
              type="submit"
              style={primaryButtonStyle}
              disabled={creatingGroup}
            >
              {creatingGroup ? "Creating..." : "Create Group"}
            </button>
          </div>
        </form>

        <div style={{ marginTop: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
              flexWrap: "wrap",
              marginBottom: 10,
            }}
          >
            <strong>Your Groups</strong>
            <button
              type="button"
              style={secondaryButtonStyle}
              onClick={() => void loadGroups()}
              disabled={loadingGroups}
            >
              {loadingGroups ? "Refreshing..." : "Refresh groups"}
            </button>
          </div>

          {loadingGroups ? (
            <p role="status" style={{ color: "#666" }}>Loading groups...</p>
          ) : groups.length === 0 ? (
            <p style={{ color: "#666" }}>You haven't created or joined any groups yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {groups.map((group) => (
                <div
                  key={group.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    padding: 12,
                    background: "#f8f8f6",
                    borderRadius: 8,
                  }}
                >
                  <span>
                    <strong>{group.name}</strong>
                    <span style={{ color: "#666", fontSize: 13 }}>
                      {" "}· {group.memberCount}{" "}
                      {group.memberCount === 1 ? "member" : "members"}
                      {group.sportName ? ` · ${group.sportName}` : ""}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={panelStyle}>
        <h3 style={{ margin: "0 0 8px", fontSize: 20 }}>
          Request a Group Merge
        </h3>
        <p style={{ color: "#666", margin: "0 0 16px", fontSize: 14 }}>
          Ask a match creator to let your group join their match. The creator
          must approve the request, and available slots must accommodate the
          group.
        </p>

        {mergeError && <p role="alert" style={{ color: "#a11b1b" }}>{mergeError}</p>}
        {mergeSuccess && <p role="status" style={{ color: "#176b3a" }}>{mergeSuccess}</p>}

        <form onSubmit={handleRequestMerge}>
          <div style={{ display: "grid", gap: 14 }}>
            <label style={fieldStyle}>
              Your group *
              <select
                value={selectedGroupId}
                onChange={(event) => setSelectedGroupId(event.target.value)}
                required
                disabled={loadingGroups || groups.length === 0 || sendingMerge}
                style={inputStyle}
              >
                <option value="">Select a group</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.memberCount} members)
                  </option>
                ))}
              </select>
            </label>

            <label style={fieldStyle}>
              Match *
              <select
                value={selectedMatchId}
                onChange={(event) => setSelectedMatchId(event.target.value)}
                required
                disabled={eligibleMatches.length === 0 || sendingMerge}
                style={inputStyle}
              >
                <option value="">Select an open match</option>
                {eligibleMatches.map((match) => (
                  <option key={match.id} value={match.id}>
                    {match.title} · {match.sport} ·{" "}
                    {match.maxPlayers - match.currentPlayers} slots left
                  </option>
                ))}
              </select>
            </label>

            {eligibleMatches.length === 0 && (
              <p style={{ margin: 0, color: "#666", fontSize: 13 }}>
                No open matches with available slots are currently in the
                loaded discovery results.
              </p>
            )}

            <label style={fieldStyle}>
              Message (optional)
              <textarea
                value={mergeMessage}
                onChange={(event) => setMergeMessage(event.target.value)}
                maxLength={500}
                rows={3}
                disabled={sendingMerge}
                placeholder="Introduce your group to the match creator."
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </label>

            <div>
              <button
                type="submit"
                style={primaryButtonStyle}
                disabled={
                  sendingMerge ||
                  loadingGroups ||
                  !selectedGroupId ||
                  !selectedMatchId
                }
              >
                {sendingMerge ? "Sending request..." : "Request Group Merge"}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div style={panelStyle}>
        <h3 style={{ margin: "0 0 8px", fontSize: 20 }}>
          Manage Requests for My Matches
        </h3>
        <p style={{ color: "#666", margin: "0 0 16px", fontSize: 14 }}>
          Select a match you created to view its group merge requests.
        </p>

        <label style={fieldStyle}>
          Match you created
          <select
            value={selectedCreatedMatchId}
            onChange={(event) => void loadMergeRequests(event.target.value)}
            disabled={createdMatches.length === 0 || loadingRequests}
            style={inputStyle}
          >
            <option value="">Select one of your matches</option>
            {createdMatches.map((match) => (
              <option key={match.id} value={match.id}>
                {match.title}
              </option>
            ))}
          </select>
        </label>

        {createdMatches.length === 0 && (
          <p style={{ color: "#666" }}>Create a match first to manage its merge requests.</p>
        )}

        {loadingRequests && (
          <p role="status" style={{ color: "#666" }}>Loading merge requests...</p>
        )}

        {requestsError && (
          <p role="alert" style={{ color: "#a11b1b" }}>{requestsError}</p>
        )}

        {responseError && (
          <p role="alert" style={{ color: "#a11b1b" }}>{responseError}</p>
        )}

        {responseSuccess && (
          <p role="status" style={{ color: "#176b3a" }}>{responseSuccess}</p>
        )}

        {selectedCreatedMatchId &&
          !loadingRequests &&
          !requestsError &&
          mergeRequests.length === 0 && (
            <p style={{ color: "#666" }}>No merge requests found for this match.</p>
          )}

        {mergeRequests.length > 0 && (
          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            {mergeRequests.map((request) => {
              const pending = request.status.toLowerCase() === "pending";
              const canRespond = request.canRespond && pending;
              const responding = respondingId === request.id;

              return (
                <article
                  key={request.id}
                  style={{
                    border: "1px solid #e5e5e0",
                    borderRadius: 10,
                    padding: 14,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>
                        {request.groupName}
                      </h4>
                      <p style={{ margin: 0, color: "#666", fontSize: 14 }}>
                        Requested by {request.requesterName || "A player"}
                        {" · "}
                        {request.groupMemberCount}{" "}
                        {request.groupMemberCount === 1 ? "member" : "members"}
                      </p>
                    </div>

                    <span
                      style={{
                        padding: "5px 9px",
                        borderRadius: 999,
                        background: pending ? "#fff4d6" : "#f0f0ed",
                        color: "#333",
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {readableStatus(request.status)}
                    </span>
                  </div>

                  {request.message && (
                    <p style={{ margin: "12px 0 0", whiteSpace: "pre-wrap" }}>
                      {request.message}
                    </p>
                  )}

                  <p style={{ margin: "10px 0 0", color: "#777", fontSize: 12 }}>
                    Requested{" "}
                    {new Date(request.createdAt).toLocaleString("en-IN")}
                  </p>

                  {canRespond ? (
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        flexWrap: "wrap",
                        marginTop: 14,
                      }}
                    >
                      <button
                        type="button"
                        style={primaryButtonStyle}
                        disabled={responding}
                        onClick={() => void handleRespond(request, "accept")}
                      >
                        {responding ? "Processing..." : "Accept"}
                      </button>
                      <button
                        type="button"
                        style={secondaryButtonStyle}
                        disabled={responding}
                        onClick={() => void handleRespond(request, "decline")}
                      >
                        Decline
                      </button>
                    </div>
                  ) : (
                    <p style={{ margin: "12px 0 0", color: "#666", fontSize: 13 }}>
                      {pending
                        ? "Only the match creator can respond to this request."
                        : "This request has already been handled."}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {selectedCreatedMatchId && !loadingRequests && (
          <button
            type="button"
            style={{ ...secondaryButtonStyle, marginTop: 14 }}
            onClick={() => void loadMergeRequests(selectedCreatedMatchId)}
          >
            Refresh merge requests
          </button>
        )}
      </div>
    </section>
  );
}
