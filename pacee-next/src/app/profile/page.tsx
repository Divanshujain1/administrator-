"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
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
  eventTypeLabel,
  formatEventDate,
  formatEventTime,
  formatStatus,
  partitionMyEvents,
} from "@/lib/events";
import {
  fetchConnections,
  fetchMyAvailability,
  fetchMyBookings,
  fetchMyEvents,
  fetchMyGroups,
  fetchMyMatchesPreview,
  fetchMyPlayingAreas,
  fetchMyProfilePhotos,
  fetchMyProfileStats,
  fetchMySportSkills,
  profileDisplayName,
  type AvailabilityWindow,
  type Booking,
  type Connection,
  type Profile,
  type Group,
  type MatchPreview,
  type MyEvent,
  type PlayingArea,
  type ProfilePhoto,
  type ProfileStats,
  type SportSkill,
} from "@/lib/profile";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PREF_KEY = "pacee-notification-prefs";

type Prefs = { matches: boolean; messages: boolean; bookings: boolean };
const defaultPrefs: Prefs = { matches: true, messages: true, bookings: true };

function loadPrefs(): Prefs {
  if (typeof window === "undefined") return defaultPrefs;
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    return raw ? { ...defaultPrefs, ...JSON.parse(raw) } : defaultPrefs;
  } catch {
    return defaultPrefs;
  }
}

