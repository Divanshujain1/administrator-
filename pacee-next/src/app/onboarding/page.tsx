"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { WELCOME_KEY } from "@/components/WelcomeReveal";
import { api } from "@/lib/api";
import { authMessage, needsOnboarding } from "@/lib/auth";
import {
  completeOnboarding,
  fetchSports,
  saveBasicInfo,
  saveBio,
  saveCity,
  saveSkill,
  saveSports,
  updateOnboardingStep,
  type SportOption,
} from "@/lib/profile";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const GENDERS = ["Female", "Male", "Others"] as const;
const MAX_SPORTS = 5;
const MIN_AGE = 16;
const MAX_AGE = 79;
const CITY_LIST = [
  "Agra",
  "Ahmedabad",
  "Amritsar",
  "Aurangabad",
  "Bengaluru",
  "Bhopal",
  "Bhubaneswar",
  "Chandigarh",
  "Chennai",
  "Coimbatore",
  "Dehradun",
  "Delhi",
  "Faridabad",
  "Ghaziabad",
  "Goa",
  "Gurugram",
  "Guwahati",
  "Hyderabad",
  "Indore",
  "Jaipur",
  "Jalandhar",
  "Jammu",
  "Jodhpur",
  "Kanpur",
  "Kochi",
  "Kolkata",
  "Kolhapur",
  "Kozhikode",
  "Lucknow",
  "Ludhiana",
  "Madurai",
  "Mangaluru",
  "Meerut",
  "Mumbai",
  "Mysuru",
  "Nagpur",
  "Nashik",
  "Navi Mumbai",
  "Noida",
  "Patna",
  "Pimpri-Chinchwad",
  "Puducherry",
  "Pune",
  "Raipur",
  "Rajkot",
  "Ranchi",
  "Sangli",
  "Satara",
  "Solapur",
  "Srinagar",
  "Surat",
  "Thane",
  "Thiruvananthapuram",
  "Udaipur",
  "Vadodara",
  "Varanasi",
  "Vijayawada",
  "Visakhapatnam",
];

