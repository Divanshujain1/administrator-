
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import FilterDropdown from "@/components/FilterDropdown";
import Loader from "@/components/ui/Loader";
import { authMessage } from "@/lib/auth";
import { api } from "@/lib/api";
import { EVENT_TYPE_LABELS, EVENT_TYPES, type EventTypeId } from "@/lib/events";
import { DEFAULT_CITY, fetchVenueCities, readStoredCity } from "@/lib/location";
import { createEvent, fetchSports, type SportOption } from "@/lib/profile";
import { fetchVenues, venueSportLabel, type Venue } from "@/lib/venues";

const VENUE_OTHER = "__other__";

function venueOptionLabel(venue: Venue) {
  const sports = venueSportLabel(venue);
  const slots =
    venue.availableSlots != null && venue.availableSlots >= 0
      ? ` · ${venue.availableSlots} slots`
      : "";
  const place = venue.address?.trim() ? ` — ${venue.address.trim()}` : "";
  return `${venue.name}${place} (${sports}${slots})`;
}

export default function CreateEventClient() {
  const router = useRouter();
  const { ready, user, token } = useAuth();

  const [sports, setSports] = useState<SportOption[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [venuesLoading, setVenuesLoading] = useState(false);
  const [venuesError, setVenuesError] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<EventTypeId>("community-tournament");
  const [canCreatePaceeEvent, setCanCreatePaceeEvent] = useState(false);
  const [sport, setSport] = useState("Football");
  const [city, setCity] = useState(() => readStoredCity() || DEFAULT_CITY);
  const [venueChoice, setVenueChoice] = useState("");
  const [customVenue, setCustomVenue] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("10:00");
  const [capacity, setCapacity] = useState(12);
  const [fee, setFee] = useState(0);
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "company_only">("public");
  const [companyDomain, setCompanyDomain] = useState("");
  const [skillLevel, setSkillLevel] = useState("");
  const [rules, setRules] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const selectedVenue = useMemo(
    () => venues.find((item) => String(item.id) === venueChoice) || null,
    [venues, venueChoice],
  );

  const venueName =
    venueChoice === VENUE_OTHER
      ? customVenue.trim()
      : selectedVenue?.name?.trim() || "";

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace("/signin");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const [sportsData, cityList, permissions] = await Promise.all([
          fetchSports(token),
          fetchVenueCities().catch(() => [] as string[]),
          api<{ canCreatePaceeOrganisedMatch?: boolean }>("/api/v1/events/permissions", { token })
            .catch(() => ({ canCreatePaceeOrganisedMatch: false })),
        ]);
        if (cancelled) return;
        const list = Array.isArray(sportsData.sports) ? sportsData.sports : [];
        setSports(list);
        if (list.length) {
          setSport((current) =>
            list.some((s) => s.name === current) ? current : list[0].name,
          );
        }
        setCities(cityList);
        setCanCreatePaceeEvent(permissions.canCreatePaceeOrganisedMatch === true);
        if (cityList.length) {
          setCity((current) =>
            cityList.some((c) => c.toLowerCase() === current.toLowerCase())
              ? cityList.find((c) => c.toLowerCase() === current.toLowerCase()) || current
              : cityList[0],
          );
        }
      } catch {
        // keep defaults if sports/cities fail
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user, token, router]);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    void (async () => {
      setVenuesLoading(true);
      setVenuesError("");
      try {
        const list = await fetchVenues({
          city: city.trim() || undefined,
          sport: sport.trim() || undefined,
        });
        if (cancelled) return;
        setVenues(list);
        setVenueChoice((current) => {
          if (current === VENUE_OTHER) return current;
          if (current && list.some((item) => String(item.id) === current)) return current;
          return list[0] ? String(list[0].id) : VENUE_OTHER;
        });
      } catch (err) {
        if (cancelled) return;
        setVenues([]);
        setVenueChoice(VENUE_OTHER);
        setVenuesError(err instanceof Error ? err.message : "Failed to load venues.");
      } finally {
        if (!cancelled) setVenuesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user, city, sport]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || submitting) return;
    setSubmitting(true);
    setError("");

    if (!venueName) {
      setError("Select a venue, or enter a custom venue name.");
      setSubmitting(false);
      return;
    }

    try {
      const data = await createEvent(token, {
        title: title.trim(),
        type,
        sport,
        city: city.trim(),
        venue: venueName,
        date,
        startTime,
        endTime,
        capacity: Number(capacity),
        fee: Number(fee) || 0,
        description: description.trim(),
        visibility,
        companyDomain: visibility === "company_only" ? companyDomain.trim() : null,
        skillLevel: skillLevel.trim() || null,
        rules: rules.trim() || null,
      });
      router.push(`/events/${encodeURIComponent(data.event.id)}`);
    } catch (err) {
      setError(authMessage(err));
      setSubmitting(false);
    }
  }

  const sportOptions = useMemo(() => {
    const names = sports.length
      ? sports.map((s) => s.name)
      : ["Football", "Badminton", "Cricket", "Basketball"];
    return names.map((name) => ({ label: name, value: name }));
  }, [sports]);

  const typeOptions = useMemo(
    () =>
      EVENT_TYPES.filter((id) => id !== "pacee-organised-match" || canCreatePaceeEvent).map((id) => ({
        label: EVENT_TYPE_LABELS[id],
        value: id,
      })),
    [canCreatePaceeEvent],
  );

  const cityOptions = useMemo(
    () => cities.map((name) => ({ label: name, value: name })),
    [cities],
  );

  const venueOptions = useMemo(() => {
    if (venuesLoading) {
      return [{ label: "Loading venues…", value: venueChoice || "" }];
    }
    const listed = venues.map((item) => ({
      label: venueOptionLabel(item),
      value: String(item.id),
    }));
    return [...listed, { label: "Other / not listed", value: VENUE_OTHER }];
  }, [venues, venuesLoading, venueChoice]);

  const visibilityOptions = useMemo(
    () => [
      { label: "Public", value: "public" },
      { label: "Company only", value: "company_only" },
    ],
    [],
  );

  if (!ready || !user || !token) {
    return (
      <main className="event-create">
        <div className="container event-create-shell">
          <Loader variant="section" label="Loading event form..." />
        </div>
      </main>
    );
  }

  return (
    <main className="event-create">
      <div className="container event-create-shell">
        <Link className="page-back-link" href="/events">
          ← Back to Events
        </Link>
        <header className="event-create-hero">
          <div className="event-create-hero-copy">
            <p className="eyebrow">Host</p>
            <h1>Create an event</h1>
            <p className="event-create-lead">
              Public listings go live immediately. Paid player spots use Razorpay at registration.
            </p>
          </div>
        </header>

        <form className="event-create-form" onSubmit={(e) => void handleSubmit(e)}>
          {error ? (
            <p className="event-create-error" role="alert">
              {error}
            </p>
          ) : null}

          <section className="event-create-section">
            <div className="event-create-section-head">
              <h2>Basics</h2>
              <p>What people will see first in the listing.</p>
            </div>
            <div className="event-create-fields">
              <label className="event-create-field event-create-field-full">
                <span>Title</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  placeholder="Sunday open play"
                  required
                />
              </label>
              <div className="event-create-field">
                <span id="event-create-type-label">Type</span>
                <FilterDropdown
                  label="Type"
                  options={typeOptions}
                  value={type}
                  onChange={(value) => setType(value as EventTypeId)}
                />
              </div>
              <div className="event-create-field">
                <span id="event-create-sport-label">Sport</span>
                <FilterDropdown
                  label="Sport"
                  options={sportOptions}
                  value={sport}
                  onChange={setSport}
                />
              </div>
            </div>
          </section>

          <section className="event-create-section">
            <div className="event-create-section-head">
              <h2>When & where</h2>
              <p>Pick from venues available for this city and sport.</p>
            </div>
            <div className="event-create-fields">
              <div className="event-create-field">
                <span>City</span>
                {cityOptions.length ? (
                  <FilterDropdown
                    label="City"
                    options={cityOptions}
                    value={city}
                    onChange={setCity}
                  />
                ) : (
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                )}
              </div>
              <div className="event-create-field">
                <span>Venue</span>
                <FilterDropdown
                  label="Venue"
                  options={venueOptions}
                  value={venueChoice}
                  onChange={setVenueChoice}
                  disabled={venuesLoading}
                  wide
                />
              </div>
              {venueChoice === VENUE_OTHER ? (
                <label className="event-create-field event-create-field-full">
                  <span>Custom venue name</span>
                  <input
                    value={customVenue}
                    onChange={(e) => setCustomVenue(e.target.value)}
                    placeholder="Ground or club name"
                    required
                  />
                </label>
              ) : null}
              <div className="event-create-field event-create-field-full event-create-venue-meta">
                {venuesLoading ? (
                  <Loader variant="inline" label="Loading available venues..." />
                ) : venuesError ? (
                  <small className="warn">{venuesError} Enter a custom venue name to continue.</small>
                ) : venues.length ? (
                  <small>
                    {venues.length} venue{venues.length === 1 ? "" : "s"} available for {sport} in{" "}
                    {city}
                    {selectedVenue?.availableSlots != null
                      ? ` · selected has ${selectedVenue.availableSlots} open slots`
                      : ""}
                    .{" "}
                    <Link href="/venues">Browse venues</Link>
                  </small>
                ) : (
                  <small>
                    No listed venues match {sport} in {city}. Choose “Other / not listed” or{" "}
                    <Link href="/venues">browse venues</Link>.
                  </small>
                )}
              </div>
              <label className="event-create-field">
                <span>Date</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </label>
              <label className="event-create-field">
                <span>Start</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </label>
              <label className="event-create-field">
                <span>End</span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </label>
            </div>
          </section>

          <section className="event-create-section">
            <div className="event-create-section-head">
              <h2>Spots & fee</h2>
              <p>Set capacity and an optional entry fee in INR.</p>
            </div>
            <div className="event-create-fields event-create-fields-2">
              <label className="event-create-field">
                <span>Capacity</span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  required
                />
              </label>
              <label className="event-create-field">
                <span>Fee (INR)</span>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={fee}
                  onChange={(e) => setFee(Number(e.target.value))}
                />
              </label>
            </div>
          </section>

          <section className="event-create-section">
            <div className="event-create-section-head">
              <h2>Details</h2>
              <p>Optional context that helps the right players join.</p>
            </div>
            <div className="event-create-fields">
              <label className="event-create-field event-create-field-full">
                <span>Description</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  maxLength={4000}
                  placeholder="Format, level, what to bring…"
                />
              </label>
              <label className="event-create-field">
                <span>Skill level (optional)</span>
                <input
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value)}
                  maxLength={60}
                  placeholder="Beginner friendly"
                />
              </label>
              <div className="event-create-field">
                <span>Visibility</span>
                <FilterDropdown
                  label="Visibility"
                  options={visibilityOptions}
                  value={visibility}
                  onChange={(value) =>
                    setVisibility(value as "public" | "company_only")
                  }
                />
              </div>
              <label className="event-create-field event-create-field-full">
                <span>Rules (optional)</span>
                <textarea
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  rows={3}
                  maxLength={4000}
                  placeholder="House rules, gear, cancellation…"
                />
              </label>
              {visibility === "company_only" ? (
                <label className="event-create-field event-create-field-full">
                  <span>Company email domain</span>
                  <input
                    value={companyDomain}
                    onChange={(e) => setCompanyDomain(e.target.value)}
                    placeholder="acme.in"
                    required
                  />
                  <small>
                    Free-mail domains like gmail.com are not allowed. Players need a verified email on
                    this domain.
                  </small>
                </label>
              ) : null}
            </div>
          </section>

          <div className="event-create-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <Loader variant="button" label="Creating event..." />
              ) : (
                "Create event"
              )}
            </button>
            <Link className="btn btn-ghost" href="/events">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
