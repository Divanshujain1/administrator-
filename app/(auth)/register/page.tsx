"use client";

import Link from "next/link";
import { useState, useCallback } from "react";
import AuthBackground from "@/components/auth/AuthBackground";

// ─── Types ────────────────────────────────────────────────────────────────────
type Step1 = { venueName: string; venueType: string; city: string; state: string; address: string };
type Step2 = { ownerName: string; ownerEmail: string; phone: string; password: string; confirmPassword: string };
type FormErrors = Partial<Record<string, string>>;

const VENUE_TYPES = [
  "Badminton", "Cricket", "Football / Turf", "Basketball",
  "Tennis", "Swimming", "Gym & Fitness", "Multi-Sport", "Other",
];

// ─── Validators ───────────────────────────────────────────────────────────────
function v1(f: Step1): FormErrors {
  const e: FormErrors = {};
  if (!f.venueName.trim()) e.venueName = "Venue name is required";
  if (!f.venueType) e.venueType = "Select a venue type";
  if (!f.city.trim()) e.city = "City is required";
  if (!f.state.trim()) e.state = "State is required";
  if (!f.address.trim()) e.address = "Address is required";
  return e;
}
function v2(f: Step2): FormErrors {
  const e: FormErrors = {};
  if (!f.ownerName.trim()) e.ownerName = "Full name is required";
  if (!f.ownerEmail.trim()) e.ownerEmail = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.ownerEmail)) e.ownerEmail = "Invalid email";
  if (!f.phone.trim()) e.phone = "Phone is required";
  else if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\s+/g, ""))) e.phone = "10-digit Indian mobile";
  if (!f.password) e.password = "Password is required";
  else if (f.password.length < 8) e.password = "Min 8 characters";
  else if (!/(?=.*[A-Z])(?=.*\d)/.test(f.password)) e.password = "Need uppercase + number";
  if (!f.confirmPassword) e.confirmPassword = "Confirm your password";
  else if (f.password !== f.confirmPassword) e.confirmPassword = "Passwords don't match";
  return e;
}

// ─── Shared UI primitives ─────────────────────────────────────────────────────
function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return <label htmlFor={htmlFor} className="text-xs font-semibold uppercase tracking-wide text-cream/45">{children}</label>;
}
function ErrorMsg({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-red-400">{children}</p>;
}
function inputCls(error?: string) {
  return [
    "w-full rounded-xl px-4 py-3 text-sm text-cream border",
    "placeholder-cream/20 outline-none transition-all duration-200 focus:ring-2",
    error
      ? "bg-red-500/5 border-red-500/40 focus:border-red-400 focus:ring-red-500/10"
      : [
          "bg-white/[0.03] border-white/[0.08]",
          "hover:border-orange/30 hover:bg-white/[0.05]",
          "focus:border-orange/50 focus:ring-orange/10 focus:bg-white/[0.05]",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
        ].join(" "),
  ].join(" ");
}
function Field({ id, label, error, className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <input id={id} className={inputCls(error) + " " + className} {...props} />
      {error && <ErrorMsg>{error}</ErrorMsg>}
    </div>
  );
}
function PasswordField({ id, label, show, onToggle, error, className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string; label: string; show: boolean; onToggle: () => void; error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} className={inputCls(error) + " pr-11 " + className} {...props} />
        <button type="button" onClick={onToggle} tabIndex={-1}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/25 transition-colors hover:text-orange"
          aria-label={show ? "Hide" : "Show"}>
          {show ? <EyeOff /> : <EyeOn />}
        </button>
      </div>
      {error && <ErrorMsg>{error}</ErrorMsg>}
    </div>
  );
}
function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
function EyeOn() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  );
}
function EyeOff() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0 1 12 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 0 1 1.563-3.029m5.858.908a3 3 0 1 1 4.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88 6.59 6.59m7.532 7.532 3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0 1 12 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 0 1-4.132 5.411m0 0L21 21" />
    </svg>
  );
}

// ─── Password strength ────────────────────────────────────────────────────────
function PwdStrength({ pwd }: { pwd: string }) {
  if (!pwd) return null;
  let s = 0;
  if (pwd.length >= 8) s++;
  if (/[A-Z]/.test(pwd)) s++;
  if (/\d/.test(pwd)) s++;
  if (/[^A-Za-z0-9]/.test(pwd)) s++;
  const labels = ["Weak", "Fair", "Good", "Strong"];
  const colors = ["bg-red-500", "bg-yellow-500", "bg-blue-400", "bg-green-500"];
  const textColors = ["text-red-400", "text-yellow-400", "text-blue-400", "text-green-400"];
  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={["h-1 flex-1 rounded-full transition-all duration-300", i < s ? colors[s - 1] : "bg-white/10"].join(" ")} />
        ))}
      </div>
      <p className="text-[11px] text-cream/35">
        Strength: <span className={`font-semibold ${textColors[s - 1] ?? ""}`}>{labels[s - 1] ?? ""}</span>
      </p>
    </div>
  );
}

