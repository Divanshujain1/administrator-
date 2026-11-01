"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import PlayCallSheet from "@/components/people/PlayCallSheet";
import SafetySheet from "@/components/people/SafetySheet";
import {
  avatarGradient,
  fetchBlockStatus,
  fetchPublicProfile,
  initialsFromName,
  type PublicProfile,
} from "@/lib/people";

function kpi(value: number | null | undefined, kind: "pct" | "score" | "count") {
  if (value == null || value <= 0) return "–";
  if (kind === "pct") return `${value}%`;
  if (kind === "score") return Number(value).toFixed(1);
  return String(value);
}

export default function PublicUserPage() {
  const params = useParams();
  const router = useRouter();
  const userId = String(params?.id || "");
  const { ready, token, profile: me } = useAuth();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [blockedByMe, setBlockedByMe] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [playOpen, setPlayOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!token) {
      setLoading(false);
      return;
    }
    if (me?.id && me.id === userId) {
      router.replace("/profile");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(false);
    void (async () => {
      try {
        const data = await fetchPublicProfile(token, userId);
        if (!cancelled) setProfile(data);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    void fetchBlockStatus(token, userId)
      .then((status) => {
        if (!cancelled) setBlockedByMe(!!status.blockedByMe);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [ready, token, userId, me?.id, router]);

  if (!ready || loading) {
    return (
      <main className="people-page">
        <div className="people-loading">Loading profile…</div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="people-page">
        <section className="people-hero">
          <div className="container">
            <div className="eyebrow">People on PACEE</div>
            <h1>Player profile</h1>
          </div>
        </section>
        <div className="container">
          <div className="people-gate">
            <h2>Sign in to view players</h2>
            <p>Public profiles are available after you sign in.</p>
            <Link className="btn btn-primary" href="/signin">
              Sign in
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="people-page">
        <section className="people-hero">
          <div className="container">
            <Link href="/discover" className="page-back-link">
              ← Back to Discover
            </Link>
            <h1 style={{ marginTop: 16 }}>Profile unavailable</h1>
            <p className="subhead">We couldn’t load this player’s profile.</p>
          </div>
        </section>
      </main>
    );
  }

  const name = profile.displayName || "Player";

  return (
    <main className="people-page">
      <section className="people-hero">
        <div className="container">
          <Link href="/discover" className="page-back-link">
            ← Back to Discover
          </Link>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="public-profile">
            <article className="public-hero">
              <div className="public-hero-banner" style={{ background: avatarGradient(profile.id) }}>
                {profile.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.photoURL} alt="" />
                ) : (
                  <div className="player-initials">{initialsFromName(name)}</div>
                )}
              </div>
              <div className="public-hero-body">
                <div className="public-hero-top">
                  <div>
                    <h1>
                      {name}
                      {profile.age ? <span className="age">{profile.age}</span> : null}
                    </h1>
                    {profile.city ? <div className="player-card-meta">{profile.city}</div> : null}
                    {profile.verified ? <div className="public-verified">Verified player</div> : null}
                  </div>
                  <button
                    type="button"
                    className={`public-overflow${blockedByMe ? " blocked" : ""}`}
                    aria-label="Safety options"
                    onClick={() => setSafetyOpen(true)}
                  >
                    ···
                  </button>
                </div>

                {profile.sports?.length ? (
                  <div className="player-card-sports" style={{ marginTop: 14 }}>
                    {profile.sports.map((sport) => (
                      <span key={sport} className="player-chip">
                        {sport}
                      </span>
                    ))}
                  </div>
                ) : null}

                {profile.bio ? <p className="player-card-bio" style={{ marginTop: 12 }}>{profile.bio}</p> : null}

                <div className="player-kpis" style={{ marginTop: 16 }}>
                  <div className="player-kpi">
                    <b>{kpi(profile.reliabilityScore, "pct")}</b>
                    <span>Reliable</span>
                  </div>
                  <div className="player-kpi">
                    <b>{kpi(profile.respectScore, "score")}</b>
                    <span>Respect</span>
                  </div>
                  <div className="player-kpi">
                    <b>{kpi(profile.matchesPlayed, "count")}</b>
                    <span>Matches</span>
                  </div>
                </div>

                <div className="player-card-meta" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 14 }}>
                  {profile.joinedAt && (
                    <span>On PACEE since {new Date(profile.joinedAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
                  )}
                  {profile.mutualConnectionsCount != null && (
                    <span>{profile.mutualConnectionsCount} mutual {profile.mutualConnectionsCount === 1 ? "connection" : "connections"}</span>
                  )}
                </div>

                <div className="public-actions">
                  {blockedByMe ? (
                    <button type="button" className="btn btn-ghost" onClick={() => setSafetyOpen(true)}>
                      Unblock
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => setPlayOpen(true)}>
                      Play
                    </button>
                  )}
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <PlayCallSheet
        open={playOpen}
        token={token}
        recipientId={userId}
        recipientName={name}
        mySports={me?.sports || []}
        theirSports={profile.sports || []}
        onClose={() => setPlayOpen(false)}
        onSent={() => showToast("Play Call sent — waiting for them to accept.")}
      />
      <SafetySheet
        open={safetyOpen}
        token={token}
        targetUserId={userId}
        targetName={name}
        blockedByMe={blockedByMe}
        contextType="profile"
        contextId={userId}
        onClose={() => setSafetyOpen(false)}
        onBlockChanged={(blocked) => {
          setBlockedByMe(blocked);
          showToast(blocked ? `Blocked ${name}` : `Unblocked ${name}`);
        }}
        onReported={() => showToast("Report submitted. Thanks for letting us know.")}
      />
      {toast ? <div className="people-toast">{toast}</div> : null}
    </main>
  );
}
