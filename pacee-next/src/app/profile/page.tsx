"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PACEE_EASE, PACEE_SPRING } from "@/components/MotionPrimitives";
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
import { fetchNotificationPreferences, updateNotificationPreferences, type NotificationPreferences } from "@/lib/notificationPreferences";
import { fetchMyBlocks, fetchMyReports, unblockUser, type MyBlock, type MyReport } from "@/lib/people";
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
  cancelMyBooking,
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
type Prefs = NotificationPreferences;
const defaultPrefs: Prefs = { matchUpdates: true, messages: true };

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
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "activity" | "squads" | "settings">("overview");
  const [photoOverride, setPhotoOverride] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsLoadedToken, setPrefsLoadedToken] = useState<string | null>(null);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsError, setPrefsError] = useState("");
  const [prefsRetryTarget, setPrefsRetryTarget] = useState<{ key: keyof Prefs; value: boolean } | null>(null);
  const prefsSaveLock = useRef(false);
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const [bookingActionError, setBookingActionError] = useState("");
  const [bookingActionSuccess, setBookingActionSuccess] = useState("");
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [blockedAccounts, setBlockedAccounts] = useState<MyBlock[]>([]);
  const [safetyReports, setSafetyReports] = useState<MyReport[]>([]);
  const [blocksLoading, setBlocksLoading] = useState(false);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [blocksError, setBlocksError] = useState("");
  const [reportsError, setReportsError] = useState("");
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const prefsPending = prefsLoading || (!!token && prefsLoadedToken !== token);
  const blockListLoading = !companionReady || blocksLoading;
  const reportListLoading = !companionReady || reportsLoading;

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void fetchNotificationPreferences(token)
      .then((preferences) => { if (!cancelled) { setPrefs(preferences); setPrefsLoadedToken(token); setPrefsError(""); } })
      .catch((error: unknown) => { if (!cancelled) setPrefsError(`Could not load notification preferences: ${authMessage(error)}`); })
      .finally(() => { if (!cancelled) setPrefsLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  async function savePreference(key: keyof Prefs, value: boolean) {
    if (!token || prefsSaveLock.current || prefsPending) return;
    prefsSaveLock.current = true;
    setPrefsSaving(true); setPrefsError("");
    try {
      const saved = await updateNotificationPreferences(token, { ...prefs, [key]: value });
      setPrefs(saved);
      setPrefsRetryTarget(null);
    } catch (error) {
      setPrefsRetryTarget({ key, value });
      setPrefsError(`Could not save this preference: ${authMessage(error)}`);
    } finally { prefsSaveLock.current = false; setPrefsSaving(false); }
  }

  async function togglePref(key: keyof Prefs) {
    await savePreference(key, !prefs[key]);
  }

  function retryPreferenceLoad() {
    if (!token || prefsLoading) return;
    setPrefsLoading(true);
    setPrefsError("");
    void fetchNotificationPreferences(token)
      .then((preferences) => { setPrefs(preferences); setPrefsLoadedToken(token); })
      .catch((error: unknown) => setPrefsError(`Could not load notification preferences: ${authMessage(error)}`))
      .finally(() => setPrefsLoading(false));
  }

  async function onChanged() {
    await refreshProfile();
    setRevision((value) => value + 1);
  }

  async function handleCancelBooking(booking: Booking) {
    if (cancellingBookingId) return;

    // Auth tokens may be nullable in the AuthProvider type, so guard here too.
    if (!token) {
      setBookingActionError("Your session has expired. Please sign in again.");
      return;
    }

    setCancellingBookingId(booking.id);
    setBookingActionError("");
    setBookingActionSuccess("");

    try {
      await cancelMyBooking(token, booking.id);
      // Update the profile only after the backend confirms cancellation.
      setCompanion((current) => ({
        ...current,
        bookings: current.bookings.map((item) =>
          item.id === booking.id ? { ...item, status: "cancelled" } : item,
        ),
      }));
      setBookingToCancel(null);
      setBookingActionSuccess(`Booking at ${booking.venueName} was cancelled successfully.`);
    } catch (err) {
      setBookingActionError(authMessage(err));
    } finally {
      setCancellingBookingId(null);
    }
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

void (async () => {
  await Promise.resolve();

  if (cancelled) return;

  setCompanionReady(false);

  const [stats, matches, photos, areas, windows, skills, groups, events, people, bookings, blocks, reports] =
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
          loadOne(() => fetchMyBlocks(token)),
          loadOne(() => fetchMyReports(token)),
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
      setBlockedAccounts(blocks.value?.blocks ?? []);
      setSafetyReports(reports.value?.reports ?? []);
      setBlocksError(blocks.error);
      setReportsError(reports.error);
      setBlocksLoading(false);
      setReportsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, user, token, router, revision]);

  async function handleUnblock(block: MyBlock) {
    if (!token || unblockingId) return;
    setUnblockingId(block.userId);
    setBlocksError("");
    try {
      await unblockUser(token, block.userId);
      setBlockedAccounts((current) => current.filter((item) => item.userId !== block.userId));
    } catch (err) {
      setBlocksError(authMessage(err));
    } finally {
      setUnblockingId(null);
    }
  }

  async function retryBlockedAccounts() {
    if (!token || blocksLoading) return;
    setBlocksLoading(true);
    setBlocksError("");
    try {
      const result = await fetchMyBlocks(token);
      setBlockedAccounts(result.blocks);
    } catch (err) {
      setBlocksError(authMessage(err));
    } finally {
      setBlocksLoading(false);
    }
  }

  async function retryReportedAccounts() {
    if (!token || reportsLoading) return;
    setReportsLoading(true);
    setReportsError("");
    try {
      const result = await fetchMyReports(token);
      setSafetyReports(result.reports);
    } catch (err) {
      setReportsError(authMessage(err));
    } finally {
      setReportsLoading(false);
    }
  }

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
  const initials = (name || "P")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const meta = profile ? joinMeta([profile.gender, profile.age, profile.city]) : "";
  const photo = photoOverride !== null ? photoOverride : profile?.profilePhotoUrl || profile?.photoURL || "";
  const stats = companion.stats;
  const completion = profileCompletion(profile);
  const showAchievements = Boolean(stats && (stats.mvpCount > 0 || stats.competitiveRatings.length > 0));
  const tabs = [
    { id: "overview" as const, label: "Overview" },
    { id: "activity" as const, label: "Matches & Bookings" },
    { id: "squads" as const, label: "Squads & Photos" },
    { id: "settings" as const, label: "Safety & Settings" },
  ];

  return (
    <div className="product-page">
      <main className="product-hero">
        <div className="container profile-shell">
          <motion.section
            className="profile-cover"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: PACEE_EASE }}
          >
            <div className="eyebrow" style={{ color: "#fff" }}>
              Player profile
            </div>
            <div className="profile-identity">
              <div className="profile-id-left">
                <div className="profile-avatar-wrap">
                  <button
                    type="button"
                    className="profile-avatar-lg"
                    aria-label={photo ? "View profile photo" : "Add profile photo"}
                    onClick={() => {
                      if (photo) setPhotoViewerOpen(true);
                      else setEditing(true);
                    }}
                  >
                    {photo ? (
                      <img src={photo} alt={name || "Profile photo"} />
                    ) : (
                      <span className="profile-avatar-initials" aria-hidden="true">
                        {initials}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="profile-avatar-cam"
                    aria-label="Change profile photo"
                    title="Change profile photo"
                    onClick={() => setEditing(true)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1.4-2h5.2L16 6h1.5A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z" />
                      <circle cx="12" cy="13" r="3.2" />
                    </svg>
                  </button>
                </div>
                <div className="profile-id-copy">
                  <h1 id="profileName">{name}</h1>
                  {meta ? <span>{meta}</span> : null}
                  {hasText(profile?.bio) ? <p className="profile-bio">{profile?.bio}</p> : null}
                  {Array.isArray(profile?.sports) && profile.sports.length > 0 ? (
                    <div className="profile-hero-sports" aria-label="Sports played">
                      {profile.sports.slice(0, 5).map((sport) => (
                        <span className="profile-hero-sport-chip" key={sport}>
                          {sport}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {profile && completion.percent < 100 ? (
                    <div className="profile-complete">
                      <div className="profile-complete-top">
                        <div className="profile-complete-pct">
                          <b>{completion.percent}% complete</b>
                        </div>
                        <button
                          type="button"
                          className="profile-complete-btn"
                          onClick={() => setEditing(true)}
                        >
                          Complete now
                        </button>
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
                <motion.button
                  type="button"
                  className="btn btn-primary"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setEditing(true)}
                >
                  Edit profile
                </motion.button>
                <Link className="btn btn-white" href="/discover">
                  Discover players →
                </Link>
                {profile?.id ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ color: "#fff", borderColor: "rgba(255,255,255,.28)", background: "rgba(255,255,255,.08)" }}
                    onClick={() => {
                      const url = `${window.location.origin}/user/${encodeURIComponent(profile.id)}`;
                      void navigator.clipboard?.writeText(url).then(() => {
                        setLinkCopied(true);
                        window.setTimeout(() => setLinkCopied(false), 2000);
                      });
                    }}
                  >
                    {linkCopied ? "Link copied" : "Share profile"}
                  </button>
                ) : null}
              </div>
            </div>
          </motion.section>

          <nav className="profile-tabs" aria-label="Profile sections" role="tablist">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`profile-tab${active ? " is-active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {active ? (
                    <motion.span
                      layoutId="profile-tab-pill"
                      className="profile-tab-pill"
                      transition={PACEE_SPRING}
                    />
                  ) : null}
                  <span className="profile-tab-label">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {typeof document !== "undefined"
            ? createPortal(
                <AnimatePresence>
                  {photoViewerOpen && photo ? (
                    <motion.div
                      className="wa-photo-modal"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      onClick={() => setPhotoViewerOpen(false)}
                    >
                      <motion.div
                        className="wa-photo-card"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Profile photo"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={PACEE_SPRING}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="wa-photo-frame">
                          <img src={photo} alt={name || "Profile photo"} />
                        </div>
                        <div className="wa-photo-actions">
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                              setPhotoViewerOpen(false);
                              setEditing(true);
                            }}
                          >
                            Change photo
                          </button>
                          <button
                            type="button"
                            className="btn btn-white"
                            onClick={() => setPhotoViewerOpen(false)}
                          >
                            Close
                          </button>
                        </div>
                      </motion.div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>,
                document.body,
              )
            : null}

          {typeof document !== "undefined"
            ? createPortal(
                <AnimatePresence>
                  {editing && profile ? (
                    <motion.div
                      className="gallery-modal"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      onClick={() => setEditing(false)}
                    >
                      <motion.div
                        className="gallery-modal-card editor"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit profile"
                        initial={{ opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={PACEE_SPRING}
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
                      </motion.div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>,
                document.body,
              )
            : null}

          {activeTab === "overview" ? (
            <motion.div
              key="tab-overview"
              className="profile-tab-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: PACEE_EASE }}
            >
              <section className="product-card overview-card profile-tab-full">
                <div className="eyebrow">At a glance</div>
                {companion.statsError ? <p className="small">{companion.statsError}</p> : null}
                {stats ? (
                  <div className="profile-kpis" style={{ marginTop: 16 }}>
                    <motion.div className="profile-kpi" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                      <b className="score-mono">{stats.reliabilityScore}</b>
                      <span>Reliable</span>
                    </motion.div>
                    <motion.div className="profile-kpi" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                      <b className="score-mono">{stats.matchesPlayed}</b>
                      <span>Matches played</span>
                    </motion.div>
                    <motion.div className="profile-kpi" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                      <b className="score-mono">{stats.groupsCount}</b>
                      <span>Squads</span>
                    </motion.div>
                    <motion.div className="profile-kpi" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                      <b className="score-mono">{companion.connections.length}</b>
                      <span>Connections</span>
                    </motion.div>
                  </div>
                ) : null}
              </section>

              <section className="product-card" id="sports">
                <h2>Sports &amp; skill levels</h2>
                {companion.skillsError ? <p className="small">{companion.skillsError}</p> : null}
                {companionReady && (profile?.sports ?? []).length === 0 && !companion.skillsError ? (
                  <p className="profile-empty">Pick the sports you play and set your skill level.</p>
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

              <section className="product-card side-card">
                <h2>Playing schedule &amp; areas</h2>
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
                      <div className="icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 7v5l3 2" />
                        </svg>
                      </div>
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

              {showAchievements && stats ? (
                <section className="product-card profile-tab-full">
                  <h2>Achievements</h2>
                  <div className="profile-groups">
                    {stats.mvpCount > 0 ? (
                      <div className="group-card">
                        <strong className="score-mono">{stats.mvpCount}</strong>
                        <span>Player of the Match awards</span>
                      </div>
                    ) : null}
                    {stats.competitiveRatings.map((row) => (
                      <div className="group-card" key={`${row.sport}-${row.format}`}>
                        <strong className="score-mono">
                          {row.sport} {row.rating}
                        </strong>
                        <span>{row.format}</span>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </motion.div>
          ) : null}

          {activeTab === "activity" ? (
            <motion.div
              key="tab-activity"
              className="profile-tab-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: PACEE_EASE }}
            >
              <section className="product-card profile-tab-full" id="bookings" style={{ overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 5 }}>Your game plan</div>
                    <h2 style={{ margin: 0 }}>My bookings</h2>
                    <p className="small" style={{ margin: "6px 0 0" }}>All your venue sessions in one place.</p>
                  </div>
                  <Link href="/venues" className="btn btn-primary" style={{ textDecoration: "none" }}>Book a venue</Link>
                </div>

                {companion.bookingsError ? <p className="small" role="alert">{companion.bookingsError}</p> : null}
                {bookingActionError ? (
                  <div role="alert" style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "12px 14px", borderRadius: 12, background: "#fff1f0", color: "#a52822", marginBottom: 14, fontSize: 13 }}>
                    <span aria-hidden="true">!</span><span>{bookingActionError}</span>
                  </div>
                ) : null}
                {bookingActionSuccess ? (
                  <div role="status" style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "12px 14px", borderRadius: 12, background: "#ecfdf3", color: "#17663a", marginBottom: 14, fontSize: 13 }}>
                    <span aria-hidden="true">Done:</span><span>{bookingActionSuccess}</span>
                    <button type="button" onClick={() => setBookingActionSuccess("")} aria-label="Dismiss success message" style={{ marginLeft: "auto", border: 0, background: "transparent", color: "inherit", cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
                  </div>
                ) : null}

                {companionReady && companion.bookings.length === 0 && !companion.bookingsError ? (
                  <div style={{ textAlign: "center", padding: "32px 18px", border: "1px dashed var(--line)", borderRadius: 16, background: "#faf9f6" }}>
                    <strong style={{ display: "block", marginBottom: 6 }}>No bookings yet</strong>
                    <p className="small" style={{ margin: "0 0 14px" }}>Your next game starts with the right venue.</p>
                    <Link href="/venues" className="btn btn-primary" style={{ textDecoration: "none" }}>Explore venues →</Link>
                  </div>
                ) : (
                  <div
                    aria-label="Your bookings list"
                    style={{
                      display: "grid",
                      gap: 12,
                      maxHeight: "960px",
                      overflowY: companion.bookings.length > 7 ? "auto" : "visible",
                      paddingRight: companion.bookings.length > 7 ? 6 : 0,
                      overscrollBehavior: "contain",
                      scrollbarGutter: "stable",
                    }}
                  >
                    {companion.bookings.map((booking) => {
                      const normalizedStatus = booking.status.trim().toLowerCase();
                      const isCancelled = normalizedStatus === "cancelled";
                      const statusLabel = normalizedStatus === "confirmed" ? "Confirmed" : isCancelled ? "Cancelled" : formatStatus(booking.status);
                      const statusColor = isCancelled
                        ? { background: "#f1f3f5", color: "#667085", border: "#e2e6ea" }
                        : normalizedStatus === "confirmed"
                          ? { background: "#eaf8ef", color: "#187443", border: "#c8ebd4" }
                          : { background: "#eef4ff", color: "#2459a9", border: "#d8e5ff" };
                      const dateText = (() => {
                        const rawDate = String(booking.bookingDate || "");
                        const dateOnly = rawDate.split("T")[0];
                        const parsed = new Date(`${dateOnly}T12:00:00`);
                        return dateOnly && !Number.isNaN(parsed.getTime())
                          ? parsed.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
                          : rawDate;
                      })();

                      return (
                        <article
                          key={booking.id}
                          style={{
                            display: "grid",
                            gap: 10,
                            padding: 16,
                            border: "1px solid var(--line)",
                            borderRadius: 16,
                            background: isCancelled ? "#faf9f6" : "#fff",
                            opacity: isCancelled ? 0.82 : 1,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minWidth: 0, flexWrap: "wrap" }}>
                            <h3 style={{ margin: 0, minWidth: 0, flex: "1 1 180px", fontSize: 16, lineHeight: 1.35, overflowWrap: "anywhere" }}>
                              {booking.venueName}
                            </h3>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", marginLeft: "auto" }}>
                              <span style={{ display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", border: `1px solid ${statusColor.border}`, borderRadius: 999, padding: "7px 11px", background: statusColor.background, color: statusColor.color, fontSize: 12, fontWeight: 700 }}>
                                {statusLabel}
                              </span>
                              {!isCancelled ? (
                                <button
                                  type="button"
                                  disabled={Boolean(cancellingBookingId)}
                                  onClick={() => { setBookingActionError(""); setBookingActionSuccess(""); setBookingToCancel(booking); }}
                                  aria-label={`Cancel booking at ${booking.venueName}`}
                                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", border: "1px solid #f2c7c4", borderRadius: 10, background: "#fff", color: "#b42318", padding: "8px 11px", fontSize: 12, fontWeight: 700, cursor: cancellingBookingId ? "not-allowed" : "pointer", opacity: cancellingBookingId ? 0.6 : 1 }}
                                >
                                  Cancel booking
                                </button>
                              ) : null}
                            </div>
                          </div>
                          <p style={{ margin: 0, color: "var(--muted)", fontSize: 13 }}>{booking.sportName}</p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", color: "var(--muted)", fontSize: 13 }}>
                            <span>{dateText}</span>
                            <span className="score-mono">{formatEventTime(booking.startTime) || booking.startTime}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="product-card">
                <h2>Upcoming matches</h2>
                {companion.matchesError ? <p className="small">{companion.matchesError}</p> : null}
                {companionReady && companion.upcoming.length === 0 && !companion.matchesError ? (
                  <p className="profile-empty">No upcoming matches yet.</p>
                ) : (
                  <MatchRows matches={companion.upcoming} />
                )}
              </section>

              <section className="product-card">
                <h2>Recent matches</h2>
                {companion.matchesError ? <p className="small">{companion.matchesError}</p> : null}
                {companionReady && companion.recent.length === 0 && !companion.matchesError ? (
                  <p className="profile-empty">No recent matches yet.</p>
                ) : (
                  <MatchRows matches={companion.recent} />
                )}
              </section>

              <section className="product-card" id="events">
                <h2>Upcoming events</h2>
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
                  <h2 style={{ margin: 0 }}>Events I host</h2>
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
            </motion.div>
          ) : null}

          {activeTab === "squads" ? (
            <motion.div
              key="tab-squads"
              className="profile-tab-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: PACEE_EASE }}
            >
              <section className="product-card">
                <h2>My squads</h2>
                {companion.groupsError ? <p className="small">{companion.groupsError}</p> : null}
                <GroupsEditor token={token} groups={companion.groups} sports={profile?.sports ?? []} onChanged={onChanged} />
              </section>

              <section className="product-card">
                <h2>Action &amp; game photos</h2>
                {companion.photosError ? <p className="small">{companion.photosError}</p> : null}
                {companionReady && companion.photos.length === 0 && !companion.photosError ? (
                  <p className="profile-empty">No photos yet — add a few snapshots from your games.</p>
                ) : null}
                <GalleryEditor token={token} photos={companion.photos} onChanged={onChanged} />
              </section>

              <section className="product-card profile-tab-full" id="connections">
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
                  <h2 style={{ margin: 0 }}>My connections</h2>
                  <Link className="small" href="/discover">
                    Discover players →
                  </Link>
                </div>
                {companion.connectionsError ? (
                  <p className="small">{companion.connectionsError}</p>
                ) : null}
                {companionReady &&
                companion.connections.length === 0 &&
                !companion.connectionsError ? (
                  <p className="profile-empty">
                    No connections yet. Send a Play Call or connect on Discover to meet players.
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
            </motion.div>
          ) : null}

          {activeTab === "settings" ? (
            <motion.div
              key="tab-settings"
              className="profile-tab-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: PACEE_EASE }}
            >
              <section className="product-card">
                <h2>Notifications</h2>
                <p className="notice">Manage which updates are delivered to your account on all your devices.</p>
                {prefsError && <p className="notice" role="alert">{prefsError}</p>}
                {prefsPending && !prefsError && <p role="status">Loading preferences…</p>}
                {prefsSaving && <p role="status">Saving preference…</p>}
                {prefsError && prefsPending && <button type="button" className="btn btn-ghost" disabled={prefsLoading} onClick={retryPreferenceLoad}>Retry loading preferences</button>}
                {prefsRetryTarget && !prefsPending && <button type="button" className="btn btn-ghost" disabled={prefsSaving} onClick={() => void savePreference(prefsRetryTarget.key, prefsRetryTarget.value)}>Retry saving {prefsRetryTarget.key === "matchUpdates" ? "Match updates" : "Messages"}</button>}
                {!prefsPending && prefsLoadedToken === token && <div className="account-form notification-preferences">
                  <label className="notification-preference" htmlFor="pref-match-updates">
                    <span className="notification-preference-copy"><strong>Match updates</strong><small>Receive notifications about match invitations, updates, cancellations and reminders.</small></span>
                    <input id="pref-match-updates" type="checkbox" role="switch" aria-label="Match updates" checked={prefs.matchUpdates} disabled={prefsSaving} onChange={() => void togglePref("matchUpdates")} />
                  </label>
                  <label className="notification-preference" htmlFor="pref-messages">
                    <span className="notification-preference-copy"><strong>Messages</strong><small>Receive notifications when someone sends you a message.</small></span>
                    <input id="pref-messages" type="checkbox" role="switch" aria-label="Messages" checked={prefs.messages} disabled={prefsSaving} onChange={() => void togglePref("messages")} />
                  </label>
                </div>}
              </section>

              <section className="product-card">
                <h2>Account &amp; security</h2>
                <AccountSecurity token={token} user={user} />
              </section>

              <section className="product-card" id="account-safety">
                <h2>Blocked players</h2>
                {blockListLoading ? <p className="small" role="status">Loading blocked players…</p> : null}
                {blocksError ? <div className="safety-list-error" role="alert"><p>{blocksError}</p><button type="button" className="text-btn" disabled={blocksLoading} onClick={() => void retryBlockedAccounts()}>Try again</button></div> : null}
                {!blockListLoading && !blocksError && companionReady && blockedAccounts.length === 0 ? (
                  <p className="profile-empty">You haven&apos;t blocked anyone.</p>
                ) : (
                  !blockListLoading && !blocksError && <div className="safety-account-list">
                    {blockedAccounts.map((item) => (
                      <div className="safety-account-row" key={item.userId}>
                        <Link className="safety-account-profile" href={`/user/${encodeURIComponent(item.userId)}`}>
                          {item.photoUrl ? <img className="safety-account-avatar" src={item.photoUrl} alt="" /> : <span className="safety-account-avatar safety-account-avatar-fallback" aria-hidden="true">{item.displayName.trim().charAt(0).toUpperCase() || "P"}</span>}
                          <span className="safety-account-name">{item.displayName || "PACEE member"}<small>Blocked {new Date(item.blockedAt).toLocaleDateString()}</small></span>
                        </Link>
                        <button type="button" className="btn btn-white" disabled={!!unblockingId} onClick={() => void handleUnblock(item)}>
                          {unblockingId === item.userId ? "Unblocking…" : "Unblock"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="product-card" id="my-reports">
                <h2>Submitted reports</h2>
                <p className="small">Only you can see this list.</p>
                {reportListLoading ? <p className="small" role="status">Loading submitted reports…</p> : null}
                {reportsError ? <div className="safety-list-error" role="alert"><p>{reportsError}</p><button type="button" className="text-btn" disabled={reportsLoading} onClick={() => void retryReportedAccounts()}>Try again</button></div> : null}
                {!reportListLoading && !reportsError && companionReady && safetyReports.length === 0 ? (
                  <p className="profile-empty">You haven&apos;t reported anyone.</p>
                ) : (
                  !reportListLoading && !reportsError && <div className="safety-account-list">
                    {safetyReports.map((item) => (
                      <div className="safety-account-row safety-report-row" key={item.id}>
                        <Link className="safety-account-profile" href={`/user/${encodeURIComponent(item.reportedUserId)}`}>
                          {item.reportedPhotoUrl ? <img className="safety-account-avatar" src={item.reportedPhotoUrl} alt="" /> : <span className="safety-account-avatar safety-account-avatar-fallback" aria-hidden="true">{item.reportedDisplayName.trim().charAt(0).toUpperCase() || "P"}</span>}
                          <span className="safety-account-name">{item.reportedDisplayName || "PACEE member"}<small>Reported {new Date(item.createdAt).toLocaleDateString()}</small></span>
                        </Link>
                        <span className="safety-report-meta"><span className="status-pill">{item.status === "resolved" ? "Resolved" : "Submitted"}</span>
                        <small>Report submitted</small></span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </motion.div>
          ) : null}

          {!companionReady ? (
            <p className="small">Loading…</p>
          ) : null}
        </div>
      </main>

      {bookingToCancel && typeof document !== "undefined"
        ? createPortal(
            <div
              onClick={() => { if (!cancellingBookingId) setBookingToCancel(null); }}
              style={{ position: "fixed", inset: 0, zIndex: 1200, display: "grid", placeItems: "center", padding: 18, background: "rgba(15, 23, 42, .58)", backdropFilter: "blur(5px)" }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="cancel-booking-title"
                onClick={(event) => event.stopPropagation()}
                style={{ width: "min(100%, 440px)", borderRadius: 22, padding: 24, background: "var(--surface, #fff)", color: "var(--foreground, #182230)", boxShadow: "0 24px 80px rgba(0,0,0,.24)" }}
              >
                <div style={{ width: 52, height: 52, display: "grid", placeItems: "center", marginBottom: 16, borderRadius: 16, background: "#fff0ef", color: "#b42318", fontSize: 25 }} aria-hidden="true">!</div>
                <h2 id="cancel-booking-title" style={{ margin: "0 0 8px", fontSize: 21 }}>Cancel this booking?</h2>
                <p style={{ margin: "0 0 18px", color: "var(--muted, #687385)", fontSize: 14, lineHeight: 1.6 }}>You’re about to cancel your session at <strong style={{ color: "var(--foreground, #182230)" }}>{bookingToCancel.venueName}</strong>. Make sure this is the booking you want to cancel.</p>
                <div style={{ display: "flex", alignItems: "center", gap: 11, padding: 13, marginBottom: 22, borderRadius: 13, background: "var(--surface-muted, #f6f8fb)" }}>
                  <div>
                    <strong style={{ display: "block", fontSize: 13 }}>{bookingToCancel.sportName}</strong>
                    <span style={{ display: "block", marginTop: 3, color: "var(--muted, #687385)", fontSize: 12 }}>{String(bookingToCancel.bookingDate).split("T")[0]} · {formatEventTime(bookingToCancel.startTime) || bookingToCancel.startTime}</span>
                  </div>
                </div>
                {bookingActionError ? <p role="alert" style={{ color: "#b42318", fontSize: 13, margin: "0 0 14px" }}>{bookingActionError}</p> : null}
                <div style={{ display: "flex", flexDirection: "row-reverse", flexWrap: "wrap", gap: 10 }}>
                  <button
                    type="button"
                    disabled={Boolean(cancellingBookingId)}
                    onClick={() => void handleCancelBooking(bookingToCancel)}
                    style={{ flex: "1 1 170px", minHeight: 44, border: 0, borderRadius: 11, background: "#b42318", color: "#fff", padding: "11px 16px", fontSize: 13, fontWeight: 700, cursor: cancellingBookingId ? "wait" : "pointer", opacity: cancellingBookingId ? 0.7 : 1 }}
                  >
                    {cancellingBookingId === bookingToCancel.id ? "Cancelling…" : "Yes, cancel booking"}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(cancellingBookingId)}
                    onClick={() => setBookingToCancel(null)}
                    style={{ flex: "1 1 110px", minHeight: 44, border: "1px solid var(--border, #dce3eb)", borderRadius: 11, background: "transparent", color: "inherit", padding: "11px 16px", fontSize: 13, fontWeight: 700, cursor: cancellingBookingId ? "not-allowed" : "pointer" }}
                  >
                    Keep booking
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
