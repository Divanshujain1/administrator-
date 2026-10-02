"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AccountSecurity,
  GalleryEditor,
  GroupsEditor,
  IdentityEditor,
  PhotoEditor,
  ScheduleEditor,
  SportsEditor,
} from "@/components/account/editors";
import { useAuth } from "@/components/AuthProvider";
import { authMessage } from "@/lib/auth";
import {
  fetchMyAvailability,
  fetchMyGroups,
  fetchMyMatchesPreview,
  fetchMyPlayingAreas,
  fetchMyProfilePhotos,
  fetchMyProfileStats,
  fetchMySportSkills,
  profileDisplayName,
  type AvailabilityWindow,
  type Profile,
  type Group,
  type MatchPreview,
  type PlayingArea,
  type ProfilePhoto,
  type ProfileStats,
  type SportSkill,
} from "@/lib/profile";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Companion = {
  stats: ProfileStats | null;
  statsError: string;
  upcoming: MatchPreview[];
  recent: MatchPreview[];
  matchesError: string;
  photos: ProfilePhoto[];
  photosError: string;
  areas: PlayingArea[];
  areasError: string;
  windows: AvailabilityWindow[];
  windowsError: string;
  skills: SportSkill[];
  skillsError: string;
  groups: Group[];
  groupsError: string;
};

const emptyCompanion: Companion = {
  stats: null,
  statsError: "",
  upcoming: [],
  recent: [],
  matchesError: "",
  photos: [],
  photosError: "",
  areas: [],
  areasError: "",
  windows: [],
  windowsError: "",
  skills: [],
  skillsError: "",
  groups: [],
  groupsError: "",
};

async function loadOne<T>(work: () => Promise<T>): Promise<{ value: T | null; error: string }> {
  try {
    return { value: await work(), error: "" };
  } catch (err) {
    return { value: null, error: authMessage(err) };
  }
}

function joinMeta(values: Array<string | number | null | undefined>) {
  return values.filter((value) => value !== null && value !== undefined && value !== "").join(" · ");
}

function hasText(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0;
}

function profileCompletion(profile: Profile | null) {
  const fields = [
    { label: "photo", complete: hasText(profile?.profilePhotoUrl) },
    {
      label: "name",
      complete: hasText(profile?.firstName) || hasText(profile?.lastName) || hasText(profile?.displayName),
    },
    { label: "age", complete: Number(profile?.age) > 0 },
    { label: "gender", complete: hasText(profile?.gender) },
    { label: "city", complete: hasText(profile?.city) },
    { label: "bio", complete: hasText(profile?.bio) },
    { label: "skill level", complete: hasText(profile?.skillLevel) },
    { label: "sports", complete: Array.isArray(profile?.sports) && profile.sports.length > 0 },
  ];
  const missing = fields.filter((field) => !field.complete).map((field) => field.label);
  const percent = Math.round(((fields.length - missing.length) / fields.length) * 100);
  let hint = "Your profile is complete!";
  if (missing.length === 1) hint = `Add your ${missing[0]} to complete your profile.`;
  else if (missing.length > 1) {
    const list = `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`;
    hint = `Complete your profile by adding your ${list}.`;
  }
  return { percent, hint };
}

