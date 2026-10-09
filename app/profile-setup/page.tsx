"use client";

import { useState, useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useVenue } from "@/components/operate/VenueContext";
import {
  createFirstVenue,
  getAvailableSports,
  getMyVenues,
  savePhoneToBackend,
  updateOnboardingStep,
} from "@/lib/api/auth";
import AuthBackground from "@/components/auth/AuthBackground";

// ─── Sports Metadata & Fallback ───────────────────────────────────────────────
type SportItem = {
  id: number;
  name: string;
};

const SPORT_ICONS: Record<string, string> = {
  Cricket: "🏏",
  Football: "⚽",
  Badminton: "🏸",
  Basketball: "🏀",
  Tennis: "🎾",
  Swimming: "🏊",
  "Table Tennis": "🏓",
  Volleyball: "🏐",
  Gym: "🏋️",
  Yoga: "🧘",
  Running: "🏃",
  Cycling: "🚴",
  Biking: "🚵",
  Trekking: "🥾",
};

const DEFAULT_SPORTS: SportItem[] = [
  { id: 5, name: "Badminton" },
  { id: 4, name: "Football" },
  { id: 1, name: "Cricket" },
  { id: 8, name: "Basketball" },
  { id: 9, name: "Tennis" },
  { id: 10, name: "Swimming" },
  { id: 138, name: "Table Tennis" },
  { id: 140, name: "Volleyball" },
  { id: 12, name: "Gym" },
  { id: 11, name: "Yoga" },
];

const VENUE_TYPES = [
  "Multi-Sport Facility",
  "Badminton Arena",
  "Football Turf",
  "Box Cricket Arena",
  "Tennis Academy",
  "Swimming Club",
  "Fitness / Gym Studio",
  "Recreation Club",
];

const POPULAR_CITIES = [
  "Pune",
  "Mumbai",
  "Bengaluru",
  "Delhi NCR",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
];

const STEPS = ["Organization", "Venue & Sports", "Location & Hours"];

type OrgInfo = {
  orgName: string;
  fullName: string;
  phone: string;
};

type VenueInfo = {
  venueName: string;
  venueType: string;
  selectedSports: number[];
  description: string;
};

type LocationInfo = {
  city: string;
  state: string;
  address: string;
  openTime: string;
  closeTime: string;
};

type FormErrors = Partial<Record<string, string>>;

function inputCls(error?: string) {
  return [
    "w-full rounded-xl px-4 py-3 text-sm text-cream border",
    "placeholder-cream/20 outline-none transition-all duration-200 focus:ring-2 bg-transparent",
    error
      ? "bg-red-500/5 border-red-500/40 focus:border-red-400 focus:ring-red-500/10"
      : "auth-field hover:border-orange/40 focus:border-orange focus:ring-orange/20",
  ].join(" ");
}