type Companion = {
  stats: ProfileStats | null;
  statsError: string;
  upcoming: MatchPreview[];
  recent: MatchPreview[];
  matchesError: string;
  registeredEvents: MyEvent[];
  hostedEvents: MyEvent[];
  eventsError: string;
  connections: Connection[];
  connectionsError: string;
  bookings: Booking[];
  bookingsError: string;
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
  registeredEvents: [],
  hostedEvents: [],
  eventsError: "",
  connections: [],
  connectionsError: "",
  bookings: [],
  bookingsError: "",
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

function EventRow({ event, hosted = false }: { event: MyEvent; hosted?: boolean }) {
  return (
    <Link
      className="match-line"
      href={`/events/${encodeURIComponent(event.id)}`}
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div>
        <strong>{event.title}</strong>
        <span>
          {[
            eventTypeLabel(event.type),
            formatEventDate(event.date),
            formatEventTime(event.startTime),
            `${event.venue}, ${event.city}`,
            hosted ? "You’re hosting" : event.myRole ? `You’re a ${event.myRole}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <span className="status-pill">{formatStatus(event.status)}</span>
    </Link>
  );
}

function EventBlocks({
  events,
  hosted = false,
  emptyCopy,
}: {
  events: MyEvent[];
  hosted?: boolean;
  emptyCopy: ReactNode;
}) {
  if (!events.length) return <p className="profile-empty">{emptyCopy}</p>;
  const { upcoming, past } = partitionMyEvents(events);
  return (
    <>
      <h3 style={{ marginTop: 0, fontSize: 15 }}>Upcoming</h3>
      {upcoming.length ? (
        <div className="match-list">
          {upcoming.map((event) => (
            <EventRow key={event.id} event={event} hosted={hosted} />
          ))}
        </div>
      ) : (
        <p className="notice">No upcoming {hosted ? "hosted events" : "registrations"}.</p>
      )}
      <h3 style={{ marginTop: 22, fontSize: 15 }}>Past / closed</h3>
      {past.length ? (
        <div className="match-list">
          {past.map((event) => (
            <EventRow key={event.id} event={event} hosted={hosted} />
          ))}
        </div>
      ) : (
        <p className="notice">No past {hosted ? "hosted events" : "events"} yet.</p>
      )}
    </>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { ready, user, token, profile, profileError, refreshProfile } = useAuth();
  const [companion, setCompanion] = useState<Companion>(emptyCompanion);
  const [companionReady, setCompanionReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [photoOverride, setPhotoOverride] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);

  useEffect(() => {
    setPrefs(loadPrefs());
  }, []);

  function togglePref(key: keyof Prefs) {
    setPrefs((current) => {
      const next = { ...current, [key]: !current[key] };
      window.localStorage.setItem(PREF_KEY, JSON.stringify(next));
      return next;
    });
  }

  async function onChanged() {
    await refreshProfile();
    setRevision((value) => value + 1);
  }

  useEffect(() => {
    if (!editing) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setEditing(false);
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [editing]);

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace("/signin");
      return;
    }

    let cancelled = false;
    setCompanionReady(false);

    void (async () => {
      const [stats, matches, photos, areas, windows, skills, groups, events, people, bookings] =
        await Promise.all([
          loadOne(() => fetchMyProfileStats(token)),
          loadOne(() => fetchMyMatchesPreview(token)),
          loadOne(() => fetchMyProfilePhotos(token)),
          loadOne(() => fetchMyPlayingAreas(token)),
          loadOne(() => fetchMyAvailability(token)),
          loadOne(() => fetchMySportSkills(token)),
          loadOne(() => fetchMyGroups(token)),
          loadOne(() => fetchMyEvents(token)),
          loadOne(() => fetchConnections(token)),
          loadOne(() => fetchMyBookings(token)),
        ]);

      if (cancelled) return;

      setCompanion({
        stats: stats.value,
        statsError: stats.error,
        upcoming: matches.value?.upcoming ?? [],
        recent: matches.value?.recent ?? [],
        matchesError: matches.error,
        registeredEvents: events.value?.events ?? [],
        hostedEvents: events.value?.hostedEvents ?? [],
        eventsError: events.error,
        connections: people.value?.connections ?? [],
        connectionsError: people.error,
        bookings: bookings.value?.bookings ?? [],
        bookingsError: bookings.error,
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
  const photo = photoOverride !== null ? photoOverride : profile?.profilePhotoUrl || profile?.photoURL || "";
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
                  <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>
                    Edit profile
                  </button>
                  <Link className="btn btn-white" href="/discover">
                    Find people →
                  </Link>
                </div>
              </div>
            </section>

            {editing && profile
              ? createPortal(
                  <div className="gallery-modal" onClick={() => setEditing(false)}>
                    <div
                      className="gallery-modal-card editor"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Edit profile"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="gallery-modal-head">
                        <h3>Edit profile</h3>
                        <button type="button" className="gallery-x" aria-label="Close" onClick={() => setEditing(false)}>
                          <svg viewBox="0 0 12 12" aria-hidden="true">
                            <path d="M2 2l8 8M10 2L2 10" />
                          </svg>
                        </button>
                      </div>
                      <PhotoEditor
                        token={token}
                        photoUrl={photo}
                        onChanged={onChanged}
                        onPhotoChange={setPhotoOverride}
                      />
                      <IdentityEditor token={token} profile={profile} onChanged={onChanged} />
                    </div>
                  </div>,
                  document.body,
                )
              : null}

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
              <GroupsEditor token={token} groups={companion.groups} sports={profile?.sports ?? []} onChanged={onChanged} />
            </section>

            <section className="product-card">
              <h2>My gallery</h2>
              {companion.photosError ? <p className="small">{companion.photosError}</p> : null}
              {companionReady && companion.photos.length === 0 && !companion.photosError ? (
                <p className="profile-empty">No photos yet.</p>
              ) : null}
              <GalleryEditor token={token} photos={companion.photos} onChanged={onChanged} />
            </section>

            <section className="product-card" id="events">
              <h2>My registrations</h2>
              {companion.eventsError ? <p className="small">{companion.eventsError}</p> : null}
              {companionReady && !companion.eventsError ? (
                <EventBlocks
                  events={companion.registeredEvents}
                  emptyCopy={
                    <>
                      You haven&apos;t registered for any events yet.{" "}
                      <Link href="/events">Browse events →</Link>
                    </>
                  }
                />
              ) : null}
            </section>

            <section className="product-card" id="hosted-events">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  marginBottom: 8,
                }}
              >
                <h2 style={{ margin: 0 }}>My events</h2>
                <Link className="btn btn-ghost" href="/events/new">
                  Host an event
                </Link>
              </div>
              {companion.eventsError ? <p className="small">{companion.eventsError}</p> : null}
              {companionReady && !companion.eventsError ? (
                <EventBlocks
                  events={companion.hostedEvents}
                  hosted
                  emptyCopy={
                    <>
                      You haven&apos;t hosted any events yet.{" "}
                      <Link href="/events/new">Create one →</Link>
                    </>
                  }
                />
              ) : null}
            </section>

            <section className="product-card" id="connections">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  marginBottom: 8,
                }}
              >
                <h2 style={{ margin: 0 }}>Connections</h2>
                <Link className="small" href="/discover">
                  Discover →
                </Link>
              </div>
              {companion.connectionsError ? (
                <p className="small">{companion.connectionsError}</p>
              ) : null}
              {companionReady &&
              companion.connections.length === 0 &&
              !companion.connectionsError ? (
                <p className="profile-empty">
                  No connections yet. Send a Play Call from Discover to meet people.
                </p>
              ) : (
                <div className="profile-groups">
                  {companion.connections.map((row) => (
                    <Link
                      className="group-card"
                      key={row.connectionId}
                      href={`/user/${row.partner.id}`}
                      style={{ textDecoration: "none", color: "inherit" }}
                    >
                      <strong>{row.partner.displayName || "Player"}</strong>
                      <span>
                        {[row.partner.city, ...(row.partner.sports || [])]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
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
            <section className="product-card side-card">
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
              </div>
              <ScheduleEditor
                token={token}
                windows={companion.windows}
                areas={companion.areas}
                city={profile?.city ?? ""}
                homeLatitude={profile?.latitude ?? null}
                homeLongitude={profile?.longitude ?? null}
                travelRadiusKm={profile?.travelRadiusKm ?? null}
                onChanged={onChanged}
              />
            </section>

            <section className="product-card" id="bookings">
              <h3>Bookings</h3>
              {companion.bookingsError ? <p className="small">{companion.bookingsError}</p> : null}
              {companionReady && companion.bookings.length === 0 && !companion.bookingsError ? (
                <p className="profile-empty">
                  No bookings yet. <Link href="/venues">Find a venue →</Link>
                </p>
              ) : (
                <div className="match-list">
                  {companion.bookings.map((booking) => (
                    <div className="match-line" key={booking.id}>
                      <div>
                        <strong>{booking.venueName}</strong>
                        <span>
                          {joinMeta([booking.sportName, booking.bookingDate, booking.startTime])}
                        </span>
                      </div>
                      <span className="status-pill">{booking.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="product-card">
              <h3>Notifications</h3>
              <p className="notice">
                These switches stay on this browser. They are not synced to the app.
              </p>
              <div className="account-form">
                {(
                  [
                    ["matches", "Match updates"],
                    ["messages", "Messages"],
                    ["bookings", "Booking updates"],
                  ] as const
                ).map(([key, label]) => (
                  <label className="consent" key={key}>
                    <input
                      type="checkbox"
                      checked={prefs[key]}
                      onChange={() => togglePref(key)}
                    />
                    {label}
                  </label>
                ))}
              </div>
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
