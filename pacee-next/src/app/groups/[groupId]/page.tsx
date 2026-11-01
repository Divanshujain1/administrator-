
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import GroupSessionsPanel from "./GroupSessionsPanel";


type GroupMember = {
  id: string;
  displayName: string;
  photoURL: string | null;
  city: string | null;
  bio: string | null;
  joinedAt: string | null;
  sports: string[];
  role: string;
  reliabilityScore: number;
  respectScore: number | null;
  matchesPlayed: number | null;
};

type GroupDetails = {
  id: string;
  name: string;
  description: string | null;
  sportName: string | null;
  memberCount: number;
  maxMembers: number | null;
  createdAt: string;
  members: GroupMember[];
};

const panel: React.CSSProperties = {
  border: "1px solid #e5e5e0",
  borderRadius: 18,
  background: "#fff",
  padding: 22,
  color: "#171715",
};

const muted: React.CSSProperties = {
  color: "#696963",
  fontSize: 14,
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase() || "P";
}

function metric(value: number | null | undefined, suffix = "") {
  if (value == null || !Number.isFinite(Number(value)) || Number(value) <= 0) {
    return "–";
  }
  return `${value}${suffix}`;
}

export default function GroupDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = String(params?.groupId ?? "");

  const [group, setGroup] = useState<GroupDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const token = await getAuthToken();

        if (!token) {
          router.replace("/signin");
          return;
        }

        const result = await api<{ group: GroupDetails }>(
          `/api/v1/groups/${encodeURIComponent(groupId)}`,
          { token },
        );

        if (!cancelled) {
          setGroup(result.group);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load this group.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (groupId) void load();

    return () => {
      cancelled = true;
    };
  }, [groupId, router]);