// ─── Step indicator ───────────────────────────────────────────────────────────
function Steps({ current }: { current: number }) {
  return (
    <div className="mb-7 flex items-center gap-2">
      {["Venue Details", "Owner Account"].map((label, idx) => {
        const n = idx + 1;
        const active = n === current;
        const done = n < current;
        return (
          <div key={label} className="flex items-center gap-2">
            {idx > 0 && <div className={["h-px w-6 transition-all duration-500", done ? "bg-orange" : "bg-white/10"].join(" ")} />}
            <div className="flex items-center gap-2">
              <div className={[
                "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-300",
                active ? "bg-orange text-ink shadow-[0_0_14px_rgba(201,255,90,0.5)]"
                  : done ? "bg-orange/20 text-orange"
                    : "border border-white/10 text-cream/25",
              ].join(" ")}>
                {done ? (
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                ) : n}
              </div>
              <span className={["hidden text-xs font-semibold sm:block", active ? "text-cream" : done ? "text-orange/70" : "text-cream/20"].join(" ")}>
                {label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [s1, setS1] = useState<Step1>({ venueName: "", venueType: "", city: "", state: "", address: "" });
  const [s2, setS2] = useState<Step2>({ ownerName: "", ownerEmail: "", phone: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPwd, setShowPwd] = useState(false);
  const [showCfm, setShowCfm] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);

  const ch1 = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setS1((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }));
  }, [errors]);

  const ch2 = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setS2((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }));
  }, [errors]);

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = v1(s1);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setStep(2);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = v2(s2);
    if (!agreed) errs.agreed = "You must agree to continue";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1400));
    setLoading(false);
    window.location.href = "/overview";
  };

  return (
    <>
      {/* ── Full-viewport animated canvas ── */}
      <AuthBackground />

      {/* ── CSS animations ── */}
      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .anim-up   { animation: fadeSlideUp 0.6s cubic-bezier(.22,1,.36,1) both; }
        .anim-d1   { animation-delay: 0.06s; }
        .anim-d2   { animation-delay: 0.14s; }
        .anim-d3   { animation-delay: 0.22s; }
        .anim-d4   { animation-delay: 0.30s; }
      `}</style>

      {/* ── Content layer ── */}
      <div className="relative z-10 grid min-h-screen lg:grid-cols-2">

        {/* ── LEFT: Brand content ── */}
        <div className="hidden flex-col justify-between p-12 xl:p-16 lg:flex">
          <div className="anim-up anim-d1">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange shadow-[0_0_20px_rgba(201,255,90,0.5)]">
                <svg className="h-5 w-5 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
                </svg>
              </div>
              <div>
                <p className="text-xl font-extrabold leading-none tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
                  Venue<span className="text-orange">OS</span>
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-orange/50">PACEE · pacee.in</p>
              </div>
            </div>
          </div>

          <div className="anim-up anim-d2 flex flex-col gap-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-orange/25 bg-orange/8 px-4 py-1.5 backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
              <span className="text-xs font-semibold uppercase tracking-widest text-orange">Sports Venue Platform</span>
            </div>
            <h2 className="text-5xl font-extrabold leading-[1.05] tracking-tight text-cream xl:text-6xl" style={{ fontFamily: "var(--font-syne)" }}>
              Never Play<br />
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(135deg, #c9ff5a 0%, #9ae63a 100%)" }}>
                Alone Again.
              </span>
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-cream/50">
              The complete operating system for sports venues — bookings, facilities,
              calendars, members, events and payments in one dashboard.
            </p>
          </div>

          <div className="anim-up anim-d3">
            <div className="mb-5 h-px bg-gradient-to-r from-orange/40 via-orange/10 to-transparent" />
            <div className="grid grid-cols-3 gap-4">
              {[
                { value: "500+", label: "Venues" },
                { value: "2M+", label: "Bookings" },
                { value: "99.9%", label: "Uptime" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-extrabold text-orange" style={{ fontFamily: "var(--font-syne)" }}>{s.value}</p>
                  <p className="text-xs font-semibold uppercase tracking-widest text-cream/25">{s.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-5 text-xs text-cream/15">© 2025 Pacee Arena Private Limited</p>
          </div>
        </div>

        {/* ── RIGHT: Form content ── */}
        <div className="flex flex-col items-center justify-center overflow-y-auto px-6 py-12 sm:px-12">

          {/* Mobile logo */}
          <div className="mb-8 lg:hidden anim-up anim-d1">
            <p className="text-2xl font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
              Venue<span className="text-orange">OS</span>
            </p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-orange/50">PACEE</p>
          </div>

          <div className="w-full max-w-[440px]">
            {/* Heading */}
            <div className="mb-6 anim-up anim-d1">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange/20 bg-orange/8 px-3 py-1 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-orange">New Venue Registration</span>
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-cream sm:text-[2.6rem]" style={{ fontFamily: "var(--font-syne)" }}>
                Register your{" "}
                <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(135deg, #c9ff5a, #9ae63a)" }}>venue</span>
              </h1>
              <p className="mt-2 text-sm text-cream/40">Set up your PACEE VenueOS account in two quick steps</p>
            </div>

            {/* Step indicator */}
            <Steps current={step} />

            {/* Glass card */}
            <div
              className="anim-up anim-d2 rounded-2xl p-7 sm:p-8"
              style={{
                background: "rgba(12,12,12,0.65)",
                border: "1px solid rgba(255,255,255,0.08)",
                backdropFilter: "blur(32px) saturate(1.2)",
                boxShadow: "0 0 0 1px rgba(201,255,90,0.08), 0 32px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
              }}
            >
              <div className="mb-5 h-px w-full rounded-full" style={{ background: "linear-gradient(90deg, transparent, rgba(201,255,90,0.35), transparent)" }} />

              {/* ── STEP 1 ── */}
              {step === 1 && (
                <form onSubmit={next} noValidate className="flex flex-col gap-4">
                  <SectionLabel icon="🏟️">Venue Details</SectionLabel>

                  <Field id="reg-venueName" label="Venue Name" type="text" name="venueName" placeholder="e.g. Arena Sports Complex" value={s1.venueName} onChange={ch1} error={errors.venueName} />

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reg-venueType">Primary Sport / Type</Label>
                    <select
                      id="reg-venueType"
                      value={s1.venueType}
                      onChange={(e) => { setS1((p) => ({ ...p, venueType: e.target.value })); if (errors.venueType) setErrors((p) => ({ ...p, venueType: undefined })); }}
                      className={[inputCls(errors.venueType), !s1.venueType ? "text-cream/20" : "text-cream", "appearance-none"].join(" ")}
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23a8a49c' stroke-width='1.8'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m19 9-7 7-7-7'/%3E%3C/svg%3E")`,
                        backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center", backgroundSize: "16px",
                      }}
                    >
                      <option value="" disabled style={{ background: "#0c0c0c" }}>Select venue type…</option>
                      {VENUE_TYPES.map((o) => <option key={o} value={o} style={{ background: "#0c0c0c" }}>{o}</option>)}
                    </select>
                    {errors.venueType && <ErrorMsg>{errors.venueType}</ErrorMsg>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field id="reg-city" label="City" type="text" name="city" placeholder="e.g. Pune" value={s1.city} onChange={ch1} error={errors.city} />
                    <Field id="reg-state" label="State" type="text" name="state" placeholder="e.g. MH" value={s1.state} onChange={ch1} error={errors.state} />
                  </div>

                  <Field id="reg-address" label="Full Address" type="text" name="address" placeholder="Street, locality, pin code" value={s1.address} onChange={ch1} error={errors.address} />

                  <PrimaryBtn id="reg-next" type="submit" className="mt-1">
                    Continue to Owner Details <ArrowRight />
                  </PrimaryBtn>
                </form>
              )}

              {/* ── STEP 2 ── */}
              {step === 2 && (
                <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                  <SectionLabel icon="👤">Owner Account</SectionLabel>

                  <Field id="reg-ownerName" label="Full Name" type="text" name="ownerName" autoComplete="name" placeholder="Your full name" value={s2.ownerName} onChange={ch2} error={errors.ownerName} />
                  <Field id="reg-ownerEmail" label="Email Address" type="email" name="ownerEmail" autoComplete="email" placeholder="you@venue.com" value={s2.ownerEmail} onChange={ch2} error={errors.ownerEmail} />
                  <Field id="reg-phone" label="Mobile Number" type="tel" name="phone" autoComplete="tel" placeholder="10-digit Indian mobile" value={s2.phone} onChange={ch2} error={errors.phone} />

                  <div className="flex flex-col gap-1.5">
                    <PasswordField
                      id="reg-password" label="Password"
                      name="password" autoComplete="new-password"
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      value={s2.password} onChange={ch2}
                      show={showPwd} onToggle={() => setShowPwd((v) => !v)}
                      error={errors.password}
                    />
                    <PwdStrength pwd={s2.password} />
                  </div>

                  <PasswordField
                    id="reg-confirm" label="Confirm Password"
                    name="confirmPassword" autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={s2.confirmPassword} onChange={ch2}
                    show={showCfm} onToggle={() => setShowCfm((v) => !v)}
                    error={errors.confirmPassword}
                    className={s2.confirmPassword && s2.confirmPassword === s2.password ? "border-green-500/40 focus:border-green-400" : ""}
                  />

                  {/* Terms */}
                  <div className="flex flex-col gap-1">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <div className="relative mt-0.5 flex-shrink-0">
                        <input
                          id="reg-terms" type="checkbox" checked={agreed}
                          onChange={(e) => { setAgreed(e.target.checked); if (errors.agreed) setErrors((p) => ({ ...p, agreed: undefined })); }}
                          className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-white/10 bg-white/[0.03] transition-all checked:border-orange checked:bg-orange focus:outline-none focus:ring-2 focus:ring-orange/30"
                        />
                        <svg className="pointer-events-none absolute inset-0 m-auto hidden h-2.5 w-2.5 text-ink peer-checked:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                      </div>
                      <span className="text-xs leading-relaxed text-cream/40">
                        I agree to PACEE&apos;s{" "}
                        <Link href="/terms" className="text-orange hover:underline">Terms of Service</Link>
                        {" "}and{" "}
                        <Link href="/privacy" className="text-orange hover:underline">Privacy Policy</Link>
                      </span>
                    </label>
                    {errors.agreed && <ErrorMsg>{errors.agreed}</ErrorMsg>}
                  </div>

                  <div className="flex gap-3 pt-1">
                    <button id="reg-back" type="button" onClick={() => { setErrors({}); setStep(1); }}
                      className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-cream/40 transition-all hover:border-white/20 hover:text-cream active:scale-[0.98]">
                      <ArrowLeft /> Back
                    </button>
                    <PrimaryBtn id="reg-submit" type="submit" disabled={loading} className="flex-1">
                      {loading ? <><Spinner />Creating…</> : <>Create Account <ArrowRight /></>}
                    </PrimaryBtn>
                  </div>
                </form>
              )}
            </div>

            {/* Trust strip */}
            <div className="anim-up anim-d3 mt-6 flex items-center justify-center gap-4">
              {["500+ Venues", "2M+ Bookings", "99.9% Uptime"].map((t, i) => (
                <div key={t} className="flex items-center gap-4">
                  {i > 0 && <div className="h-3 w-px bg-white/10" />}
                  <span className="text-[11px] font-semibold text-cream/25">{t}</span>
                </div>
              ))}
            </div>

            <p className="anim-up anim-d4 mt-5 text-center text-sm text-cream/35">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-orange hover:underline underline-offset-2">Sign in →</Link>
            </p>
            <p className="mt-2 text-center text-xs text-cream/15">Step {step} of 2</p>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Tiny helpers ─────────────────────────────────────────────────────────────
function SectionLabel({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      <span className="text-base">{icon}</span>
      <p className="text-sm font-semibold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{children}</p>
    </div>
  );
}
function PrimaryBtn({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { className?: string }) {
  return (
    <button
      {...props}
      className={[
        "group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl py-3.5 text-sm font-bold text-ink transition-all duration-300 active:scale-[0.98] disabled:opacity-60 hover:shadow-[0_0_32px_rgba(201,255,90,0.5)]",
        className,
      ].join(" ")}
      style={{ background: "linear-gradient(135deg, #c9ff5a 0%, #b8f24a 100%)" }}
    >
      <span className="pointer-events-none absolute inset-0 translate-x-[-100%] bg-white/10 skew-x-[-20deg] transition-transform duration-500 group-hover:translate-x-[200%]" aria-hidden />
      {children}
    </button>
  );
}
function ArrowRight() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
    </svg>
  );
}
function ArrowLeft() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
    </svg>
  );
}