function MatchRows({ matches }: { matches: MatchPreview[] }) {
  return (
    <div className="match-list">
      {matches.map((match) => (
        <div className="match-line" key={match.id}>
          <div>
            <strong>{match.title || match.sport}</strong>
            <span>{joinMeta([match.matchDate, match.startTime, match.locationText])}</span>
          </div>
          {match.status ? <span className="status-pill">{match.status}</span> : null}
        </div>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { ready, user, token, profile, profileError, refreshProfile } = useAuth();
  const [companion, setCompanion] = useState<Companion>(emptyCompanion);
  const [companionReady, setCompanionReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [revision, setRevision] = useState(0);

  async function onChanged() {
    await refreshProfile();
    setRevision((value) => value + 1);
  }

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace("/signin");
      return;
    }

    let cancelled = false;
    setCompanionReady(false);

    void (async () => {
      const [stats, matches, photos, areas, windows, skills, groups] = await Promise.all([
        loadOne(() => fetchMyProfileStats(token)),
        loadOne(() => fetchMyMatchesPreview(token)),
        loadOne(() => fetchMyProfilePhotos(token)),
        loadOne(() => fetchMyPlayingAreas(token)),
        loadOne(() => fetchMyAvailability(token)),
        loadOne(() => fetchMySportSkills(token)),
        loadOne(() => fetchMyGroups(token)),
      ]);

      if (cancelled) return;

      setCompanion({
        stats: stats.value,
        statsError: stats.error,
        upcoming: matches.value?.upcoming ?? [],
        recent: matches.value?.recent ?? [],
        matchesError: matches.error,
        photos: photos.value?.photos ?? [],
        photosError: photos.error,
        areas: areas.value?.areas ?? [],
        areasError: areas.error,
        windows: windows.value?.windows ?? [],
        windowsError: windows.error,
        skills: skills.value?.skills ?? [],
        skillsError: skills.error,
        groups: groups.value?.groups ?? [],
        groupsError: groups.error,
      });
      setCompanionReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, user, token, router, revision]);

  if (!ready || !user || !token) {
    return (
      <div className="product-page">
        <main className="product-hero">
          <div className="container">
            <p className="small">Loading…</p>
          </div>
        </main>
      </div>
    );
  }

  const name = profile ? profileDisplayName(profile) : "";
  const meta = profile ? joinMeta([profile.gender, profile.age, profile.city]) : "";
  const photo = profile?.profilePhotoUrl || profile?.photoURL || "";
  const stats = companion.stats;
  const completion = profileCompletion(profile);
  const showAchievements = Boolean(stats && (stats.mvpCount > 0 || stats.competitiveRatings.length > 0));

  return (
    <div className="product-page">
      <main className="product-hero">
        <div className="container product-grid">
          <div className="product-main">
            <section className="profile-cover">
              <div className="eyebrow" style={{ color: "#fff" }}>
                My PACEE identity
              </div>
              <div className="profile-identity">
                <div className="profile-id-left">
                  <div className="profile-avatar-lg">{photo ? <img src={photo} alt="" /> : null}</div>
                  <div className="profile-id-copy">
                    <h1 id="profileName">{name}</h1>
                    {meta ? <span>{meta}</span> : null}
                    {hasText(profile?.bio) ? <p className="profile-bio">{profile?.bio}</p> : null}
                    {profile && completion.percent < 100 ? (
                      <div className="profile-complete">
                        <div>
                          <b>{completion.percent}%</b>
                          <em>complete</em>
                        </div>
                        <div className="profile-complete-track" aria-hidden="true">
                          <span style={{ width: `${completion.percent}%` }} />
                        </div>
                        <small>{completion.hint}</small>
                      </div>
                    ) : null}
                    {profileError ? <span>{profileError}</span> : null}
                  </div>
                </div>
                <div className="profile-hero-actions">
                  <button type="button" className="btn btn-white" onClick={() => setEditing((open) => !open)}>
                    {editing ? "Close editor" : "Edit profile"}
                  </button>
                  <Link className="btn btn-primary" href="/my-activity">
                    My activity →
                  </Link>
                </div>
              </div>
            </section>

            {editing && profile ? (
              <section className="product-card" id="edit-profile">
                <h2>Edit profile</h2>
                <PhotoEditor token={token} onChanged={onChanged} />
                <IdentityEditor token={token} profile={profile} onChanged={onChanged} />
              </section>
            ) : null}

            <section className="product-card overview-card">
              <div className="eyebrow">Quick overview</div>
              {companion.statsError ? <p className="small">{companion.statsError}</p> : null}
              {stats ? (
                <div className="profile-kpis" style={{ marginTop: 18 }}>
                  <div className="profile-kpi">
                    <b>{stats.reliabilityScore}</b>
                    <span>Reliability</span>
                  </div>
                  <div className="profile-kpi">
                    <b>{stats.matchesPlayed}</b>
                    <span>Matches</span>
                  </div>
                  <div className="profile-kpi">
                    <b>{stats.groupsCount}</b>
                    <span>Groups</span>
                  </div>
                </div>
              ) : null}
            </section>

            <section className="product-card" id="sports">
              <h2>My sports</h2>
              {companion.skillsError ? <p className="small">{companion.skillsError}</p> : null}
              {companionReady && (profile?.sports ?? []).length === 0 && !companion.skillsError ? (
                <p className="profile-empty">Pick the sports you play.</p>
              ) : null}
              {profile ? (
                <SportsEditor
                  token={token}
                  sports={profile.sports}
                  skills={companion.skills}
                  onChanged={onChanged}
                />
              ) : null}
            </section>

            <section className="product-card">
              <h2>My groups</h2>
              {companion.groupsError ? <p className="small">{companion.groupsError}</p> : null}
              {companionReady && companion.groups.length === 0 && !companion.groupsError ? (
                <p className="profile-empty">No groups yet.</p>
              ) : null}
              <div className="profile-groups">
                {companion.groups.map((group) => (
                  <div className="group-card" key={group.id}>
                    <strong>{group.name}</strong>
                    <span>{group.memberCount}</span>
                  </div>
                ))}
              </div>
              <GroupsEditor token={token} groups={companion.groups} sports={profile?.sports ?? []} onChanged={onChanged} />
            </section>

            <section className="product-card">
              <h2>My gallery</h2>
              {companion.photosError ? <p className="small">{companion.photosError}</p> : null}
              {companionReady && companion.photos.length === 0 && !companion.photosError ? (
                <p className="profile-empty">No photos yet.</p>
              ) : null}
              <div className="gallery-grid">
                {companion.photos.map((item) => (
                  <div className="gallery-item" key={item.id}>
                    <img src={item.photoUrl} alt="" />
                  </div>
                ))}
              </div>
              <GalleryEditor token={token} photos={companion.photos} onChanged={onChanged} />
            </section>

            <section className="product-card">
              <h2>Upcoming matches</h2>
              {companion.matchesError ? <p className="small">{companion.matchesError}</p> : null}
              {companionReady && companion.upcoming.length === 0 && !companion.matchesError ? (
                <p className="profile-empty">No upcoming matches.</p>
              ) : (
                <MatchRows matches={companion.upcoming} />
              )}
            </section>

            <section className="product-card">
              <h2>Recent matches</h2>
              {companion.matchesError ? <p className="small">{companion.matchesError}</p> : null}
              {companionReady && companion.recent.length === 0 && !companion.matchesError ? (
                <p className="profile-empty">No recent matches.</p>
              ) : (
                <MatchRows matches={companion.recent} />
              )}
            </section>
          </div>

          <aside className="product-side">
            <section className="product-card">
              <h3>Availability & preferred areas</h3>
              <div className="availability-box">
                {companion.windowsError ? <p className="small">{companion.windowsError}</p> : null}
                {companionReady &&
                companion.windows.length === 0 &&
                companion.areas.length === 0 &&
                !companion.windowsError &&
                !companion.areasError ? (
                  <p className="profile-empty">Add when you usually play.</p>
                ) : null}
                {companion.windows.map((window) => (
                  <div className="availability-row" key={window.id}>
                    <div className="icon">◷</div>
                    <div>
                      <b>{WEEKDAYS[window.dayOfWeek] ?? window.dayOfWeek}</b>
                      <small>
                        {window.startTime} – {window.endTime}
                      </small>
                    </div>
                  </div>
                ))}
                {companion.areasError ? <p className="small">{companion.areasError}</p> : null}
                {companion.areas.length || profile?.travelRadiusKm != null ? (
                  <div className="availability-row">
                    <div className="icon">⌖</div>
                    <div>
                      <b>{companion.areas.map((area) => area.name).filter(Boolean).join(" · ")}</b>
                      {profile?.travelRadiusKm != null ? <small>{profile.travelRadiusKm}</small> : null}
                    </div>
                  </div>
                ) : null}
              </div>
              <ScheduleEditor
                token={token}
                windows={companion.windows}
                areas={companion.areas}
                onChanged={onChanged}
              />
            </section>

            <section className="product-card">
              <h3>Account</h3>
              <AccountSecurity token={token} user={user} />
            </section>

            {showAchievements && stats ? (
              <section className="product-card">
                <h3>Achievements</h3>
                <div className="profile-groups">
                  {stats.mvpCount > 0 ? (
                    <div className="group-card">
                      <strong>{stats.mvpCount}</strong>
                      <span>MVP</span>
                    </div>
                  ) : null}
                  {stats.competitiveRatings.map((row) => (
                    <div className="group-card" key={`${row.sport}-${row.format}`}>
                      <strong>
                        {row.sport} {row.rating}
                      </strong>
                      <span>{row.format}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        </div>
        {!companionReady ? (
          <div className="container">
            <p className="small">Loading…</p>
          </div>
        ) : null}
      </main>
    </div>
  );
}