if (loading) {
  return (
    <main
      className="container"
      style={{ paddingTop: 32, paddingBottom: 64 }}
      role="status"
      aria-label="Loading group"
    >
      <style jsx>{`
        .skeleton {
          background: rgba(120, 120, 120, 0.10);
          border: 1px solid rgba(120, 120, 120, 0.06);
          animation: pulse 1.4s ease-in-out infinite;
        }

        .hero-skeleton {
          padding: clamp(22px, 5vw, 42px);
          margin-bottom: 28px;
          border-radius: 18px;
          background: rgba(120, 120, 120, 0.07);
          border: 1px solid rgba(120, 120, 120, 0.10);
        }

        .members-skeleton {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(min(100%, 310px), 1fr)
          );
          gap: 16px;
        }

        .member-skeleton {
          min-width: 0;
          padding: 18px;
          border: 1px solid rgba(120, 120, 120, 0.12);
          border-radius: 18px;
          background: rgba(120, 120, 120, 0.035);
        }

        .line {
          height: 12px;
          border-radius: 6px;
          margin-top: 12px;
        }

        .avatar {
          width: 54px;
          height: 54px;
          flex: 0 0 54px;
          border-radius: 50%;
        }

        .member-header {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-bottom: 18px;
        }

        .member-info {
          flex: 1;
          min-width: 0;
        }

        .stats {
          height: 42px;
          margin-top: 18px;
          border-top: 1px solid rgba(120, 120, 120, 0.12);
          padding-top: 15px;
          box-sizing: content-box;
        }

        .button-skeleton {
          height: 38px;
          margin-top: 16px;
          border-radius: 10px;
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }

        @media (max-width: 600px) {
          .members-skeleton {
            grid-template-columns: minmax(0, 1fr);
            gap: 12px;
          }

          .hero-skeleton {
            padding: 22px;
            margin-bottom: 24px;
          }

          .member-skeleton {
            padding: 15px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .skeleton {
            animation: none;
          }
        }
      `}</style>

      <div
        style={{
          display: "inline-block",
          width: 145,
          height: 15,
          borderRadius: 5,
          marginBottom: 20,
        }}
        className="skeleton"
      />

      <section className="hero-skeleton">
        <div
          className="skeleton"
          style={{ width: 54, height: 54, borderRadius: 16 }}
        />
        <div
          className="skeleton"
          style={{
            width: "min(310px, 75%)",
            height: 34,
            borderRadius: 7,
            marginTop: 20,
          }}
        />
        <div
          className="skeleton"
          style={{
            width: "90%",
            maxWidth: 620,
            height: 12,
            borderRadius: 6,
            marginTop: 14,
          }}
        />
        <div
          className="skeleton"
          style={{
            width: "65%",
            maxWidth: 420,
            height: 12,
            borderRadius: 6,
            marginTop: 8,
          }}
        />
        <div style={{ display: "flex", gap: 9, marginTop: 18 }}>
          <div
            className="skeleton"
            style={{ width: 95, height: 29, borderRadius: 999 }}
          />
          <div
            className="skeleton"
            style={{ width: 125, height: 29, borderRadius: 999 }}
          />
        </div>
      </section>

      <div style={{ marginBottom: 18 }}>
        <div
          className="skeleton"
          style={{ width: 190, height: 24, borderRadius: 6 }}
        />
        <div
          className="skeleton"
          style={{
            width: 270,
            maxWidth: "90%",
            height: 12,
            borderRadius: 6,
            marginTop: 12,
          }}
        />
      </div>

      <div className="members-skeleton" aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <div className="member-skeleton" key={item}>
            <div className="member-header">
              <div className="skeleton avatar" />
              <div className="member-info">
                <div
                  className="skeleton"
                  style={{ width: "75%", height: 15, borderRadius: 5 }}
                />
                <div
                  className="skeleton line"
                  style={{ width: "50%", marginTop: 9 }}
                />
              </div>
            </div>

            <div
              className="skeleton line"
              style={{ width: "45%", marginTop: 0 }}
            />
            <div
              className="skeleton line"
              style={{ width: "90%", height: 34, marginTop: 16 }}
            />
            <div className="skeleton stats" />
            <div className="skeleton button-skeleton" />
          </div>
        ))}
      </div>
    </main>
  );
}


  if (error || !group) {
    return (
      <main className="container" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <Link href="/communities">← Back to Community</Link>
        <section style={{ ...panel, marginTop: 22 }}>
          <h1>Group unavailable</h1>
          <p style={muted}>
            {error || "We couldn’t find this group."}
          </p>
          <Link href="/communities">Return to Community</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <Link
        href="/communities"
        style={{
          display: "inline-block",
          marginBottom: 20,
          color: "inherit",
          textDecoration: "none",
          fontWeight: 700,
        }}
      >
        ← Back to Community
      </Link>

      <section
        style={{
          ...panel,
          padding: "clamp(22px, 5vw, 42px)",
          marginBottom: 28,
          background: "#171715",
          color: "#fff",
          borderColor: "#171715",
        }}
      >
        <div
          style={{
            width: 54,
            height: 54,
            display: "grid",
            placeItems: "center",
            borderRadius: 16,
            background: "#fff0e9",
            color: "#fa4402",
            fontSize: 24,
            fontWeight: 850,
            marginBottom: 18,
          }}
          aria-hidden="true"
        >
          {group.name.trim().charAt(0).toUpperCase() || "G"}
        </div>

        <p
          style={{
            margin: "0 0 8px",
            color: "#ffb59b",
            fontSize: 12,
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: 1.2,
          }}
        >
          Sports community
        </p>

        <h1 style={{ fontSize: "clamp(30px, 5vw, 46px)", margin: "0 0 12px" }}>
          {group.name}
        </h1>

        <p style={{ color: "rgba(255,255,255,.75)", margin: "0 0 18px", lineHeight: 1.7 }}>
          {group.description || "A PACEE sports group. Connect with fellow players and grow together."}
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 9 }}>
          <span style={heroTag}>{group.sportName || "Multi-sport"}</span>
          <span style={heroTag}>
            {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
            {group.maxMembers != null ? ` · ${group.maxMembers} max` : ""}
          </span>
        </div>
        <p aria-label="Group reliability unavailable" style={{ color: "rgba(255,255,255,.72)", fontSize: 13, margin: "14px 0 0" }}>
          Group reliability: Not available yet
        </p>
      </section>

      <GroupSessionsPanel groupId={group.id} />

      <section aria-labelledby="group-members-heading">
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <p className="eyebrow">The people behind the group</p>
            <h2 id="group-members-heading" style={{ margin: "6px 0", fontSize: 27 }}>
              Group members
            </h2>
            <p style={{ ...muted, margin: 0 }}>
              Meet the players and explore their profiles.
            </p>
          </div>
          <span style={{ ...muted, fontWeight: 750 }}>
            {group.members.length} {group.members.length === 1 ? "player" : "players"}
          </span>
        </div>

        {group.members.length === 0 ? (
          <div style={panel}>
            <p style={{ margin: 0 }}>No members to show yet.</p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 310px), 1fr))",
              gap: 16,
            }}
          >
            {group.members.map((member) => (
              <article
                key={member.id}
                style={{
                  ...panel,
                  padding: 18,
                  minWidth: 0,
                  transition: "border-color .18s ease, box-shadow .18s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 13 }}>
                  <div
                    aria-hidden="true"
                    style={{
                      width: 54,
                      height: 54,
                      flex: "0 0 54px",
                      borderRadius: "50%",
                      overflow: "hidden",
                      display: "grid",
                      placeItems: "center",
                      background: "#fff0e9",
                      color: "#fa4402",
                      fontSize: 17,
                      fontWeight: 850,
                    }}
                  >
                    {member.photoURL ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.photoURL}
                        alt=""
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      initials(member.displayName)
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ margin: "2px 0 5px", fontSize: 17, overflowWrap: "anywhere" }}>
                      {member.displayName || "Player"}
                    </h3>
                    {member.city ? (
                      <p style={{ ...muted, margin: "0 0 6px" }}>{member.city}</p>
                    ) : null}

                  </div>

                  {member.role === "admin" ? (
  <span style={adminBadge}>Group admin</span>
) : (
  <Link
    href={`/groups/${encodeURIComponent(groupId)}/members?userId=${encodeURIComponent(member.id)}`}
    aria-label={`View ${member.displayName || "player"}'s profile`}
    title="View profile"
    style={{
      color: "#171715",
      textDecoration: "none",
      fontSize: 23,
      lineHeight: 1,
      padding: 3,
      flexShrink: 0,
    }}
  >
    ↗
  </Link>
)}
                </div>

                {member.sports.length > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 15 }}>
                    {member.sports.map((sport) => (
                      <span key={sport} style={sportTag}>{sport}</span>
                    ))}
                  </div>
                ) : null}

                {member.bio ? (
                  <p style={{ margin: "14px 0 0", lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                    {member.bio}
                  </p>
                ) : (
                  <p style={{ ...muted, margin: "14px 0 0" }}>No bio added yet.</p>
                )}

                <Link

  href={`/groups/${encodeURIComponent(groupId)}/members?userId=${encodeURIComponent(member.id)}`}

                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    width: "100%",
                    boxSizing: "border-box",
                    marginTop: 16,
                    padding: "11px 14px",
                    borderRadius: 10,
                    background: "#171715",
                    color: "#fff",
                    textDecoration: "none",
                    fontWeight: 750,
                    fontSize: 13,
                  }}
                >
                  View profile →
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 18, fontWeight: 850, overflowWrap: "anywhere" }}>{value}</div>
      <div style={{ fontSize: 11, color: "#696963", marginTop: 4 }}>{label}</div>
    </div>
  );
}

const heroTag: React.CSSProperties = {
  borderRadius: 999,
  padding: "7px 11px",
  background: "rgba(255,255,255,.12)",
  color: "#fff",
  fontSize: 12,
  fontWeight: 750,
};

const sportTag: React.CSSProperties = {
  borderRadius: 999,
  padding: "6px 9px",
  background: "#f3f3ef",
  color: "#3d3d38",
  fontSize: 11,
  fontWeight: 700,
};

const adminBadge: React.CSSProperties = {
  display: "inline-flex",
  borderRadius: 999,
  padding: "5px 8px",
  background: "#fff0e9",
  color: "#b83c0a",
  fontSize: 11,
  fontWeight: 800,
};