function mergeCities(fromApi: string[]) {
  const seen = new Map<string, string>();
  for (const name of [...CITY_LIST, ...fromApi]) {
    const trimmed = name.trim();
    const key = trimmed.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.set(key, trimmed);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
const GAME_CARDS = [
  { chip: "FOOTBALL", title: "Friday 5v5 · Hinjewadi", meta: "Tonight · 8:00 PM", tone: "paper" },
  { chip: "BADMINTON", title: "Evening Social · Baner", meta: "Tomorrow · 7:00 PM", tone: "ink" },
  { chip: "PADEL", title: "Sunday mixer · Baner", meta: "16 players", tone: "orange" },
  { chip: "CRICKET", title: "Box Cricket · Kothrud", meta: "Weekend morning", tone: "paper" },
  { chip: "PICKLEBALL", title: "Mix-in · Wakad", meta: "This evening", tone: "ink" },
  { chip: "TENNIS", title: "Morning hits · Aundh", meta: "Saturday · 7:00 AM", tone: "orange" },
  { chip: "FOOTBALL", title: "5v5 · Wakad", meta: "Friday · 9:00 PM", tone: "paper" },
  { chip: "BADMINTON", title: "Doubles · Kothrud", meta: "Open spots", tone: "ink" },
];

function FindingGames() {
  const [deck, setDeck] = useState<Array<{ id: number; chip: string; title: string; meta: string; tone: string }>>([]);

  useEffect(() => {
    let index = 0;
    let id = 0;
    const push = () => {
      const card = GAME_CARDS[index % GAME_CARDS.length];
      index += 1;
      id += 1;
      setDeck((current) => [...current, { id, ...card }].slice(-5));
    };
    push();
    const timer = window.setInterval(push, 680);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="tune">
      <h1>Finding your next game.</h1>
      <div className="tune-stack" aria-hidden="true">
        {deck.map((card, index) => {
          const age = deck.length - 1 - index;
          const tilt = [-12, -6, 2, 8, 14][age] ?? 0;
          const shift = [-120, -52, 8, 72, 128][age] ?? 0;
          return (
            <article
              key={card.id}
              className={`tune-card ${card.tone}${age === 0 ? " fresh" : ""}`}
              style={{
                zIndex: index,
                ["--land" as string]: `translate(calc(-50% + ${shift}px), ${age * 16}px) rotate(${tilt}deg)`,
              }}
            >
              <span className="sport-chip">{card.chip}</span>
              <strong>{card.title}</strong>
              <span>{card.meta}</span>
            </article>
          );
        })}
      </div>
    </div>
  );
}
const QUESTION_COUNT = 5;

const SPORT_PHOTOS = new Set([
  "badminton",
  "basketball",
  "biking",
  "cricket",
  "cycling",
  "football",
  "gym",
  "padel",
  "pickleball",
  "running",
  "swimming",
  "table-tennis",
  "tennis",
  "trekking",
  "volleyball",
  "yoga",
]);

function CityPicker({
  cities,
  value,
  onChange,
}: {
  cities: string[];
  value: string;
  onChange: (city: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const rootRef = useRef<HTMLDivElement>(null);
  const needle = query.trim().toLowerCase();
  const options = cities.filter((name) => name.toLowerCase().includes(needle));

  useEffect(() => {
    if (value) setQuery(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(name: string) {
    onChange(name);
    setQuery(name);
    setOpen(false);
  }

  return (
    <div className={`city-pick${open ? " open" : ""}`} ref={rootRef}>
      <label className="onboard-field city-trigger">
        <span>City</span>
        <input
          value={query}
          placeholder="Type a city"
          autoComplete="off"
          aria-expanded={open}
          aria-autocomplete="list"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setOpen(true);
            const exact = cities.find((name) => name.toLowerCase() === next.trim().toLowerCase());
            onChange(exact || "");
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            const exact = cities.find((name) => name.toLowerCase() === needle);
            if (exact) choose(exact);
            else if (options[0]) choose(options[0]);
          }}
        />
      </label>
      <button
        type="button"
        className="city-chevron"
        aria-label={open ? "Hide cities" : "Show cities"}
        onClick={() => setOpen((current) => !current)}
      />
      {open ? (
        <ul className="city-menu" role="listbox">
          {options.length ? (
            options.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  role="option"
                  aria-selected={name === value}
                  className={name === value ? "on" : ""}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(name)}
                >
                  {name}
                </button>
              </li>
            ))
          ) : (
            <li className="city-empty">No matching city</li>
          )}
        </ul>
      ) : null}
    </div>
  );
}

function sportPhoto(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return SPORT_PHOTOS.has(slug) ? `/assets/sports/${slug}.jpg` : "";
}

function Backdrop() {
  return (
    <div className="onboard-backdrop" aria-hidden="true">
      <div className="onboard-collage">
        <article className="match-card">
          <div className="card-top">
            <span className="sport-chip">FOOTBALL</span>
            <span className="small">2.4 km</span>
          </div>
          <h3 className="match-title">Friday 5v5 · Hinjewadi</h3>
          <div className="match-meta">Tonight · 8:00 PM · Intermediate</div>
        </article>
        <article className="match-card">
          <div className="card-top">
            <span className="sport-chip">BADMINTON</span>
            <span className="small">4.8★ venue</span>
          </div>
          <h3 className="match-title">Evening Social · Baner</h3>
          <div className="match-meta">Tomorrow · 7:00 PM · Beginner friendly</div>
        </article>
        <article className="match-card c">
          <div className="card-top">
            <span className="sport-chip">PADEL MIXER</span>
          </div>
          <h3 className="match-title">Sunday · Deuce&SmasH, Baner</h3>
          <div className="match-meta">5:00–8:00 PM · 16 players</div>
        </article>
        <article className="activity-card">
          <div className="activity-visual orange">
            <span className="visual-tag">CRICKET</span>
          </div>
          <h3>Box Cricket · Kothrud</h3>
          <div className="meta">Weekend morning · 8 players</div>
        </article>
        <article className="activity-card">
          <div className="activity-visual green">
            <span className="visual-tag">PICKLEBALL</span>
          </div>
          <h3>Pickleball Mix-in · Wakad</h3>
          <div className="meta">This evening · social</div>
        </article>
        <article className="activity-card">
          <div className="activity-visual light">
            <span className="visual-tag">TENNIS</span>
          </div>
          <h3>Morning hits · Aundh</h3>
          <div className="meta">Saturday · 7:00 AM</div>
        </article>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const { ready, user, token, profile, refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);
  const [catalog, setCatalog] = useState<SportOption[]>([]);
  const [cities, setCities] = useState<string[]>(() => mergeCities([]));
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [consent, setConsent] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [skill, setSkill] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [message, setMessage] = useState("");
  const finishingRef = useRef(false);
  const startedFinish = useRef(false);

  function resumeStep(onboardingStep: number, savedCity: string) {
    if (onboardingStep <= 1 || !savedCity.trim()) return 0;
    if (onboardingStep === 2) return 2;
    if (onboardingStep === 3) return 3;
    if (onboardingStep === 4 || onboardingStep === 5) return 4;
    return QUESTION_COUNT;
  }

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace("/signin");
      return;
    }
    if (profile && !needsOnboarding(profile.onboardingStep)) {
      if (finishingRef.current) return;
      router.replace("/profile");
      return;
    }
    if (profile && !started) {
      setStep(resumeStep(profile.onboardingStep, profile.city || ""));
      setFirstName(profile.firstName || "");
      setLastName(profile.lastName || "");
      setGender(profile.gender || "");
      setAge(profile.age ? String(profile.age) : "");
      setConsent(Boolean(profile.consentGiven));
      setPicked(profile.sports || []);
      setSkill(profile.skillLevel || "");
      setCity(profile.city || "");
      setBio(profile.bio || "");
      setStarted(true);
    }
  }, [ready, user, token, profile, router, started]);

  useEffect(() => {
    if (!token) return;
    void fetchSports(token)
      .then((data) => setCatalog(data.sports))
      .catch((err) => setMessage(authMessage(err)));
  }, [token]);

  useEffect(() => {
    void api<{ cities: string[] }>("/api/v1/venues/cities")
      .then((data) => setCities(mergeCities(data.cities || [])))
      .catch(() => setCities(mergeCities([])));
  }, []);

  const finishRef = useRef<() => Promise<void>>(async () => {});
  finishRef.current = async () => {
    if (!token) return;
    finishingRef.current = true;
    setMessage("");
    const started = Date.now();
    try {
      await completeOnboarding(token);
      await refreshProfile();
      const wait = Math.max(0, 2200 - (Date.now() - started));
      await new Promise((resolve) => window.setTimeout(resolve, wait));
      setLeaving(true);
      window.setTimeout(() => {
        window.sessionStorage.setItem(WELCOME_KEY, "1");
        router.replace("/");
      }, 420);
    } catch (err) {
      finishingRef.current = false;
      setMessage(authMessage(err));
    }
  };

  useEffect(() => {
    if (step !== QUESTION_COUNT || startedFinish.current) return;
    startedFinish.current = true;
    void finishRef.current();
  }, [step]);

  async function goNext() {
    if (!token) return;
    setBusy(true);
    setMessage("");
    try {
      if (step === 0) {
        await saveCity(token, city.trim());
      } else if (step === 1) {
        await saveBasicInfo(token, {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          age: Number(age),
          gender,
          consentGiven: true,
        });
        await saveCity(token, city.trim());
        await updateOnboardingStep(token, 2);
        await refreshProfile();
      } else if (step === 2) {
        await saveSports(token, picked);
        await updateOnboardingStep(token, 3);
        await refreshProfile();
      } else if (step === 3) {
        await saveSkill(token, skill);
        await updateOnboardingStep(token, 4);
        await refreshProfile();
      } else if (step === 4) {
        await saveBio(token, bio.trim());
        await updateOnboardingStep(token, 6);
        await refreshProfile();
      }
      setStep((current) => current + 1);
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const ageNumber = Number(age);
  const ageOk = /^\d+$/.test(age) && Number.isInteger(ageNumber) && ageNumber >= MIN_AGE && ageNumber <= MAX_AGE;
  const canContinue =
    (step === 0 &&
      firstName.trim().length > 0 &&
      firstName.trim().length <= 15 &&
      lastName.trim().length > 0 &&
      lastName.trim().length <= 15 &&
      ageOk &&
      city.trim().length > 0) ||
    (step === 1 && GENDERS.includes(gender as (typeof GENDERS)[number]) && consent) ||
    (step === 2 && picked.length > 0) ||
    (step === 3 && LEVELS.some((level) => level.toLowerCase() === skill.toLowerCase())) ||
    step === 4;

  if (!ready || !user || !token || !profile) {
    return (
      <div className="onboard-root">
        <Backdrop />
        <div className="onboard-stage">
          <p>Loading…</p>
        </div>
      </div>
    );
  }

  const progress = step >= QUESTION_COUNT ? 100 : ((step + 1) / (QUESTION_COUNT + 1)) * 100;

  return (
    <div className="onboard-root">
      <Backdrop />
      <div className="onboard-stage">
        <section className={`onboard-card${leaving ? " leaving" : ""}${step === QUESTION_COUNT ? " bare" : ""}`}>
          {step > 0 && step < QUESTION_COUNT ? (
            <button type="button" className="onboard-back" aria-label="Back" onClick={() => setStep((current) => current - 1)}>
              ←
            </button>
          ) : null}
          {step < QUESTION_COUNT ? (
            <div className="onboard-progress" aria-hidden="true">
              <span style={{ width: `${progress}%` }} />
            </div>
          ) : null}

          {step === 0 ? (
            <>
              <h1>Nice to meet you. What&apos;s your name?</h1>
              <p className="onboard-lead">Your answers to the next few questions help us find the right games for you.</p>
              <div className="onboard-body">
                <label className="onboard-field">
                  <span>First name</span>
                  <input value={firstName} maxLength={15} onChange={(event) => setFirstName(event.target.value)} />
                </label>
                <label className="onboard-field">
                  <span>Last name</span>
                  <input value={lastName} maxLength={15} onChange={(event) => setLastName(event.target.value)} />
                </label>
                <div className="onboard-pair">
                  <label className="onboard-field">
                    <span>Age</span>
                    <input
                      inputMode="numeric"
                      autoComplete="off"
                      value={age}
                      maxLength={2}
                      onChange={(event) => setAge(event.target.value.replace(/\D/g, "").slice(0, 2))}
                    />
                  </label>
                  <CityPicker cities={cities} value={city} onChange={setCity} />
                </div>
                {user.email ? <p className="onboard-email">{user.email}</p> : null}
              </div>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <h1>How do you identify?</h1>
              <p className="onboard-lead">This information will always be private.</p>
              <div className="identity-pills">
                {GENDERS.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={gender === option ? "on" : ""}
                    onClick={() => setGender(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <label className="onboard-consent">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                <span>
                  I agree to share this information with PACEE for matching. We use your age, gender, city, and sports to
                  find better and safer games — nothing more.
                </span>
              </label>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <h1>Which sports are you into?</h1>
              <p className="onboard-lead">Pick up to {MAX_SPORTS}. You&apos;ll get a rating for each.</p>
              <div className="sport-picks">
                {catalog.map((sport) => {
                  const selected = picked.includes(sport.name);
                  const photo = sportPhoto(sport.name);
                  return (
                    <button
                      type="button"
                      key={sport.id}
                      className={`sport-pick${selected ? " on" : ""}`}
                      onClick={() =>
                        setPicked((current) => {
                          if (current.includes(sport.name)) return current.filter((item) => item !== sport.name);
                          if (current.length >= MAX_SPORTS) return current;
                          return [...current, sport.name];
                        })
                      }
                    >
                      <div className={`sport-photo${photo ? "" : " fallback"}`}>
                        {photo ? <img src={photo} alt="" /> : null}
                        {selected ? <span className="sport-check">✓</span> : null}
                      </div>
                      <b>{sport.name}</b>
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <h1>What&apos;s your skill level?</h1>
              <p className="onboard-lead">Be honest — bad matches waste everyone&apos;s time.</p>
              <div className="identity-pills">
                {LEVELS.map((level) => (
                  <button
                    type="button"
                    key={level}
                    className={skill.toLowerCase() === level.toLowerCase() ? "on" : ""}
                    onClick={() => setSkill(level)}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <h1>Add a short bio</h1>
              <p className="onboard-lead">Tell others about your play style. You can skip this.</p>
              <label className="onboard-field">
                <span>Bio</span>
                <textarea
                  value={bio}
                  spellCheck={false}
                  onChange={(event) => setBio(event.target.value)}
                  placeholder="I play aggressive on the net and I'm looking for a regular partner."
                />
              </label>
            </>
          ) : null}

          {step === QUESTION_COUNT ? <FindingGames /> : (
            <div className="onboard-continue">
              <button className="btn btn-primary" type="button" disabled={!canContinue || busy} onClick={() => void goNext()}>
                {step === 2 && picked.length === 0 ? "Pick a sport to continue" : "Continue"}
              </button>
              {message ? <p className="onboard-error">{message}</p> : null}
            </div>
          )}
          {step === QUESTION_COUNT && message ? (
            <div className="onboard-continue">
              <p className="onboard-error">{message}</p>
              <button className="btn btn-primary" type="button" onClick={() => void finishRef.current()}>
                Try again
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
