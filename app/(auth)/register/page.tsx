"use client";

import Link from "next/link";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { syncUserWithBackend } from "@/lib/api/auth";
import AuthBackground from "@/components/auth/AuthBackground";

// ─── Types ────────────────────────────────────────────────────────────────────
type Form = { email: string; password: string; confirmPassword: string };
type FormErrors = Partial<Record<keyof Form | "global", string>>;

// ─── Validator ────────────────────────────────────────────────────────────────
function validate(f: Form): FormErrors {
  const e: FormErrors = {};
  if (!f.email.trim()) e.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Enter a valid email address";

  if (!f.password) e.password = "Password is required";
  else {
    if (f.password.length < 8) e.password = "Minimum 8 characters";
    else if (!/[A-Z]/.test(f.password)) e.password = "Must include at least 1 uppercase letter";
    else if (!/\d/.test(f.password)) e.password = "Must include at least 1 number";
    else if (!/[^A-Za-z0-9]/.test(f.password)) e.password = "Must include at least 1 special character";
  }

  if (!f.confirmPassword) e.confirmPassword = "Please confirm your password";
  else if (f.password !== f.confirmPassword) e.confirmPassword = "Passwords don't match";

  return e;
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

// ─── Password requirements checklist ─────────────────────────────────────────
function PwdRequirements({ pwd }: { pwd: string }) {
  const rules = [
    { label: "At least 8 characters", ok: pwd.length >= 8 },
    { label: "1 uppercase letter", ok: /[A-Z]/.test(pwd) },
    { label: "1 number", ok: /\d/.test(pwd) },
    { label: "1 special character (!@#$...)", ok: /[^A-Za-z0-9]/.test(pwd) },
  ];
  return (
    <ul className="flex flex-col gap-1 mt-1">
      {rules.map((r) => (
        <li key={r.label} className={["flex items-center gap-2 text-[11px] transition-colors", r.ok ? "text-green-400" : "text-cream/25"].join(" ")}>
          <span className={["flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold", r.ok ? "bg-green-500/20 text-green-400" : "bg-white/5 text-cream/20"].join(" ")}>
            {r.ok ? "✓" : "•"}
          </span>
          {r.label}
        </li>
      ))}
    </ul>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState<Form>({ email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPwd, setShowPwd] = useState(false);
  const [showCfm, setShowCfm] = useState(false);
  const [loading, setLoading] = useState(false);

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setForm((p) => ({ ...p, [name]: value }));
      if (errors[name as keyof FormErrors]) {
        setErrors((p) => ({ ...p, [name]: undefined }));
      }
    },
    [errors]
  );

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrors({});
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const { user, isNewUser, hasVenue, venues } = await syncUserWithBackend(idToken, {
        provider: "google",
        displayName: cred.user.displayName ?? undefined,
        photoURL: cred.user.photoURL ?? undefined,
        email: cred.user.email ?? undefined,
      });
      if (hasVenue || (venues && venues.length > 0) || (!isNewUser && user.onboardingStep >= 9)) {
        router.push("/overview");
      } else {
        router.push("/profile-setup");
      }

    } catch (err: unknown) {
      const msg = (err as Error).message || "";
      if (msg.includes("popup-closed-by-user") || msg.includes("cancelled-popup-request")) {
        // user dismissed — no error needed
      } else {
        setErrors({ global: msg || "Google sign-in failed. Please try again." });
      }
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setErrors({});

    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password);
      const idToken = await cred.user.getIdToken();

      // Sync with backend — marks as new user, onboardingStep = 0
      await syncUserWithBackend(idToken, { provider: "email" });

      // Go to profile setup
      router.push("/profile-setup");
    } catch (err: unknown) {
      const msg = (err as Error).message || "";
      if (msg.includes("email-already-in-use")) {
        setErrors({ email: "An account with this email already exists. Try signing in." });
      } else if (msg.includes("invalid-email")) {
        setErrors({ email: "That doesn't look like a valid email." });
      } else if (msg.includes("weak-password")) {
        setErrors({ password: "Password is too weak. Please follow the requirements below." });
      } else {
        setErrors({ global: msg || "Registration failed. Please try again." });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthBackground />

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

      <div className="relative z-10 grid min-h-screen lg:grid-cols-2">

        {/* ── LEFT: Brand panel ── */}
        <div className="hidden flex-col justify-between p-12 xl:p-16 lg:flex">
          <div className="anim-up anim-d1">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange shadow-[0_0_20px_var(--orange-dim)]">
                <span className="text-sm font-black text-ink">V</span>
              </div>
              <div>
                <p className="text-xl font-extrabold leading-none tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
                  Venue<span className="text-orange">OS</span>
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-cream-dim">Sports Facility Platform</p>
              </div>
            </div>
          </div>

          <div className="anim-up anim-d2 flex flex-col gap-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-orange/25 bg-orange/8 px-4 py-1.5 backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
              <span className="text-xs font-semibold uppercase tracking-widest text-orange">New Venue Registration</span>
            </div>
            <h2 className="text-5xl font-extrabold leading-[1.05] tracking-tight text-cream xl:text-6xl" style={{ fontFamily: "var(--font-syne)" }}>
              Start Managing<br />
              <span className="accent-gradient-text">Your Venue.</span>
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-cream/50">
              Create your account in seconds — then set up your venue profile,
              add facilities, and start taking bookings.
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
            <p className="mt-5 text-xs text-cream/15">© 2025 VenueOS Technologies Inc.</p>
          </div>
        </div>

        {/* ── RIGHT: Form ── */}
        <div className="flex flex-col items-center justify-center overflow-y-auto px-6 py-12 sm:px-12">
          {/* Mobile logo */}
          <div className="mb-8 lg:hidden anim-up anim-d1">
            <p className="text-2xl font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
              Venue<span className="text-orange">OS</span>
            </p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-orange/50">Sports Facility OS</p>
          </div>

          <div className="w-full max-w-[440px]">
            {/* Heading */}
            <div className="mb-6 anim-up anim-d1">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange/20 bg-orange/8 px-3 py-1 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-orange">Create Account</span>
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-cream sm:text-[2.6rem]" style={{ fontFamily: "var(--font-syne)" }}>
                Create your{" "}
                <span className="accent-gradient-text">account</span>
              </h1>
              <p className="mt-2 text-sm text-cream/40">Enter your email and a strong password to get started</p>
            </div>

            {/* Glass card */}
            <div className="auth-glass-card anim-up anim-d2 rounded-2xl p-7 sm:p-8">
              <div className="mb-5 h-px w-full rounded-full bg-gradient-to-r from-transparent via-orange/40 to-transparent" />

              {/* Google Sign-In */}
              <button
                id="reg-google"
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="group mb-5 flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-semibold text-cream transition-all duration-200 hover:border-white/20 hover:bg-white/10 active:scale-[0.98] disabled:opacity-60"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              {/* Divider */}
              <div className="mb-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/8" />
                <span className="text-[11px] font-semibold uppercase tracking-widest text-cream/25">or</span>
                <div className="h-px flex-1 bg-white/8" />
              </div>

              {/* Global error */}
              {errors.global && (
                <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/8 px-4 py-3 text-sm text-red-400">
                  {errors.global}
                </div>
              )}

              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-email" className="text-xs font-semibold uppercase tracking-wide text-cream/45">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@venue.com"
                    value={form.email}
                    onChange={onChange}
                    className={inputCls(errors.email)}
                  />
                  {errors.email && <p className="text-xs text-red-400">{errors.email}</p>}
                </div>

                {/* Password */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-password" className="text-xs font-semibold uppercase tracking-wide text-cream/45">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPwd ? "text" : "password"}
                      name="password"
                      autoComplete="new-password"
                      placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol"
                      value={form.password}
                      onChange={onChange}
                      className={inputCls(errors.password) + " pr-11"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      tabIndex={-1}
                      aria-label={showPwd ? "Hide" : "Show"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/25 transition-colors hover:text-orange"
                    >
                      {showPwd ? <EyeOff /> : <EyeOn />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
                  {form.password && <PwdStrength pwd={form.password} />}
                  {form.password && <PwdRequirements pwd={form.password} />}
                </div>

                {/* Confirm password */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-confirm" className="text-xs font-semibold uppercase tracking-wide text-cream/45">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm"
                      type={showCfm ? "text" : "password"}
                      name="confirmPassword"
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={form.confirmPassword}
                      onChange={onChange}
                      className={inputCls(errors.confirmPassword) + " pr-11" + (
                        form.confirmPassword && form.confirmPassword === form.password
                          ? " border-green-500/40 focus:border-green-400"
                          : ""
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCfm((v) => !v)}
                      tabIndex={-1}
                      aria-label={showCfm ? "Hide" : "Show"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/25 transition-colors hover:text-orange"
                    >
                      {showCfm ? <EyeOff /> : <EyeOn />}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="text-xs text-red-400">{errors.confirmPassword}</p>}
                  {form.confirmPassword && form.confirmPassword === form.password && (
                    <p className="text-xs text-green-400">✓ Passwords match</p>
                  )}
                </div>

                {/* Submit */}
                <button
                  id="reg-submit"
                  type="submit"
                  disabled={loading}
                  className="group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-orange py-3.5 text-sm font-bold text-ink transition-all duration-300 hover-accent-lift active:scale-[0.98] disabled:opacity-60"
                >
                  <span className="pointer-events-none absolute inset-0 translate-x-[-100%] bg-white/10 skew-x-[-20deg] transition-transform duration-500 group-hover:translate-x-[200%]" aria-hidden />
                  {loading ? <><Spinner /> Creating account…</> : <>Create Account <ArrowRight /></>}
                </button>

                <p className="text-center text-[11px] text-cream/25">
                  You&apos;ll set up your venue details on the next step
                </p>
              </form>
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
          </div>
        </div>
      </div>
    </>
  );
}

// ─── UI primitives ────────────────────────────────────────────────────────────
function inputCls(error?: string) {
  return [
    "w-full rounded-xl px-4 py-3 text-sm text-cream border",
    "placeholder-cream/20 outline-none transition-all duration-200 focus:ring-2",
    error
      ? "bg-red-500/5 border-red-500/40 focus:border-red-400 focus:ring-red-500/10"
      : ["auth-field", "hover:border-orange/40", "focus:border-orange focus:ring-orange/20"].join(" "),
  ].join(" ");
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
function ArrowRight() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
    </svg>
  );
}
function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}
