
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import Loader from "@/components/ui/Loader";
import { getAuthToken } from "@/lib/auth";
import { fetchMyGroups, type Group } from "@/lib/profile";
import FilterDropdown from "@/components/FilterDropdown";

type ManagedGroup = Group & {
  role?: string;
  source?: string;
};

type PublicGroup = {
  id: string;
  name: string;
  description: string | null;
  sportName: string | null;
  memberCount: number;
  maxMembers: number | null;
  createdAt: string;
};

type MergeRequest = {
  id: string;
  source_group_id: string;
  target_group_id: string;
  source_group_name: string;
  target_group_name: string;
  status: "pending" | "approved" | "declined" | "cancelled" | "expired";
  message: string | null;
  created_at: string;
  can_respond: boolean;
  can_cancel: boolean;
};

const COMMUNITY_SPORTS = [
  "Badminton",
  "Football",
  "Basketball",
  "Cricket",
  "Tennis",
  "Table Tennis",
  "Swimming",
  "Volleyball",
];

const panel: CSSProperties = {
  boxSizing: "border-box",
  minWidth: 0,
  border: "1px solid #e7e7e2",
  borderRadius: 14,
  padding: 14,
  background: "#fff",
  color: "#171715",
};

const field: CSSProperties = {
  display: "grid",
  gap: 8,
  minWidth: 0,
  fontSize: 14,
  fontWeight: 650,
};

const input: CSSProperties = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "11px 12px",
  border: "1px solid #d8d8d3",
  borderRadius: 9,
  background: "#fff",
  color: "#171715",
  font: "inherit",
  fontWeight: 400,
  outlineOffset: 2,
};

const primary: CSSProperties = {
  border: 0,
  borderRadius: 9,
  padding: "11px 15px",
  background: "#171715",
  color: "#fff",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 700,
};

const secondary: CSSProperties = {
  border: "1px solid #d8d8d3",
  borderRadius: 9,
  padding: "10px 14px",
  background: "#fff",
  color: "#171715",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 650,
};

const sectionIntro: CSSProperties = {
  maxWidth: 760,
  marginBottom: 20,
};

const groupLinkStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  width: "100%",
  minWidth: 0,
  minHeight: 38,
  marginTop: "auto",
  padding: "7px 6px",
  boxSizing: "border-box",
  background: "#f1f1ef",
  border: "1px solid #d4d4d0",
  borderRadius: 9,
  color: "#171715",
  fontSize: 12,
  fontWeight: 750,
  lineHeight: 1.3,
  textAlign: "center",
  textDecoration: "none",
  overflowWrap: "anywhere",
  boxShadow: "none",
};

function statusLabel(status: string) {
  if (status === "approved") return "Completed";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function SkeletonBlock({
  width = "100%",
  height = 14,
  radius = 7,
}: {
  width?: string;
  height?: number;
  radius?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className="community-skeleton"
      style={{
        width,
        height,
        borderRadius: radius,
        flexShrink: 0,
      }}
    />
  );
}

function GroupCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="group-card-skeleton"
      style={{
        ...panel,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div className="skeleton-group-heading">
        <SkeletonBlock width="32px" height={32} radius={9} />
        <div className="skeleton-group-copy">
          <SkeletonBlock width="85%" height={13} />
          <SkeletonBlock width="65%" height={10} />
        </div>
      </div>

      <div className="skeleton-description">
        <SkeletonBlock width="100%" height={9} />
        <SkeletonBlock width="72%" height={9} />
      </div>

      <div style={{ marginTop: "auto" }}>
        <SkeletonBlock width="100%" height={34} radius={8} />
      </div>
    </div>
  );
}

function ProposalCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="proposal-skeleton"
      style={{
        ...panel,
        display: "grid",
        gap: 16,
      }}
    >
      <div className="proposal-skeleton-heading">
        <div className="proposal-skeleton-copy">
          <SkeletonBlock width="80%" height={18} />
          <SkeletonBlock width="45%" height={12} />
        </div>
        <SkeletonBlock width="76px" height={27} radius={999} />
      </div>
      <SkeletonBlock width="92%" />
      <SkeletonBlock width="65%" />
    </div>
  );
}

