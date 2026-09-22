"use client";

import Link from "next/link";
import { useState, useCallback } from "react";
import AuthBackground from "@/components/auth/AuthBackground";

type LoginForm = { email: string; password: string };
type FormErrors = Partial<Record<keyof LoginForm, string>>;

function validate(f: LoginForm): FormErrors {
  const e: FormErrors = {};
  if (!f.email.trim()) e.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Enter a valid email";
  if (!f.password) e.password = "Password is required";
  else if (f.password.length < 6) e.password = "Minimum 6 characters";
  return e;
}

export default function LoginPage() {
  const [form, setForm] = useState<LoginForm>({ email: "", password: "" });
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setForm((p) => ({ ...p, [name]: value }));
      if (errors[name as keyof LoginForm])
        setErrors((p) => ({ ...p, [name]: undefined }));
    },
    [errors]
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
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

        {/* ── LEFT: Brand content (overlay on canvas) ── */}
        <div className="hidden flex-col justify-between p-12 xl:p-16 lg:flex">
          {/* Top — Logo */}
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
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-orange/50">
                  PACEE · pacee.in
                </p>
              </div>
            </div>
          </div>

          {/* Middle — Hero tagline */}
          <div className="anim-up anim-d2 flex flex-col gap-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-orange/25 bg-orange/8 px-4 py-1.5 backdrop-blur-md">
              {/* <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" /> */}
              {/* <span className="text-xs font-semibold uppercase tracking-widest text-orange">Sports Venue Platform</span> */}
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

          {/* Bottom — Stats */}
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

        {/* ── RIGHT: Form content (overlay on same canvas) ── */}
        <div className="flex flex-col items-center justify-center px-6 py-12 sm:px-12">

          {/* Mobile logo */}
          <div className="mb-10 lg:hidden anim-up anim-d1">
            <p className="text-2xl font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
              Venue<span className="text-orange">OS</span>
            </p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-orange/50">PACEE</p>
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
                <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(135deg, #c9ff5a, #9ae63a)" }}>back</span>
              </h1>
              <p className="mt-2 text-sm text-cream/40">Sign in to manage your venue on PACEE</p>
            </div>

            {/* Glass card */}
            <div
              className="anim-up anim-d2 rounded-2xl p-8"
              style={{
                background: "rgba(12,12,12,0.65)",
                border: "1px solid rgba(255,255,255,0.08)",
                backdropFilter: "blur(32px) saturate(1.2)",
                boxShadow: "0 0 0 1px rgba(201,255,90,0.08), 0 32px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
              }}
            >
              <div className="mb-6 h-px w-full rounded-full" style={{ background: "linear-gradient(90deg, transparent, rgba(201,255,90,0.35), transparent)" }} />

              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
                <Field id="login-email" label="Email address" type="email" name="email" placeholder="you@venue.com" autoComplete="email" value={form.email} onChange={onChange} error={errors.email} />

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password">Password</Label>
                    <Link href="/forgot-password" className="text-xs text-cream/30 transition-colors hover:text-orange" tabIndex={-1}>Forgot password?</Link>
                  </div>
                  <PasswordInput id="login-password" name="password" placeholder="••••••••" autoComplete="current-password" value={form.password} onChange={onChange} show={showPwd} onToggle={() => setShowPwd((v) => !v)} error={errors.password} />
                  {errors.password && <ErrorMsg>{errors.password}</ErrorMsg>}
                </div>

                <button
                  id="login-submit" type="submit" disabled={loading}
                  className="group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl py-3.5 text-sm font-bold text-ink transition-all duration-300 active:scale-[0.98] disabled:opacity-60 hover:shadow-[0_0_32px_rgba(201,255,90,0.5)]"
                  style={{ background: "linear-gradient(135deg, #c9ff5a 0%, #b8f24a 100%)" }}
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
              New to PACEE?{" "}
              <Link href="/register" className="font-semibold text-orange underline-offset-2 hover:underline">Create your venue account →</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Shared UI primitives ─────────────────────────────────────────────────────

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return <label htmlFor={htmlFor} className="text-xs font-semibold uppercase tracking-wide text-cream/45">{children}</label>;
}
function ErrorMsg({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-red-400">{children}</p>;
}

function inputClass(error?: string) {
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
      <input id={id} className={inputClass(error) + " " + className} {...props} />
      {error && <ErrorMsg>{error}</ErrorMsg>}
    </div>
  );
}

function PasswordInput({ id, show, onToggle, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; show: boolean; onToggle: () => void; error?: string }) {
  return (
    <div className="relative">
      <input id={id} type={show ? "text" : "password"} className={inputClass(error) + " pr-11"} {...props} />
      <button type="button" onClick={onToggle} tabIndex={-1} aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/25 transition-colors hover:text-orange">
        {show ? <EyeOff /> : <EyeOn />}
      </button>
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
