
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";

type GroupMember = {
  id: string;
  displayName?: string | null;
  photoURL?: string | null;
  city?: string | null;
  bio?: string | null;
  joinedAt?: string | null;
  sports?: string[] | null;
  role?: string | null;
  reliabilityScore?: number | null;
  respectScore?: number | null;
  matchesPlayed?: number | null;
};

type GroupDetails = {
  id: string;
  name: string;
  description?: string | null;
  sportName?: string | null;
  members?: GroupMember[] | null;
};

function getInitials(name?: string | null) {
  if (!name?.trim()) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatScore(value?: number | null) {
  if (value == null || Number.isNaN(value)) return "—";
  return `${Math.round(value * 10) / 10}`;
}

function formatJoinedDate(value?: string | null) {
  if (!value) return "Not available";
  const dateOnly = value.slice(0, 10);
  const date = new Date(`${dateOnly}T12:00:00`);
  return Number.isNaN(date.valueOf())
    ? "Not available"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function GroupMemberProfilePage() {
  const params = useParams<{ groupId: string }>();
  const searchParams = useSearchParams();

  const groupId = params.groupId;
  const selectedUserId = searchParams.get("userId");

  const [group, setGroup] = useState<GroupDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadGroup = useCallback(async () => {
    if (!groupId) return;

    setLoading(true);
    setError("");

    try {
      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/login";
        return;
      }

      const response = await api<{ group: GroupDetails }>(
        `/api/v1/groups/${encodeURIComponent(groupId)}`,
        { token }
      );

      setGroup(response.group);
    } catch (err) {
      console.error("Failed to load group member profile:", err);

      if (
        err &&
        typeof err === "object" &&
        "status" in err &&
        err.status === 401
      ) {
        window.location.href = "/login";
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load this member profile."
      );
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  const selectedMember =
    group?.members?.find((member) => member.id === selectedUserId) ?? null;

  const displayName =
    selectedMember?.displayName?.trim() || "Community member";

  return (
    <main className="profile-page">
      <div className="profile-container">
        <Link
          href={`/groups/${encodeURIComponent(groupId)}`}
          className="back-link"
        >
          <span aria-hidden="true">←</span>
          Back to {group?.name || "group"}
        </Link>

        {loading ? (
          <section className="state-card" aria-live="polite">
            <div className="loader" />
            <p>Loading member profile...</p>
          </section>
        ) : error ? (
          <section className="state-card">
            <div className="state-icon">!</div>
            <h1>Couldn’t load profile</h1>
            <p>{error}</p>
            <button
              className="primary-button"
              onClick={() => void loadGroup()}
            >
              Try again
            </button>
          </section>
        ) : !group ? (
          <section className="state-card">
            <h1>Group not found</h1>
            <p>This group is no longer available.</p>
          </section>
        ) : !selectedUserId || !selectedMember ? (
          <section className="state-card">
            <div className="state-icon">?</div>
            <h1>Member not found</h1>
            <p>Return to the group and select a member to view their profile.</p>
            <Link
              href={`/groups/${encodeURIComponent(groupId)}`}
              className="primary-button"
            >
              Back to group
            </Link>
          </section>
        ) : (
          <section className="profile-card">
            <header className="profile-cover">
              <div className="cover-circle cover-circle-one" />
              <div className="cover-circle cover-circle-two" />

              <div className="cover-content">
                <span className="cover-eyebrow">PACEE COMMUNITY</span>
                <h1>Member Profile</h1>
                <p>Good people. Great games. Stronger communities.</p>
              </div>
            </header>

            <div className="profile-content">
              <section className="identity-row">
                <div className="avatar">
                  {selectedMember.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedMember.photoURL}
                      alt={`${displayName}'s profile`}
                    />
                  ) : (
                    <span>{getInitials(displayName)}</span>
                  )}
                </div>

                <div className="identity-details">
                  <h2>{displayName}</h2>

                  <div className="identity-tags">
                    {selectedMember.role && (
                      <span className="role-badge">
                        {selectedMember.role}
                      </span>
                    )}

                    {group.sportName && (
                      <span className="sport-badge">
                        {group.sportName}
                      </span>
                    )}
                  </div>

                  {selectedMember.city && (
                    <p className="location">
                      <svg
                        viewBox="0 0 24 24"
                        width="15"
                        height="15"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        aria-hidden="true"
                      >
                        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                        <circle cx="12" cy="10" r="2.5" />
                      </svg>
                      {selectedMember.city}
                    </p>
                  )}
                </div>
              </section>

              <div className="divider" />

              <div className="details-grid">
                <section className="detail-section about-section">
                  <h3>About</h3>
                  <p className="bio">
                    {selectedMember.bio?.trim() ||
                      "This member hasn’t added a bio yet."}
                  </p>
                </section>

                <section className="detail-section sports-section">
                  <h3>Sports interests</h3>

                  {selectedMember.sports?.length ? (
                    <div className="sports-list">
                      {selectedMember.sports.map((sport) => (
                        <span className="sport-chip" key={sport}>
                          <span className="sport-dot" />
                          {sport}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="muted-text">No sports added yet.</p>
                  )}
                </section>
              </div>

              <section className="performance-section">
                <div className="section-heading">
                  <h3>Performance overview</h3>
                  <span>Community stats</span>
                </div>

                <div className="stats-grid">
                  <article className="stat-card">
                    <div className="stat-top">
                      <span className="stat-icon">
                        <svg
                          viewBox="0 0 24 24"
                          width="20"
                          height="20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
                        </svg>
                      </span>
                      <span className="stat-label">Reliability</span>
                    </div>
                    <strong>
                      {formatScore(selectedMember.reliabilityScore)}
                    </strong>
                    <span className="stat-caption">Member score</span>
                  </article>

                  <article className="stat-card">
                    <div className="stat-top">
                      <span className="stat-icon">
                        <svg
                          viewBox="0 0 24 24"
                          width="20"
                          height="20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <path d="M12 21s-8-4.4-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.6-8 11-8 11Z" />
                        </svg>
                      </span>
                      <span className="stat-label">Respect</span>
                    </div>
                    <strong>{formatScore(selectedMember.respectScore)}</strong>
                    <span className="stat-caption">Community score</span>
                  </article>

                  <article className="stat-card">
                    <div className="stat-top">
                      <span className="stat-icon">
                        <svg
                          viewBox="0 0 24 24"
                          width="20"
                          height="20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
                        </svg>
                      </span>
                      <span className="stat-label">Matches played</span>
                    </div>
                    <strong>{selectedMember.matchesPlayed ?? "—"}</strong>
                    <span className="stat-caption">Recorded matches</span>
                  </article>
                </div>
                <p className="stat-caption">Respect and match history are not available yet.</p>
              </section>

              <footer className="profile-footer">
                <span className="footer-dot" />
                <span>
                  Member of <strong>{group.name}</strong>
                </span>
                <span className="footer-divider">/</span>
                <span>Joined {formatJoinedDate(selectedMember.joinedAt)}</span>
                <span className="footer-divider">/</span>
                <span>PACEE Community</span>
              </footer>
            </div>
          </section>
        )}
      </div>

      <style jsx>{`
        .profile-page {
          --pacee-orange: #ff4d0a;
          --pacee-orange-dark: #df3e00;
          --pacee-orange-light: #fff0e9;
          min-height: calc(100vh - 120px);
          box-sizing: border-box;
          padding: 18px 24px 28px;
          background:
            radial-gradient(
              ellipse at 90% 0%,
              rgba(255, 77, 10, 0.09),
              transparent 38%
            ),
            #f7f7f8;
          color: #191919;
        }

        .profile-container {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 16px;
          color: #343434;
          text-decoration: none;
          font-size: 13px;
          font-weight: 650;
        }

        .back-link:hover {
          color: var(--pacee-orange-dark);
        }

        .back-link span {
          font-size: 19px;
        }

        .profile-card {
          width: 100%;
          max-width: 880px;
          margin: 0 auto;
          overflow: hidden;
          border: 1px solid #ececec;
          border-radius: 20px;
          background: #fff;
          box-shadow: 0 12px 35px rgba(24, 24, 24, 0.06);
          transform: none;
          rotate: none;
        }

        .profile-cover {
          position: relative;
          display: flex;
          min-height: 138px;
          box-sizing: border-box;
          align-items: center;
          overflow: hidden;
          padding: 25px 32px;
          background: linear-gradient(115deg, #ff4d0a 0%, #ff672b 58%, #ff8958 100%);
          color: #fff;
        }

        .cover-content {
          position: relative;
          z-index: 1;
        }

        .cover-eyebrow {
          display: block;
          margin-bottom: 7px;
          color: rgba(255, 255, 255, 0.86);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .cover-content h1 {
          margin: 0;
          font-size: clamp(24px, 3vw, 31px);
          font-weight: 850;
          letter-spacing: -0.8px;
        }

        .cover-content p {
          margin: 7px 0 0;
          color: rgba(255, 255, 255, 0.9);
          font-size: 12px;
        }

        .cover-circle {
          position: absolute;
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 50%;
          pointer-events: none;
        }

        .cover-circle-one {
          top: -145px;
          right: 35px;
          width: 330px;
          height: 330px;
        }

        .cover-circle-two {
          top: -90px;
          right: 115px;
          width: 220px;
          height: 220px;
        }

        .profile-content {
          padding: 20px 30px 18px;
        }

        .identity-row {
          display: flex;
          align-items: center;
          gap: 19px;
        }

        .avatar {
          display: flex;
          flex: 0 0 auto;
          width: 88px;
          height: 88px;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 4px solid #fff;
          border-radius: 22px;
          background: #fff0e9;
          color: var(--pacee-orange-dark);
          box-shadow: 0 3px 15px rgba(25, 25, 25, 0.12);
          font-size: 27px;
          font-weight: 850;
        }

        .avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .identity-details {
          min-width: 0;
        }

        .identity-details h2 {
          margin: 0;
          color: #171717;
          font-size: 25px;
          font-weight: 850;
          letter-spacing: -0.7px;
          overflow-wrap: anywhere;
        }

        .identity-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 7px;
        }

        .role-badge,
        .sport-badge {
          display: inline-flex;
          align-items: center;
          padding: 5px 10px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 750;
        }

        .role-badge {
          border: 1px solid #ffd5c4;
          background: var(--pacee-orange-light);
          color: #b73500;
        }

        .sport-badge {
          border: 1px solid #ededed;
          background: #f8f8f8;
          color: #555;
        }

        .location {
          display: flex;
          align-items: center;
          gap: 5px;
          margin: 7px 0 0;
          color: #707070;
          font-size: 12px;
        }

        .location svg {
          flex: 0 0 auto;
          color: var(--pacee-orange);
        }

        .divider {
          height: 1px;
          margin: 18px 0;
          background: #ededed;
        }

        .details-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 28px;
        }

        .detail-section h3,
        .section-heading h3 {
          margin: 0 0 10px;
          color: #202020;
          font-size: 14px;
          font-weight: 800;
        }

        .bio {
          margin: 0;
          color: #626262;
          font-size: 12px;
          line-height: 1.65;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .muted-text {
          margin: 0;
          color: #888;
          font-size: 12px;
        }

        .sports-list {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .sport-chip {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 11px;
          border: 1px solid #ffe0d2;
          border-radius: 10px;
          background: #fffaf7;
          color: #4b4b4b;
          font-size: 11px;
          font-weight: 750;
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }

        .sport-dot {
          width: 7px;
          height: 7px;
          flex: 0 0 auto;
          border-radius: 50%;
          background: var(--pacee-orange);
        }

        .performance-section {
          margin-top: 21px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 10px;
        }

        .section-heading h3 {
          margin: 0;
        }

        .section-heading > span {
          color: #969696;
          font-size: 10px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 11px;
        }

        .stat-card {
          min-width: 0;
          box-sizing: border-box;
          padding: 13px 15px;
          border: 1px solid #ededed;
          border-radius: 14px;
          background: linear-gradient(145deg, #fff, #fffaf7);
        }

        .stat-top {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .stat-icon {
          display: flex;
          width: 33px;
          height: 33px;
          flex: 0 0 auto;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #fff0e9;
          color: var(--pacee-orange);
        }

        .stat-label {
          color: #6e6e6e;
          font-size: 11px;
          font-weight: 650;
        }

        .stat-card strong {
          display: block;
          margin-top: 8px;
          color: #1a1a1a;
          font-size: 26px;
          font-weight: 850;
          line-height: 1.1;
          letter-spacing: -0.6px;
        }

        .stat-caption {
          display: block;
          margin-top: 5px;
          color: #999;
          font-size: 10px;
        }

        .profile-footer {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          margin-top: 17px;
          padding-top: 13px;
          border-top: 1px solid #ededed;
          color: #818181;
          font-size: 11px;
        }

        .profile-footer strong {
          color: #333;
        }

        .footer-dot {
          width: 7px;
          height: 7px;
          flex: 0 0 auto;
          border-radius: 50%;
          background: var(--pacee-orange);
        }

        .footer-divider {
          color: #c5c5c5;
        }

        .state-card {
          display: flex;
          min-height: 250px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 28px 20px;
          border: 1px solid #eee;
          border-radius: 18px;
          background: #fff;
          text-align: center;
        }

        .state-card h1 {
          margin: 13px 0 7px;
          font-size: 22px;
          font-weight: 800;
        }

        .state-card p {
          max-width: 420px;
          margin: 0;
          color: #777;
          font-size: 13px;
          line-height: 1.6;
        }

        .state-icon {
          display: flex;
          width: 46px;
          height: 46px;
          align-items: center;
          justify-content: center;
          border-radius: 14px;
          background: #fff0e9;
          color: var(--pacee-orange-dark);
          font-size: 21px;
          font-weight: 800;
        }

        .primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-top: 18px;
          padding: 11px 17px;
          border: 0;
          border-radius: 10px;
          background: var(--pacee-orange);
          color: #fff;
          font-size: 12px;
          font-weight: 750;
          text-decoration: none;
          cursor: pointer;
        }

        .primary-button:hover {
          background: var(--pacee-orange-dark);
        }

        .loader {
          width: 30px;
          height: 30px;
          border: 3px solid #ffe0d2;
          border-top-color: var(--pacee-orange);
          border-radius: 50%;
          animation: spin 750ms linear infinite;
        }

        .state-card .loader + p {
          margin-top: 13px;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (min-width: 1000px) and (min-height: 750px) {
          .profile-page {
            padding-top: 12px;
            padding-bottom: 18px;
          }

          .back-link {
            margin-bottom: 10px;
          }

          .profile-cover {
            min-height: 125px;
          }

          .profile-content {
            padding-top: 15px;
            padding-bottom: 13px;
          }

          .avatar {
            width: 78px;
            height: 78px;
            border-radius: 19px;
          }

          .divider {
            margin: 14px 0;
          }

          .performance-section {
            margin-top: 16px;
          }

          .profile-footer {
            margin-top: 13px;
            padding-top: 10px;
          }
        }

        @media (max-width: 600px) {
          .profile-page {
            min-height: 100vh;
            padding: 16px 12px 25px;
          }

          .back-link {
            margin-bottom: 13px;
          }

          .profile-card {
            border-radius: 16px;
          }

          .profile-cover {
            min-height: 115px;
            padding: 20px;
          }

          .profile-content {
            padding: 16px;
          }

          .identity-row {
            align-items: center;
            gap: 13px;
          }

          .avatar {
            width: 70px;
            height: 70px;
            border-radius: 17px;
            font-size: 22px;
          }

          .identity-details h2 {
            font-size: 21px;
          }

          .details-grid {
            grid-template-columns: 1fr;
            gap: 17px;
          }

          .stats-grid {
            gap: 8px;
          }

          .stat-card {
            padding: 11px 9px;
          }

          .stat-top {
            align-items: flex-start;
            flex-direction: column;
            gap: 6px;
          }

          .stat-label {
            font-size: 10px;
          }

          .stat-card strong {
            font-size: 23px;
          }

          .stat-caption {
            font-size: 9px;
          }
        }

        @media (max-width: 360px) {
          .stats-grid {
            grid-template-columns: 1fr;
          }

          .stat-top {
            align-items: center;
            flex-direction: row;
          }

          .stat-card {
            padding: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .loader {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