export default function CommunityGroupsUI() {
  const [groups, setGroups] = useState<PublicGroup[]>([]);
  const [myGroups, setMyGroups] = useState<ManagedGroup[]>([]);
  const [requests, setRequests] = useState<MergeRequest[]>([]);
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("");
  const [sourceGroupId, setSourceGroupId] = useState("");
  const [targetGroupId, setTargetGroupId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAuthToken();

      if (!token) {
        setGroups([]);
        setMyGroups([]);
        setRequests([]);
        setError("Sign in to discover groups and manage merger proposals.");
        return;
      }

      const [discovery, mine, mergerData] = await Promise.all([
        api<{ groups: PublicGroup[] }>(
          `/api/v1/groups/discover?search=${encodeURIComponent(
            search,
          )}&sport=${encodeURIComponent(sport)}`,
          { token },
        ),
        fetchMyGroups(token),
        api<{ requests: MergeRequest[] }>(
          "/api/v1/groups/merge-requests",
          { token },
        ),
      ]);

      setGroups(
        Array.isArray(discovery.groups)
          ? discovery.groups.map((group) => ({
              ...group,
              memberCount: Number(group.memberCount) || 0,
              maxMembers:
                group.maxMembers == null
                  ? null
                  : Number(group.maxMembers),
            }))
          : [],
      );

      setMyGroups(Array.isArray(mine.groups) ? mine.groups : []);
      setRequests(
        Array.isArray(mergerData.requests) ? mergerData.requests : [],
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load Community.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, sport]);

  useEffect(() => {
    const handle = window.setTimeout(() => void load(), 200);
    return () => window.clearTimeout(handle);
  }, [load]);

  const adminGroups = useMemo(
    () =>
      myGroups.filter(
        (group) => group.source !== "chat" && group.role === "admin",
      ),
    [myGroups],
  );

  async function createProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (
      !sourceGroupId ||
      !targetGroupId ||
      sourceGroupId === targetGroupId
    ) {
      setError("Choose two different groups.");
      return;
    }

    setBusy(true);

    try {
      const token = await getAuthToken();

      if (!token) {
        setError("Please sign in first.");
        return;
      }

      await api("/api/v1/groups/merge-requests", {
        method: "POST",
        token,
        body: {
          sourceGroupId,
          targetGroupId,
          ...(message.trim() ? { message: message.trim() } : {}),
        },
      });

      setMessage("");
      setNotice(
        "Proposal sent. The receiving group's admin must approve it.",
      );

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send proposal.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function decide(
    requestId: string,
    action: "approve" | "decline" | "cancel",
  ) {
    setError("");
    setNotice("");
    setBusy(true);

    try {
      const token = await getAuthToken();

      if (!token) {
        setError("Please sign in first.");
        return;
      }

      await api(`/api/v1/groups/merge-requests/${requestId}`, {
        method: "PATCH",
        token,
        body: { action },
      });

      setNotice(
        action === "approve"
          ? "Merger completed. Source-group memberships and chat participation have moved to the receiving group."
          : action === "decline"
            ? "Proposal declined."
            : "Proposal cancelled.",
      );

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update proposal.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="container community-groups"
      style={{ paddingTop: 34, paddingBottom: 64 }}
    >
      <style jsx>{`
        .community-groups {
          min-width: 0;
        }

        .community-skeleton {
          background: linear-gradient(
            100deg,
            rgba(120, 120, 110, 0.07) 20%,
            rgba(120, 120, 110, 0.15) 38%,
            rgba(120, 120, 110, 0.07) 58%
          );
          background-size: 200% 100%;
          animation: community-shimmer 1.5s ease-in-out infinite;
        }

        .group-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          align-items: stretch;
        }

        .group-card,
        .group-card-skeleton {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
          min-height: 204px;
          height: auto;
          box-sizing: border-box;
        }

        .group-card {
          padding: 12px !important;
          transition:
            border-color 160ms ease,
            box-shadow 160ms ease;
        }

        .group-card:hover {
          border-color: #d4d4cd !important;
          box-shadow: 0 5px 16px rgb(23 23 21 / 5%);
        }

        .group-card-heading {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
        }

        .group-avatar {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          border-radius: 9px;
          background: #fff0e9;
          color: #fa4402;
          font-size: 15px;
          font-weight: 850;
        }

        .group-card-copy {
          flex: 1;
          min-width: 0;
        }

        .group-card-copy h3 {
          display: -webkit-box;
          margin: 0;
          overflow: hidden;
          overflow-wrap: anywhere;
          font-size: 14px;
          font-weight: 750;
          line-height: 1.3;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .group-card-copy p {
          margin: 4px 0 0;
          color: #777770;
          font-size: 10px;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .group-description {
          flex: 0 1 auto;
          min-height: 2.8em;
          margin: 0;
          color: #555650;
          font-size: 12px;
          line-height: 1.4;
          max-height: 4.2em;
          overflow: auto;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
          scrollbar-width: thin;
          scrollbar-color: #c9c9c2 transparent;
          padding-right: 2px;
        }

        .group-description::-webkit-scrollbar {
          width: 4px;
        }

        .group-description::-webkit-scrollbar-thumb {
          background: #c9c9c2;
          border-radius: 99px;
        }

        .group-link {
          transition:
            background 180ms ease,
            box-shadow 180ms ease,
            transform 180ms ease;
        }

       .group-link:hover {
  background: #e5e5e2 !important;
  border-color: #a3a39d !important;
  box-shadow: none;
  transform: translateY(-1px);
}

.group-link:active {
  background: #dcdcd8 !important;
  transform: translateY(0);
  box-shadow: none;
}

.group-link:focus-visible {
  outline: 2px solid #171715;
  outline-offset: 3px;
}

.group-link-arrow {
  flex-shrink: 0;
  color: #171715;
  font-size: 17px;
  line-height: 1;
}

        .community-groups button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .community-filter-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(min(100%, 230px), 1fr)
          );
          gap: 16px;
        }

        .community-form-panel {
          display: grid;
          gap: 16px;
        }

        .message-counter {
          color: #85857e;
          font-size: 12px;
          font-weight: 400;
          text-align: right;
        }

        .admin-help {
          margin: 0;
          color: #666;
          font-size: 13px;
          line-height: 1.6;
        }

        .skeleton-group-heading {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
        }

        .skeleton-group-copy,
        .skeleton-description,
        .proposal-skeleton-copy {
          display: grid;
          gap: 7px;
          min-width: 0;
        }

        .skeleton-group-copy,
        .proposal-skeleton-copy {
          flex: 1;
        }

        .skeleton-description {
          gap: 6px;
        }

        .proposal-skeleton-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }

        .proposal-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          flex-wrap: wrap;
        }

        .proposal-copy {
          min-width: 0;
          flex: 1 1 240px;
        }

        .proposal-copy h3 {
          margin: 0 0 7px;
          font-size: 17px;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }

        .proposal-copy p {
          margin: 0;
          color: #777770;
          font-size: 12px;
          line-height: 1.5;
        }

        .proposal-status {
          display: inline-flex;
          align-items: center;
          padding: 6px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 750;
          white-space: nowrap;
        }

        .proposal-status-pending {
          background: #fff4d6;
          color: #805b00;
        }

        .proposal-status-approved {
          background: #eaf7ee;
          color: #176b3a;
        }

        .proposal-status-declined,
        .proposal-status-cancelled,
        .proposal-status-expired {
          background: #f0f0ed;
          color: #555650;
        }

        .proposal-message {
          margin: 16px 0 0;
          color: #555650;
          font-size: 14px;
          line-height: 1.65;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .proposal-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px solid #eeeeea;
        }

        .proposal-approved-note {
          margin: 16px 0 0;
          padding-top: 13px;
          border-top: 1px solid #eeeeea;
          color: #176b3a;
          font-size: 13px;
          line-height: 1.6;
        }

        .community-panel {
          min-width: 0;
        }

        @keyframes community-shimmer {
          from {
            background-position: 100% 0;
          }
          to {
            background-position: -100% 0;
          }
        }

        @media (max-width: 1100px) {
          .group-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 640px) {
          .group-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .group-card,
          .group-card-skeleton {
            min-height: 204px;
            height: auto;
          }

          .group-card {
            padding: 9px !important;
            gap: 7px;
          }

          .community-groups :global(.community-panel) {
            padding: 13px !important;
          }

          .community-filter-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 13px;
          }

          .group-card-heading {
            gap: 6px;
          }

          .group-avatar {
            width: 29px;
            height: 29px;
            font-size: 13px;
          }

          .group-card-copy h3 {
            font-size: 12px;
            line-height: 1.3;
          }

          .group-card-copy p {
            font-size: 9px;
          }

          .group-card .group-description {
            font-size: 11px;
            line-height: 1.35;
          }

          .group-link {
            min-height: 36px;
            padding: 7px 4px;
            gap: 4px;
            border-radius: 9px;
            font-size: 10px;
          }

          .group-link-arrow {
            font-size: 14px;
          }

          .skeleton-group-heading {
            gap: 7px;
          }

          .proposal-heading {
            gap: 9px;
          }

          .proposal-copy {
            flex-basis: 100%;
          }

          .proposal-copy h3 {
            font-size: 15px;
          }

          .proposal-actions > button {
            flex: 1 1 auto;
          }
        }

        @media (max-width: 360px) {
          .group-grid {
            gap: 8px;
          }

          .group-card {
            padding: 7px !important;
          }

          .group-card-heading {
            gap: 5px;
          }

          .group-avatar {
            width: 25px;
            height: 25px;
            font-size: 12px;
          }

          .group-card-copy h3 {
            font-size: 11px;
          }

          .group-card-copy p {
            font-size: 8px;
          }

          .group-link {
            font-size: 9px;
            padding: 7px 3px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .community-skeleton {
            animation: none;
          }

          .group-card,
          .group-link {
            transition: none;
          }
        }
      `}</style>

      <section
        aria-labelledby="community-discover-title"
        style={{ marginBottom: 42 }}
      >
        <div style={sectionIntro}>
          <div className="eyebrow">Find your people</div>
          <h2
            id="community-discover-title"
            className="section-title"
            style={{ marginBottom: 10 }}
          >
            Discover sports groups.
          </h2>
          <p className="subhead" style={{ marginBottom: 0 }}>
            Explore real PACEE groups by name or sport. Group discovery does
            not automatically add you to a group.
          </p>
        </div>

        <div
          className="community-panel"
          style={{ ...panel, marginBottom: 22 }}
        >
          <div className="community-filter-grid">
            <label style={field}>
              Search groups
              <input
                style={input}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Group name or description"
                maxLength={100}
              />
            </label>

            <label style={field}>
              Sport
              <FilterDropdown
                label="Filter groups by sport"
                value={sport}
                onChange={setSport}
                wide
                highlightSelected
                flipOnOverflow
                options={[
                  { label: "All sports", value: "" },
                  ...COMMUNITY_SPORTS.map((name) => ({ label: name, value: name })),
                ]}
              />
            </label>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            style={{
              color: "#a11b1b",
              background: "#fff5f4",
              border: "1px solid #f3d4d0",
              padding: "11px 14px",
              borderRadius: 10,
              margin: "0 0 14px",
              overflowWrap: "anywhere",
            }}
          >
            {error}
          </p>
        )}

        {notice && (
          <p
            role="status"
            style={{
              color: "#176b3a",
              background: "#f1faf4",
              border: "1px solid #d5ecdc",
              padding: "11px 14px",
              borderRadius: 10,
              margin: "0 0 14px",
              overflowWrap: "anywhere",
            }}
          >
            {notice}
          </p>
        )}

        {loading ? (
          <div
            className="group-grid"
            aria-label="Loading sports groups"
            role="status"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <GroupCardSkeleton key={index} />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="community-panel" style={panel}>
            <strong>No groups found.</strong>
            <p style={{ color: "#666", margin: "7px 0 0", lineHeight: 1.6 }}>
              Try another search or sport filter.
            </p>
          </div>
        ) : (
          <div className="group-grid">
            {groups.map((group) => (
              <article
                key={group.id}
                className="group-card community-panel"
                style={panel}
              >
                <div className="group-card-heading">
                  <div className="group-avatar" aria-hidden="true">
                    {group.name.trim().charAt(0).toUpperCase() || "G"}
                  </div>

                  <div className="group-card-copy">
                    <h3>{group.name}</h3>
                    <p>
                      {group.sportName || "Multi-sport"} ·{" "}
                      {group.maxMembers != null
                        ? `${group.memberCount} / ${group.maxMembers} members`
                        : `${group.memberCount} ${
                            group.memberCount === 1 ? "member" : "members"
                          }`}
                    </p>
                  </div>
                </div>

                <p className="group-description">
                  {group.description || "A PACEE sports group."}
                </p>

                <p aria-label="Group reliability unavailable" style={{ color: "#696963", fontSize: 12, margin: "0 0 12px" }}>
                  Group reliability: Not available yet
                </p>

                <Link
                  className="group-link"
                  href={`/groups/${encodeURIComponent(group.id)}`}
                  style={groupLinkStyle}
                >
                  <span>View group &amp; members</span>
                  <span className="group-link-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby="community-merger-title"
        style={{ marginBottom: 42 }}
      >
        <div style={sectionIntro}>
          <div className="eyebrow">Admin-to-admin</div>
          <h2
            id="community-merger-title"
            className="section-title"
            style={{ marginBottom: 10 }}
          >
            Propose a group merger.
          </h2>
          <p className="subhead" style={{ marginBottom: 0 }}>
            The proposing group’s admin starts the proposal. An admin of the
            receiving group must approve it within 60 minutes. Approval
            completes the merger, transfers memberships and chat participation,
            and retains the source group for history.
          </p>
        </div>

        <div className="community-panel" style={panel}>
          <form onSubmit={createProposal} className="community-form-panel">
            <label style={field}>
              Your group (you must be an admin)
              <FilterDropdown
                label="Your group (you must be an admin)"
                value={sourceGroupId}
                onChange={setSourceGroupId}
                disabled={busy || adminGroups.length === 0}
                wide
                highlightSelected
                flipOnOverflow
                options={[
                  { label: "Select your group", value: "" },
                  ...adminGroups.map((group) => ({
                    label: group.name,
                    value: group.id,
                  })),
                ]}
              />
            </label>

            <label style={field}>
              Receiving group
              <FilterDropdown
                label="Receiving group"
                value={targetGroupId}
                onChange={setTargetGroupId}
                disabled={busy}
                wide
                highlightSelected
                flipOnOverflow
                options={[
                  { label: "Select a group", value: "" },
                  ...groups
                    .filter((group) => group.id !== sourceGroupId)
                    .map((group) => ({
                      label: `${group.name}${group.sportName ? ` · ${group.sportName}` : ""}`,
                      value: group.id,
                    })),
                ]}
              />
            </label>

            <label style={field}>
              Message (optional)
              <textarea
                style={{ ...input, resize: "vertical", lineHeight: 1.5 }}
                rows={3}
                maxLength={500}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Explain why the groups should collaborate."
                disabled={busy}
              />
              <span className="message-counter">{message.length}/500</span>
            </label>

            {adminGroups.length === 0 && (
              <p className="admin-help">
                You need to be an admin of a squad group to propose a merger.
              </p>
            )}

            <div>
              <button
                type="submit"
                style={primary}
                disabled={
                  busy ||
                  adminGroups.length === 0 ||
                  !sourceGroupId ||
                  !targetGroupId ||
                  sourceGroupId === targetGroupId
                }
              >
                {busy ? (
  <Loader variant="button" label="Processing..." />
) : (
  "Send merger proposal"
)}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section aria-labelledby="community-requests-title">
        <div style={sectionIntro}>
          <div className="eyebrow">Your admin inbox</div>
          <h2
            id="community-requests-title"
            className="section-title"
            style={{ marginBottom: 10 }}
          >
            Merger proposals.
          </h2>
          <p className="subhead" style={{ marginBottom: 0 }}>
            Only admins of either group can see a proposal. Only the receiving
            group’s admin can approve or decline it.
          </p>
        </div>

        {loading ? (
          <div
            aria-label="Loading merger proposals"
            role="status"
            style={{ display: "grid", gap: 12 }}
          >
            <ProposalCardSkeleton />
            <ProposalCardSkeleton />
          </div>
        ) : requests.length === 0 ? (
          <div className="community-panel" style={panel}>
            <p style={{ margin: 0, color: "#666", lineHeight: 1.6 }}>
              No merger proposals for groups you administer.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {requests.map((request) => (
              <article
                key={request.id}
                className="community-panel"
                style={{ ...panel, padding: 20 }}
              >
                <div className="proposal-heading">
                  <div className="proposal-copy">
                    <h3>
                      {request.source_group_name} → {request.target_group_name}
                    </h3>
                    <p>
                      Created{" "}
                      {new Date(request.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <span
                    className={`proposal-status proposal-status-${request.status}`}
                  >
                    {statusLabel(request.status)}
                  </span>
                </div>

                {request.message && (
                  <p className="proposal-message">{request.message}</p>
                )}

                {request.status === "pending" &&
                  (request.can_respond || request.can_cancel) && (
                    <div className="proposal-actions">
                      {request.can_respond && (
                        <>
                          <button
                            type="button"
                            style={primary}
                            disabled={busy}
                            onClick={() => void decide(request.id, "approve")}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            style={secondary}
                            disabled={busy}
                            onClick={() => void decide(request.id, "decline")}
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {request.can_cancel && (
                        <button
                          type="button"
                          style={secondary}
                          disabled={busy}
                          onClick={() => void decide(request.id, "cancel")}
                        >
                          Cancel proposal
                        </button>
                      )}
                    </div>
                  )}

                {request.status === "approved" && (
                  <p className="proposal-approved-note">
                    Merger completed. Source-group members were transferred to
                    the receiving group; the source group remains retained for
                    historical references.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
