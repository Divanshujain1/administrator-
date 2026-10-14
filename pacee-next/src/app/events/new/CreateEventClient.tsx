"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { authMessage } from "@/lib/auth";
import { EVENT_TYPE_LABELS, EVENT_TYPES, type EventTypeId } from "@/lib/events";
import { createEvent, fetchSports, type SportOption } from "@/lib/profile";

const BRAND_ORANGE = "#FA4402";

export default function CreateEventClient() {
  const router = useRouter();
  const { ready, user, token } = useAuth();

  const [sports, setSports] = useState<SportOption[]>([]);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<EventTypeId>("pacee-organised-match");
  const [sport, setSport] = useState("Football");
  const [city, setCity] = useState("Pune");
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("10:00");
  const [capacity, setCapacity] = useState(12);
  const [fee, setFee] = useState(0);
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "company_only">(
    "public",
  );
  const [companyDomain, setCompanyDomain] = useState("");
  const [skillLevel, setSkillLevel] = useState("");
  const [rules, setRules] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace("/signin");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchSports(token);
        if (cancelled) return;
        const list = Array.isArray(data.sports) ? data.sports : [];
        setSports(list);
        if (list.length && !list.some((s) => s.name === sport)) {
          setSport(list[0].name);
        }
      } catch {
        // keep default sport list empty; user can still type-fail on API
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user, token, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const body = {
        title: title.trim(),
        type,
        sport,
        city: city.trim(),
        venue: venue.trim(),
        date,
        startTime,
        endTime,
        capacity: Number(capacity),
        fee: Number(fee) || 0,
        description: description.trim(),
        visibility,
        companyDomain:
          visibility === "company_only" ? companyDomain.trim() : null,
        skillLevel: skillLevel.trim() || null,
        rules: rules.trim() || null,
      };
      const data = await createEvent(token, body);
      router.push(`/events/${encodeURIComponent(data.event.id)}`);
    } catch (err) {
      setError(authMessage(err));
      setSubmitting(false);
    }
  }

  if (!ready || !user || !token) {
    return (
      <main className="product-hero">
        <div className="container">
          <p className="small">Loading…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="product-hero">
      <div className="container" style={{ maxWidth: 720 }}>
        <section className="profile-cover" style={{ marginBottom: 24 }}>
          <div className="eyebrow" style={{ color: "#fff" }}>
            Host
          </div>
          <div className="profile-identity">
            <div className="profile-id-copy">
              <h1>Create an event</h1>
              <span>Public listings go live immediately. Payments come later.</span>
            </div>
            <div className="profile-hero-actions">
              <Link className="btn btn-white" href="/events">
                Back to events
              </Link>
            </div>
          </div>
        </section>

        <section className="product-card">
          {error ? <p className="notice error">{error}</p> : null}

          <form className="account-form" onSubmit={(e) => void handleSubmit(e)}>
            <label>
              Title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                required
              />
            </label>

            <label>
              Type
              <select
                value={type}
                onChange={(e) => setType(e.target.value as EventTypeId)}
              >
                {EVENT_TYPES.map((id) => (
                  <option key={id} value={id}>
                    {EVENT_TYPE_LABELS[id]}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Sport
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                required
              >
                {(sports.length
                  ? sports.map((s) => s.name)
                  : ["Football", "Badminton", "Cricket", "Basketball"]
                ).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label>
                City
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
              </label>
              <label>
                Venue
                <input
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  required
                />
              </label>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 12,
              }}
            >
              <label>
                Date
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>
              <label>
                Start
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </label>
              <label>
                End
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </label>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label>
                Capacity
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  required
                />
              </label>
              <label>
                Fee (INR)
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={fee}
                  onChange={(e) => setFee(Number(e.target.value))}
                />
              </label>
            </div>

            <label>
              Description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                maxLength={4000}
              />
            </label>

            <label>
              Skill level (optional)
              <input
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                maxLength={60}
              />
            </label>

            <label>
              Rules (optional)
              <textarea
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                rows={3}
                maxLength={4000}
              />
            </label>

            <label>
              Visibility
              <select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as "public" | "company_only")
                }
              >
                <option value="public">Public</option>
                <option value="company_only">Company only</option>
              </select>
            </label>

            {visibility === "company_only" ? (
              <label>
                Company email domain
                <input
                  value={companyDomain}
                  onChange={(e) => setCompanyDomain(e.target.value)}
                  placeholder="acme.in"
                  required
                />
                <span className="small" style={{ display: "block", marginTop: 6 }}>
                  Free-mail domains like gmail.com are not allowed. Players need a
                  verified email on this domain.
                </span>
              </label>
            ) : null}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={{ backgroundColor: BRAND_ORANGE, borderColor: BRAND_ORANGE }}
              >
                {submitting ? "Creating…" : "Create event"}
              </button>
              <Link className="btn btn-ghost" href="/events">
                Cancel
              </Link>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