export default function ProfileSetupPage() {
  const router = useRouter();
  const { user, loading: authLoading, getToken } = useAuth();
  const { setPrimaryVenue } = useVenue();

  const [step, setStep] = useState(0);
  const [availableSports, setAvailableSports] = useState<SportItem[]>(DEFAULT_SPORTS);
  const [checkingExisting, setCheckingExisting] = useState(true);

  // Form states
  const [org, setOrg] = useState<OrgInfo>({ orgName: "", fullName: "", phone: "" });
  const [venue, setVenue] = useState<VenueInfo>({
    venueName: "",
    venueType: "Multi-Sport Facility",
    selectedSports: [5], // Default badminton selected
    description: "",
  });
  const [location, setLocation] = useState<LocationInfo>({
    city: "Pune",
    state: "Maharashtra",
    address: "",
    openTime: "06:00",
    closeTime: "23:00",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState("");
  const [success, setSuccess] = useState(false);

  // ── Load available sports from DB ──────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    getAvailableSports()
      .then((sports) => {
        if (mounted && sports.length > 0) {
          setAvailableSports(sports);
        }
      })
      .catch(() => {
        // Fallback already in state
      });
    return () => {
      mounted = false;
    };
  }, []);

  // ── Auth guard & existing venue check ──────────────────────────────────────
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.push("/login");
      return;
    }

    // Pre-fill user name if available
    if (user.displayName && !org.fullName) {
      setOrg((prev) => ({
        ...prev,
        fullName: user.displayName || "",
        orgName: prev.orgName || `${user.displayName}'s Sports`,
      }));
    }

    // Check if the user already created a venue
    getToken()
      .then((token) => {
        if (!token) {
          setCheckingExisting(false);
          return;
        }
        return getMyVenues(token);
      })
      .then((res) => {
        if (res && res.hasVenue && res.venues.length > 0) {
          // Already has venue, set primary and redirect to dashboard
          const firstVenue = res.venues[0] as Record<string, any>;
          setPrimaryVenue({
            id: firstVenue.id as string | number,
            name: String(firstVenue.name || ""),
            city: firstVenue.city ? String(firstVenue.city) : undefined,
            location: (firstVenue.address || firstVenue.location) ? String(firstVenue.address || firstVenue.location) : undefined,
          });
          router.push("/overview");
        } else {
          setCheckingExisting(false);
        }
      })
      .catch(() => {
        setCheckingExisting(false);
      });
  }, [authLoading, user, router, getToken, setPrimaryVenue]);

  // ── Step validators ────────────────────────────────────────────────────────
  function validateStep0(): FormErrors {
    const e: FormErrors = {};
    if (!org.fullName.trim()) e.fullName = "Contact person / manager name is required";
    if (!org.phone.trim()) e.phone = "Mobile number is required";
    else if (!/^[6-9]\d{9}$/.test(org.phone.replace(/\s+/g, "")))
      e.phone = "Enter a valid 10-digit Indian mobile number";
    return e;
  }

  function validateStep1(): FormErrors {
    const e: FormErrors = {};
    if (!venue.venueName.trim()) e.venueName = "Venue name is required";
    if (venue.selectedSports.length === 0)
      e.sports = "Please select at least one available sport";
    return e;
  }

  function validateStep2(): FormErrors {
    const e: FormErrors = {};
    if (!location.city.trim()) e.city = "City is required";
    if (!location.address.trim()) e.address = "Venue address / street is required";
    return e;
  }

  // ── Toggle sports ──────────────────────────────────────────────────────────
  function toggleSport(sportId: number) {
    setVenue((prev) => {
      const exists = prev.selectedSports.includes(sportId);
      const updated = exists
        ? prev.selectedSports.filter((id) => id !== sportId)
        : [...prev.selectedSports, sportId];

      if (errors.sports && updated.length > 0) {
        setErrors((e) => ({ ...e, sports: undefined }));
      }
      return { ...prev, selectedSports: updated };
    });
  }

  // ── Step Handlers ──────────────────────────────────────────────────────────
  const handleNextStep0 = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateStep0();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);
    setGlobalError("");

    try {
      const token = await getToken();
      if (token) {
        const cleanPhone = org.phone.replace(/\s+/g, "");
        await savePhoneToBackend(token, cleanPhone).catch(() => {});
        await updateOnboardingStep(token, 1).catch(() => {});
      }
      setStep(1);
    } catch (err: unknown) {
      setGlobalError((err as Error).message || "Failed to save information");
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateStep1();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);
    setGlobalError("");

    try {
      const token = await getToken();
      if (token) {
        await updateOnboardingStep(token, 2).catch(() => {});
      }
      setStep(2);
    } catch (err: unknown) {
      setGlobalError((err as Error).message || "Failed to proceed");
    } finally {
      setLoading(false);
    }
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateStep2();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);
    setGlobalError("");

    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication required. Please sign in again.");

      // 1. Create the first venue via backend API
      const result = await createFirstVenue(token, {
        name: venue.venueName.trim(),
        city: location.city.trim(),
        state: location.state.trim() || undefined,
        address: location.address.trim(),
        phone: org.phone.replace(/\s+/g, ""),
        sports: venue.selectedSports,
        openTime: location.openTime,
        closeTime: location.closeTime,
        venueType: venue.venueType,
        description: venue.description.trim() || undefined,
      });

      const created = (result.venue || result.venues?.[0]) as Record<string, unknown> | undefined;

      // 2. Set newly created venue into VenueContext & localStorage
      if (created) {
        setPrimaryVenue({
          id: String(created.id),
          name: String(created.name || venue.venueName.trim()),
          city: String(created.city || location.city.trim()),
          location: String(created.address || location.address.trim()),
        });
      } else {
        setPrimaryVenue({
          id: "primary-venue",
          name: venue.venueName.trim(),
          city: location.city.trim(),
          location: location.address.trim(),
        });
      }

      await updateOnboardingStep(token, 9).catch(() => {});

      setSuccess(true);

      // Short delay for celebration animation then navigate to main dashboard
      setTimeout(() => {
        router.push("/overview");
      }, 1200);
    } catch (err: unknown) {
      setGlobalError((err as Error).message || "Failed to create first venue. Please try again.");
      setLoading(false);
    }
  };

  if (authLoading || checkingExisting) {
    return (
      <>
        <AuthBackground />
        <div className="relative z-10 flex min-h-screen items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Spinner />
            <p className="text-sm text-cream/40">Checking venue profile…</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <AuthBackground />

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .anim-up { animation: fadeSlideUp 0.5s cubic-bezier(.22,1,.36,1) both; }
        .anim-d1 { animation-delay: 0.05s; }
        .anim-d2 { animation-delay: 0.12s; }
      `}</style>

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-[540px]">
          {/* Header */}
          <div className="mb-6 anim-up anim-d1 text-center">
            <div className="inline-flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange shadow-[0_0_20px_var(--orange-dim)]">
                <span className="text-sm font-black text-ink">V</span>
              </div>
              <p
                className="text-2xl font-extrabold tracking-tight text-cream"
                style={{ fontFamily: "var(--font-syne)" }}
              >
                Venue<span className="text-orange">OS</span>
              </p>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-orange/20 bg-orange/8 px-3.5 py-1 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-orange">
                First-Venue Onboarding
              </span>
            </div>

            <h1
              className="mt-3 text-3xl font-extrabold tracking-tight text-cream sm:text-4xl"
              style={{ fontFamily: "var(--font-syne)" }}
            >
              Set up your <span className="accent-gradient-text">first venue</span>
            </h1>
            <p className="mt-2 text-sm text-cream/40">
              {step === 0 && "Step 1: Organization & Primary Contact"}
              {step === 1 && "Step 2: Enter Venue Name & Available Sports"}
              {step === 2 && "Step 3: Venue Location & Operating Hours"}
            </p>
          </div>

          {/* Stepper Progress */}
          <div className="mb-6 flex items-center justify-center gap-2">
            {STEPS.map((label, idx) => {
              const active = idx === step;
              const done = idx < step;
              return (
                <div key={label} className="flex items-center gap-2">
                  {idx > 0 && (
                    <div
                      className={[
                        "h-px w-8 transition-all duration-500",
                        done ? "bg-orange" : "bg-white/10",
                      ].join(" ")}
                    />
                  )}
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={[
                        "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-300",
                        active
                          ? "bg-orange text-ink shadow-[0_0_14px_rgba(201,255,90,0.5)]"
                          : done
                          ? "bg-orange/20 text-orange"
                          : "border border-white/10 text-cream/25",
                      ].join(" ")}
                    >
                      {done ? (
                        <svg
                          className="h-3 w-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m4.5 12.75 6 6 9-13.5"
                          />
                        </svg>
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <span
                      className={[
                        "text-[10px] font-semibold",
                        active ? "text-orange" : done ? "text-orange/60" : "text-cream/20",
                      ].join(" ")}
                    >
                      {label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Glass Card */}
          <div className="auth-glass-card anim-up anim-d2 rounded-2xl p-7 sm:p-8">
            <div className="mb-5 h-px w-full rounded-full bg-gradient-to-r from-transparent via-orange/40 to-transparent" />

            {/* Success Notification */}
            {success && (
              <div className="flex flex-col items-center justify-center py-8 text-center animate-in fade-in zoom-in-95 duration-300">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-orange/15 border border-orange text-3xl shadow-[0_0_24px_rgba(201,255,90,0.4)]">
                  🎉
                </div>
                <h2
                  className="mt-4 text-2xl font-bold text-cream"
                  style={{ fontFamily: "var(--font-syne)" }}
                >
                  Venue Created Successfully!
                </h2>
                <p className="mt-1 text-sm text-cream/50">
                  Launching your VenueOS organization dashboard...
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-orange">
                  <Spinner /> Redirecting to /overview
                </div>
              </div>
            )}

            {!success && (
              <>
                {globalError && (
                  <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/8 px-4 py-3 text-sm text-red-400">
                    {globalError}
                  </div>
                )}

                {/* ── STEP 0: Organization Details ── */}
                {step === 0 && (
                  <form onSubmit={handleNextStep0} noValidate className="flex flex-col gap-4">
                    <SectionLabel icon="🏢">Organization & Contact</SectionLabel>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="ps-orgName"
                        className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                      >
                        Organization / Business Name
                      </label>
                      <input
                        id="ps-orgName"
                        type="text"
                        placeholder="e.g. SmashZone Sports Hub Pvt Ltd"
                        value={org.orgName}
                        onChange={(e) => setOrg((p) => ({ ...p, orgName: e.target.value }))}
                        className={inputCls()}
                      />
                      <p className="text-[11px] text-cream/25">
                        Legal entity or brand name managing your venues
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="ps-name"
                        className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                      >
                        Contact Person Name <span className="text-orange">*</span>
                      </label>
                      <input
                        id="ps-name"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Rohan Sharma"
                        value={org.fullName}
                        onChange={(e) => {
                          setOrg((p) => ({ ...p, fullName: e.target.value }));
                          if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                        }}
                        className={inputCls(errors.fullName)}
                      />
                      {errors.fullName && <p className="text-xs text-red-400">{errors.fullName}</p>}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="ps-phone"
                        className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                      >
                        Contact Mobile Number <span className="text-orange">*</span>
                      </label>
                      <input
                        id="ps-phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="10-digit mobile (e.g. 9876543210)"
                        value={org.phone}
                        onChange={(e) => {
                          setOrg((p) => ({ ...p, phone: e.target.value }));
                          if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                        }}
                        className={inputCls(errors.phone)}
                      />
                      {errors.phone && <p className="text-xs text-red-400">{errors.phone}</p>}
                      <p className="text-[11px] text-cream/25">
                        Used for urgent operational alerts and bookings
                      </p>
                    </div>

                    <PrimaryBtn id="ps-next-0" type="submit" disabled={loading} className="mt-2">
                      {loading ? (
                        <>
                          <Spinner /> Saving…
                        </>
                      ) : (
                        <>
                          Continue to Venue Details <ArrowRight />
                        </>
                      )}
                    </PrimaryBtn>
                  </form>
                )}

                {/* ── STEP 1: Venue Name & Available Sports ── */}
                {step === 1 && (
                  <form onSubmit={handleNextStep1} noValidate className="flex flex-col gap-4">
                    <SectionLabel icon="🏟️">Venue Details & Sports</SectionLabel>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="ps-venueName"
                        className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                      >
                        Venue Name <span className="text-orange">*</span>
                      </label>
                      <input
                        id="ps-venueName"
                        type="text"
                        placeholder="e.g. SmashZone Arena Baner"
                        value={venue.venueName}
                        onChange={(e) => {
                          setVenue((p) => ({ ...p, venueName: e.target.value }));
                          if (errors.venueName)
                            setErrors((p) => ({ ...p, venueName: undefined }));
                        }}
                        className={inputCls(errors.venueName)}
                      />
                      {errors.venueName && (
                        <p className="text-xs text-red-400">{errors.venueName}</p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="ps-venueType"
                        className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                      >
                        Facility Category
                      </label>
                      <select
                        id="ps-venueType"
                        value={venue.venueType}
                        onChange={(e) =>
                          setVenue((p) => ({ ...p, venueType: e.target.value }))
                        }
                        className={[
                          inputCls(),
                          "appearance-none bg-dark2/50 cursor-pointer",
                        ].join(" ")}
                        style={{
                          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23a8a49c' stroke-width='1.8'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m19 9-7 7-7-7'/%3E%3C/svg%3E")`,
                          backgroundRepeat: "no-repeat",
                          backgroundPosition: "right 14px center",
                          backgroundSize: "16px",
                        }}
                      >
                        {VENUE_TYPES.map((t) => (
                          <option key={t} value={t} className="bg-dark text-cream">
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Available Sports Multi-Select */}
                    <div className="flex flex-col gap-2 mt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold uppercase tracking-wide text-cream/45">
                          Available Sports <span className="text-orange">*</span>
                        </label>
                        <span className="text-[11px] font-bold text-orange">
                          {venue.selectedSports.length} selected
                        </span>
                      </div>

                      {errors.sports && <p className="text-xs text-red-400">{errors.sports}</p>}

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 max-h-[220px] overflow-y-auto pr-1">
                        {availableSports.map((sport) => {
                          const isSelected = venue.selectedSports.includes(sport.id);
                          const icon = SPORT_ICONS[sport.name] || "🏅";

                          return (
                            <button
                              key={sport.id}
                              type="button"
                              onClick={() => toggleSport(sport.id)}
                              className={[
                                "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all duration-150",
                                isSelected
                                  ? "border-orange bg-orange/15 text-cream shadow-[0_0_12px_rgba(201,255,90,0.2)]"
                                  : "border-border bg-dark2/60 text-cream-dim hover:border-orange/40 hover:text-cream",
                              ].join(" ")}
                            >
                              <span className="text-base">{icon}</span>
                              <span className="flex-1 truncate">{sport.name}</span>
                              {isSelected && (
                                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-orange text-[9px] font-bold text-ink">
                                  ✓
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-cream/30">
                        Select all sports supported by courts/pitches at this venue.
                      </p>
                    </div>

                    <div className="flex gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setErrors({});
                          setStep(0);
                        }}
                        className="flex items-center gap-2 rounded-xl border border-border bg-dark2 px-4 py-3 text-sm font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream active:scale-[0.98]"
                      >
                        <ArrowLeft /> Back
                      </button>
                      <PrimaryBtn
                        id="ps-next-1"
                        type="submit"
                        disabled={loading}
                        className="flex-1"
                      >
                        {loading ? (
                          <>
                            <Spinner /> Saving…
                          </>
                        ) : (
                          <>
                            Continue to Location <ArrowRight />
                          </>
                        )}
                      </PrimaryBtn>
                    </div>
                  </form>
                )}

                {/* ── STEP 2: Location & Hours ── */}
                {step === 2 && (
                  <form onSubmit={handleFinalSubmit} noValidate className="flex flex-col gap-4">
                    <SectionLabel icon="📍">Venue Location & Operating Hours</SectionLabel>

                    {/* Quick City Pills */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wide text-cream/45">
                        Select City
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {POPULAR_CITIES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              setLocation((p) => ({ ...p, city: c }));
                              if (errors.city) setErrors((e) => ({ ...e, city: undefined }));
                            }}
                            className={[
                              "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                              location.city === c
                                ? "bg-orange text-ink font-bold shadow-[0_0_10px_rgba(201,255,90,0.3)]"
                                : "border border-border bg-dark2 text-cream-dim hover:text-cream hover:border-orange/40",
                            ].join(" ")}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ps-city"
                          className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                        >
                          City <span className="text-orange">*</span>
                        </label>
                        <input
                          id="ps-city"
                          type="text"
                          placeholder="e.g. Pune"
                          value={location.city}
                          onChange={(e) => {
                            setLocation((p) => ({ ...p, city: e.target.value }));
                            if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
                          }}
                          className={inputCls(errors.city)}
                        />
                        {errors.city && <p className="text-xs text-red-400">{errors.city}</p>}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ps-state"
                          className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                        >
                          State
                        </label>
                        <input
                          id="ps-state"
                          type="text"
                          placeholder="e.g. Maharashtra"
                          value={location.state}
                          onChange={(e) =>
                            setLocation((p) => ({ ...p, state: e.target.value }))
                          }
                          className={inputCls(errors.state)}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="ps-address"
                        className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                      >
                        Full Street Address / Locality <span className="text-orange">*</span>
                      </label>
                      <input
                        id="ps-address"
                        type="text"
                        placeholder="Plot No., Street, Landmark, Area"
                        value={location.address}
                        onChange={(e) => {
                          setLocation((p) => ({ ...p, address: e.target.value }));
                          if (errors.address)
                            setErrors((p) => ({ ...p, address: undefined }));
                        }}
                        className={inputCls(errors.address)}
                      />
                      {errors.address && (
                        <p className="text-xs text-red-400">{errors.address}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ps-open"
                          className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                        >
                          Opens At
                        </label>
                        <input
                          id="ps-open"
                          type="time"
                          value={location.openTime}
                          onChange={(e) =>
                            setLocation((p) => ({ ...p, openTime: e.target.value }))
                          }
                          className={inputCls()}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ps-close"
                          className="text-xs font-semibold uppercase tracking-wide text-cream/45"
                        >
                          Closes At
                        </label>
                        <input
                          id="ps-close"
                          type="time"
                          value={location.closeTime}
                          onChange={(e) =>
                            setLocation((p) => ({ ...p, closeTime: e.target.value }))
                          }
                          className={inputCls()}
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setErrors({});
                          setStep(1);
                        }}
                        className="flex items-center gap-2 rounded-xl border border-border bg-dark2 px-4 py-3 text-sm font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream active:scale-[0.98]"
                      >
                        <ArrowLeft /> Back
                      </button>
                      <PrimaryBtn
                        id="ps-finish"
                        type="submit"
                        disabled={loading}
                        className="flex-1"
                      >
                        {loading ? (
                          <>
                            <Spinner /> Creating Venue…
                          </>
                        ) : (
                          <>Create Venue & Open Dashboard 🚀</>
                        )}
                      </PrimaryBtn>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-cream/20">
            Step {step + 1} of {STEPS.length} · VenueOS Onboarding
          </p>
        </div>
      </div>
    </>
  );
}

// ─── Shared UI Helpers ────────────────────────────────────────────────────────
function SectionLabel({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      <span className="text-base">{icon}</span>
      <p
        className="text-sm font-bold text-cream"
        style={{ fontFamily: "var(--font-syne)" }}
      >
        {children}
      </p>
    </div>
  );
}

function PrimaryBtn({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { className?: string }) {
  return (
    <button
      {...props}
      className={[
        "group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-orange py-3.5 text-sm font-bold text-ink transition-all duration-300 hover-accent-lift active:scale-[0.98] disabled:opacity-60 cursor-pointer shadow-[0_0_20px_rgba(201,255,90,0.35)]",
        className,
      ].join(" ")}
    >
      <span
        className="pointer-events-none absolute inset-0 translate-x-[-100%] bg-white/10 skew-x-[-20deg] transition-transform duration-500 group-hover:translate-x-[200%]"
        aria-hidden
      />
      {children}
    </button>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
    </svg>
  );
}

function ArrowLeft() {
  return (
    <svg
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
    </svg>
  );
}
