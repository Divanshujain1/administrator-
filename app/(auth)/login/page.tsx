"use client";

import Link from "next/link";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { syncUserWithBackend, lookupEmailByPhone } from "@/lib/api/auth";
import AuthBackground from "@/components/auth/AuthBackground";

// ─── helpers ─────────────────────────────────────────────────────────────────
function isEmail(val: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}
function isPhone(val: string) {
  return /^[6-9]\d{9}$/.test(val.replace(/\s+/g, ""));
}

type FormErrors = { identifier?: string; password?: string; global?: string };

function validate(id: string, password: string): FormErrors {
  const e: FormErrors = {};
  if (!id.trim()) {
    e.identifier = "Email or mobile number is required";
  } else if (!isEmail(id) && !isPhone(id.replace(/\s+/g, ""))) {
    e.identifier = "Enter a valid email or 10-digit mobile number";
  }
  if (!password) e.password = "Password is required";
  else if (password.length < 6) e.password = "Minimum 6 characters";
  return e;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  const clearError = useCallback((field: keyof FormErrors) => {
    setErrors((p) => ({ ...p, [field]: undefined }));
  }, []);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrors({});
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const { user, isNewUser, hasVenue } = await syncUserWithBackend(idToken, {
        provider: "google",
        displayName: cred.user.displayName ?? undefined,
        photoURL: cred.user.photoURL ?? undefined,
        email: cred.user.email ?? undefined,
      });
      if (isNewUser || !hasVenue || user.onboardingStep < 9) {
        router.push("/profile-setup");
      } else {
        router.push("/overview");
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
    const errs = validate(identifier, password);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setErrors({});

    try {
      let email = identifier.trim();

      // If user entered a phone number, look up their email from backend
      if (isPhone(email.replace(/\s+/g, ""))) {
        const phone = email.replace(/\s+/g, "");
        const result = await lookupEmailByPhone(phone);
        email = result.email;
      }

      // Sign in via Firebase
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await cred.user.getIdToken();

      // Sync with backend DB
      const { user, isNewUser, hasVenue } = await syncUserWithBackend(idToken, {
        provider: "email",
      });

      // Route based on onboarding progress & venue status
      if (isNewUser || !hasVenue || user.onboardingStep < 9) {
        router.push("/profile-setup");
      } else {
        router.push("/overview");
      }

    } catch (err: unknown) {
      const msg = (err as Error).message || "";
      if (
        msg.includes("invalid-credential") ||
        msg.includes("user-not-found") ||
        msg.includes("wrong-password") ||
        msg.includes("INVALID_LOGIN_CREDENTIALS")
      ) {
        setErrors({ global: "Incorrect email or password. Please try again." });
      } else if (msg.includes("too-many-requests")) {
        setErrors({ global: "Too many failed attempts. Please wait and try again." });
      } else if (msg.includes("No account found")) {
        setErrors({ identifier: msg });
      } else {
        setErrors({ global: msg || "Sign in failed. Please try again." });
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
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange shadow-[0_0_20px_rgba(201,255,90,0.5)]">
                <svg className="h-5 w-5 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
                </svg>
              </div>
              <div>
                <p className="text-xl font-extrabold leading-none tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
                  Venue<span className="text-orange">OS</span>
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-cream-dim">
                  Sports Facility Platform
                </p>
              </div>
            </div>
          </div>

          <div className="anim-up anim-d2 flex flex-col gap-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-orange/25 bg-orange/8 px-4 py-1.5 backdrop-blur-md">
            </div>
            <h2 className="text-5xl font-extrabold leading-[1.05] tracking-tight text-cream xl:text-6xl" style={{ fontFamily: "var(--font-syne)" }}>
              Never Play<br />
              <span className="accent-gradient-text">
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
            <p className="mt-5 text-xs text-cream/15">© 2025 VenueOS Technologies Inc.</p>
          </div>
        </div>

        {/* ── RIGHT: Form ── */}
        <div className="flex flex-col items-center justify-center px-6 py-12 sm:px-12">
          {/* Mobile logo */}
          <div className="mb-10 lg:hidden anim-up anim-d1">
            <p className="text-2xl font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
              Venue<span className="text-orange">OS</span>
            </p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-orange/50">Sports Facility OS</p>
          </div>

          <div className="w-full max-w-[420px]">
            {/* Heading */}
            <div className="mb-8 anim-up anim-d1">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange/20 bg-orange/8 px-3 py-1 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-orange">Venue Operating System</span>
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-cream sm:text-[2.6rem]" style={{ fontFamily: "var(--font-syne)" }}>
                Welcome{" "}
                <span className="accent-gradient-text">back</span>
              </h1>
              <p className="mt-2 text-sm text-cream/40">Sign in with your email or mobile number</p>
            </div>

            {/* Glass card */}
            <div className="auth-glass-card anim-up anim-d2 rounded-2xl p-8">
              <div className="mb-6 h-px w-full rounded-full bg-gradient-to-r from-transparent via-orange/40 to-transparent" />

              {/* Google Sign-In */}
              <button
                id="login-google"
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="group mb-5 flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-semibold text-cream transition-all duration-200 hover:border-white/20 hover:bg-white/10 active:scale-[0.98] disabled:opacity-60"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              {/* Divider */}
              <div className="mb-5 flex items-center gap-3">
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

              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
                {/* Email or Phone */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-identifier" className="text-xs font-semibold uppercase tracking-wide text-cream/45">
                    Email or Mobile Number
                  </label>
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="you@venue.com or 9876543210"
                    value={identifier}
                    onChange={(e) => { setIdentifier(e.target.value); clearError("identifier"); }}
                    className={inputClass(errors.identifier)}
                  />
                  {errors.identifier && <p className="text-xs text-red-400">{errors.identifier}</p>}
                </div>

                {/* Password */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="text-xs font-semibold uppercase tracking-wide text-cream/45">
                      Password
                    </label>
                    <Link href="/forgot-password" className="text-xs text-cream/30 transition-colors hover:text-orange" tabIndex={-1}>
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPwd ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); clearError("password"); }}
                      className={inputClass(errors.password) + " pr-11"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      tabIndex={-1}
                      aria-label={showPwd ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/25 transition-colors hover:text-orange"
                    >
                      {showPwd ? <EyeOff /> : <EyeOn />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
                </div>

                <button
                  id="login-submit"
                  type="submit"
                  disabled={loading}
                  className="group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-orange py-3.5 text-sm font-bold text-ink transition-all duration-300 hover-accent-lift active:scale-[0.98] disabled:opacity-60"
                >
                  <span className="pointer-events-none absolute inset-0 translate-x-[-100%] bg-white/10 skew-x-[-20deg] transition-transform duration-500 group-hover:translate-x-[200%]" aria-hidden />
                  {loading ? <><Spinner /> Signing in…</> : "Sign in to VenueOS"}
                </button>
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
              New to VenueOS?{" "}
              <Link href="/register" className="font-semibold text-orange underline-offset-2 hover:underline">Create your account →</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── UI primitives ────────────────────────────────────────────────────────────
function inputClass(error?: string) {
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
