"use client";

import Link from "next/link";
import { useState } from "react";
import AuthBackground from "@/components/auth/AuthBackground";
import NavbarThemeToggle from "@/components/shell/NavbarThemeToggle";

const SPORTS_CATEGORIES = [
  { icon: "🏸", name: "Badminton", courts: "1,200+ Courts", badge: "Highest Utilization" },
  { icon: "⚽", name: "Football / Turf", courts: "480+ Turfs", badge: "High Weekend Yield" },
  { icon: "🏏", name: "Box Cricket", courts: "650+ Arenas", badge: "Fastest Growing" },
  { icon: "🎾", name: "Tennis & Padel", courts: "320+ Courts", badge: "Premium Hourly" },
  { icon: "🏀", name: "Basketball", courts: "190+ Courts", badge: "Multi-court Sync" },
  { icon: "🏊‍♂️", name: "Swimming & Gym", courts: "210+ Facilities", badge: "Membership Heavy" },
];

const FEATURES = [
  {
    icon: "▦",
    badge: "Operations",
    title: "Real-Time Court & Slot Engine",
    desc: "Eliminate double bookings instantly. Drag-and-drop slots, lock maintenance downtime, and sync online member app reservations with on-ground walk-ins in real time.",
  },
  {
    icon: "₹",
    badge: "Finance",
    title: "Instant Split-Pay & Settlements",
    desc: "Generate front-desk UPI QRs, let players split court fees automatically among friends, and receive automated T+1 settlements with GST-compliant tax invoices.",
  },
  {
    icon: "⚽",
    badge: "Community Engine",
    title: "Open Matchmaking Hub",
    desc: "Turn idle morning and afternoon slots into revenue. Host open matches across your local player community to automatically fill vacant turf inventory.",
  },
  {
    icon: "◇",
    badge: "CRM & Retention",
    title: "Memberships & Passbooks",
    desc: "Sell prepaid court hours, recurring monthly packages, coaching academy batches, and track player loyalty with automated WhatsApp reminders.",
  },
  {
    icon: "♟",
    badge: "Team & Security",
    title: "Staff Roles & Shift Control",
    desc: "Granular permissions for front-desk operators, managers, and coaches with tamper-proof audit trails for every cash transaction and slot adjustment.",
  },
  {
    icon: "▥",
    badge: "Intelligence",
    title: "Occupancy & Revenue Analytics",
    desc: "Understand peak vs off-peak utilization, player churn rates, court yield per hour, and export one-click financial audit sheets for your accounting team.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "VenueOS cut our front-desk phone calls by 70%. The real-time calendar and instant WhatsApp slot confirmations made our 6-court badminton facility completely hassle-free.",
    author: "Rajesh Kulkarni",
    role: "Founder, SmashZone Badminton Arena",
    location: "Pune",
    rating: 5,
    sport: "Badminton",
  },
  {
    quote:
      "The Open Matches feature is a game-changer. We used to have zero bookings on weekday afternoons. Now our 7-a-side football turf is 85% occupied even on Tuesday 3 PM.",
    author: "Farhan Ansari",
    role: "Operations Director, KickOff Sports Hub",
    location: "Mumbai",
    rating: 5,
    sport: "Football Turf",
  },
  {
    quote:
      "Split-billing and automated UPI settlements save our staff hours of daily cash reconciliation. VenueOS is by far the most reliable platform we have tested.",
    author: "Vikram Singhania",
    role: "Managing Director, Apex Sports Complex",
    location: "Bengaluru",
    rating: 5,
    sport: "Multi-Sport Club",
  },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<"calendar" | "match" | "revenue">("calendar");

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-black text-cream selection:bg-orange selection:text-ink transition-colors duration-200">
      {/* ── Dynamic Ambient Background ── */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-40">
        <AuthBackground />
      </div>

      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-0 z-50 border-b border-border/70 bg-black/80 backdrop-blur-xl transition-colors duration-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange shadow-[0_0_22px_var(--orange-dim)] transition-transform group-hover:scale-105">
              <span className="text-base font-black tracking-tighter text-ink">V</span>
            </div>
            <div>
              <p
                className="text-xl font-extrabold leading-none tracking-tight text-cream"
                style={{ fontFamily: "var(--font-syne)" }}
              >
                Venue<span className="text-orange">OS</span>
              </p>
              <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-cream-dim">
                Sports Facility Platform
              </p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden items-center gap-7 lg:flex text-sm font-medium text-cream-dim">
            <a href="#features" className="transition-colors hover:text-cream hover:text-orange">
              Features
            </a>
            <a href="#demo" className="transition-colors hover:text-cream hover:text-orange">
              Interactive Demo
            </a>
            <a href="#sports" className="transition-colors hover:text-cream hover:text-orange">
              Sports
            </a>
            <a href="#testimonials" className="transition-colors hover:text-cream hover:text-orange">
              Testimonials
            </a>
            <Link
              href="/overview"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-dark2/60 px-3 py-1 text-xs font-semibold text-cream transition-colors hover:border-orange/50 hover:text-orange"
            >
              <span className="h-2 w-2 rounded-full bg-orange animate-ping" />
              Live Dashboard
            </Link>
          </nav>

          {/* Controls: Theme Toggle & CTAs */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Navbar Theme Switcher */}
            <NavbarThemeToggle />

            <Link
              href="/login"
              id="landing-login-btn"
              className="hidden sm:inline-flex rounded-xl border border-border bg-dark2/60 px-3.5 py-2 text-xs font-semibold text-cream transition-all hover:border-orange/40 hover:bg-dark2 hover:text-orange"
            >
              Sign In
            </Link>

            <Link
              href="/register"
              id="landing-register-btn"
              className="group relative overflow-hidden rounded-xl bg-orange px-4 py-2 text-xs font-bold text-ink shadow-[0_0_20px_var(--orange-dim)] transition-all hover-accent-lift"
            >
              <span className="relative z-10 flex items-center gap-1">
                Register Venue
                <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Hero Section ── */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pt-14 pb-20 text-center sm:px-6 lg:pt-20">
        {/* Pill Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-dark2/70 px-4 py-1.5 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-orange animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-orange">
            VenueOS 2.0 · Next-Gen Sports Operating System
          </span>
        </div>

        {/* Hero Title */}
        <h1
          className="mx-auto mt-6 max-w-5xl text-4xl font-extrabold tracking-tight text-cream sm:text-6xl lg:text-7xl leading-[1.08]"
          style={{ fontFamily: "var(--font-syne)" }}
        >
          Never Play Alone Again. <br />
          <span className="bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-300 bg-clip-text text-transparent">
            The Complete Operating System
          </span>{" "}
          For Sports Venues.
        </h1>

        {/* Hero Subtitle */}
        <p className="mx-auto mt-6 max-w-2xl text-base text-cream-dim sm:text-lg leading-relaxed">
          Manage real-time court availability, split-payments, recurring memberships, community open matches,
          and daily operations across your turfs and courts — all in one synchronized workspace.
        </p>

        {/* Hero CTA Action Strip */}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
          <Link
            href="/register"
            className="flex items-center gap-2 rounded-xl bg-orange px-6 py-3.5 text-sm font-bold text-ink shadow-[0_0_28px_var(--orange-dim)] transition-all hover-accent-lift"
          >
            Start Free Venue Trial
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
            </svg>
          </Link>

          <Link
            href="/login"
            className="flex items-center gap-2 rounded-xl border border-border bg-dark/80 px-6 py-3.5 text-sm font-semibold text-cream backdrop-blur-md transition-all hover:border-orange/50 hover:bg-dark2 hover:text-orange"
          >
            <svg className="h-4 w-4 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l3 3m0 0-3 3m3-3H2.25" />
            </svg>
            Sign In to Console
          </Link>

          <Link
            href="/overview"
            className="flex items-center gap-2 rounded-xl border border-border bg-dark2/60 px-5 py-3.5 text-sm font-semibold text-cream transition-all hover:border-orange/50 hover:text-orange"
          >
            <span className="h-2 w-2 rounded-full bg-orange animate-pulse" />
            Live Dashboard Demo
          </Link>
        </div>

        {/* Social Proof Stats Banner */}
        <div className="mt-14 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-dark/70 p-6 backdrop-blur-xl sm:grid-cols-4">
          <div className="flex flex-col items-center">
            <p className="text-3xl font-extrabold text-orange" style={{ fontFamily: "var(--font-syne)" }}>
              500+
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-cream-dim">
              Partner Venues
            </p>
          </div>
          <div className="flex flex-col items-center">
            <p className="text-3xl font-extrabold text-cream" style={{ fontFamily: "var(--font-syne)" }}>
              2.4M+
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-cream-dim">
              Bookings Handled
            </p>
          </div>
          <div className="flex flex-col items-center">
            <p className="text-3xl font-extrabold text-orange" style={{ fontFamily: "var(--font-syne)" }}>
              ₹45 Cr+
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-cream-dim">
              Volume Reconciled
            </p>
          </div>
          <div className="flex flex-col items-center">
            <p className="text-3xl font-extrabold text-cream" style={{ fontFamily: "var(--font-syne)" }}>
              99.98%
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-cream-dim">
              Platform Uptime
            </p>
          </div>
        </div>
      </section>

      {/* ── Interactive Live Preview Section ── */}
      <section id="demo" className="relative z-10 border-y border-border bg-dark/40 py-20 px-5 backdrop-blur-lg sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange">
                Live Interactive Preview
              </span>
              <h2
                className="mt-2 text-3xl font-extrabold text-cream sm:text-4xl"
                style={{ fontFamily: "var(--font-syne)" }}
              >
                Built for High-Velocity Sports Venues
              </h2>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-dark2/80 p-1.5">
              <button
                type="button"
                onClick={() => setActiveTab("calendar")}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  activeTab === "calendar"
                    ? "bg-orange text-ink shadow-md"
                    : "text-cream-dim hover:text-cream"
                }`}
              >
                📅 Court Schedule
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("match")}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  activeTab === "match"
                    ? "bg-orange text-ink shadow-md"
                    : "text-cream-dim hover:text-cream"
                }`}
              >
                ⚽ Open Matches
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("revenue")}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  activeTab === "revenue"
                    ? "bg-orange text-ink shadow-md"
                    : "text-cream-dim hover:text-cream"
                }`}
              >
                📊 Financials
              </button>
            </div>
          </div>

          {/* Live Mock Screen */}
          <div className="overflow-hidden rounded-2xl border border-border bg-dark shadow-2xl">
            {/* Window Top Bar */}
            <div className="flex items-center justify-between border-b border-border bg-dark2/70 px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-red-500/70" />
                <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
                <span className="h-3 w-3 rounded-full bg-green-500/70" />
                <span className="ml-3 text-xs font-mono text-cream-dim">https://venueos.app/overview</span>
              </div>
              <Link href="/overview" className="text-xs font-bold text-orange hover:underline">
                Open Full Screen Dashboard ↗
              </Link>
            </div>

            {/* Tab Body */}
            <div className="p-6 lg:p-8">
              {activeTab === "calendar" && (
                <div className="grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-cream">Court 1 & 2 · Badminton Wooden Pro</p>
                      <p className="text-xs text-cream-dim">Today: 24 of 28 slots booked (85% occupancy)</p>
                    </div>
                    <span className="rounded-full bg-orange/15 px-3 py-1 text-xs font-bold text-orange border border-orange/30">
                      ● Live Real-Time Sync
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                    {[
                      { time: "06:00 - 07:00 AM", user: "Vikram R. (Pass #412)", status: "Confirmed", paid: "₹800", highlight: false },
                      { time: "07:00 - 08:00 AM", user: "Smashers Club Batch", status: "Coaching", paid: "₹1,200", highlight: false },
                      { time: "08:00 - 09:00 AM", user: "Available for Walk-in", status: "Open Slot", paid: "₹800", highlight: true },
                      { time: "09:00 - 10:00 AM", user: "Rohan S. (Member App)", status: "Paid UPI", paid: "₹800", highlight: false },
                      { time: "05:00 - 06:00 PM", user: "Ananya M. + 3 Friends", status: "Split Pay", paid: "₹1,000", highlight: false },
                      { time: "06:00 - 07:00 PM", user: "Open Match #894", status: "4/4 Players", paid: "₹1,000", highlight: false },
                      { time: "07:00 - 08:00 PM", user: "Corporate League", status: "Confirmed", paid: "₹1,400", highlight: false },
                      { time: "08:00 - 09:00 PM", user: "Prime Time Slot", status: "Available", paid: "₹1,200", highlight: true },
                    ].map((slot, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border p-3.5 flex flex-col justify-between transition-colors ${
                          slot.highlight
                            ? "border-orange/50 bg-orange/10"
                            : "border-border bg-dark2/40"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-mono font-bold text-cream-dim">{slot.time}</span>
                          <span className="text-[10px] font-bold uppercase text-orange">{slot.status}</span>
                        </div>
                        <p className="my-2.5 text-xs font-bold text-cream truncate">{slot.user}</p>
                        <div className="flex justify-between items-center pt-2 border-t border-border">
                          <span className="text-xs font-extrabold text-orange">{slot.paid}</span>
                          <span className="text-[10px] text-cream-dim">Court #1</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "match" && (
                <div className="grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-cream">Community Player Matchmaking Radar</p>
                      <p className="text-xs text-cream-dim">Vacant slots automatically matched with nearby players seeking matches</p>
                    </div>
                    <span className="rounded-full bg-orange/15 px-3 py-1 text-xs font-bold text-orange border border-orange/30">
                      ⚡ 100% Monetized Slots
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4 pt-2">
                    {[
                      { sport: "Football 7v7", title: "Friday Night Turf Clash", players: "14/14 Joined", pot: "₹4,200 Revenue", time: "Tonight · 8:30 PM", status: "Full" },
                      { sport: "Badminton Doubles", title: "Intermediate Doubles Round Robin", players: "4/4 Joined", pot: "₹1,200 Revenue", time: "Tomorrow · 7:00 AM", status: "Full" },
                      { sport: "Box Cricket", title: "Super-Over Weekend Showdown", players: "10/12 Joined", pot: "₹3,600 Potential", time: "Saturday · 6:00 PM", status: "2 Spots Left" },
                    ].map((m, i) => (
                      <div key={i} className="rounded-xl border border-border bg-dark2/40 p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-orange">{m.sport}</span>
                            <span className="rounded bg-dark px-2 py-0.5 text-[10px] font-semibold text-cream-dim border border-border">
                              {m.status}
                            </span>
                          </div>
                          <p className="mt-2 text-sm font-bold text-cream">{m.title}</p>
                          <p className="text-xs text-cream-dim mt-0.5">{m.time}</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-border flex justify-between items-center text-xs">
                          <span className="font-semibold text-cream-dim">👥 {m.players}</span>
                          <span className="font-bold text-orange">{m.pot}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "revenue" && (
                <div className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-xl border border-border bg-dark2/40 p-4">
                      <span className="text-xs text-cream-dim uppercase font-semibold">Today&apos;s Gross Collection</span>
                      <p className="text-2xl font-extrabold text-cream mt-1" style={{ fontFamily: "var(--font-syne)" }}>
                        ₹34,800
                      </p>
                      <p className="text-xs text-orange mt-1">↑ +18% vs last Friday</p>
                    </div>
                    <div className="rounded-xl border border-border bg-dark2/40 p-4">
                      <span className="text-xs text-cream-dim uppercase font-semibold">UPI & Online Split</span>
                      <p className="text-2xl font-extrabold text-orange mt-1" style={{ fontFamily: "var(--font-syne)" }}>
                        84.2%
                      </p>
                      <p className="text-xs text-cream-dim mt-1">Zero cash discrepancy</p>
                    </div>
                    <div className="rounded-xl border border-border bg-dark2/40 p-4">
                      <span className="text-xs text-cream-dim uppercase font-semibold">Active Memberships</span>
                      <p className="text-2xl font-extrabold text-cream mt-1" style={{ fontFamily: "var(--font-syne)" }}>
                        128 Passes
                      </p>
                      <p className="text-xs text-orange mt-1">₹1,92,000 monthly recurring</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Supported Sports Strip ── */}
      <section id="sports" className="py-20 px-5 mx-auto max-w-7xl sm:px-6">
        <div className="text-center mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-orange">
            Multi-Sport Architecture
          </span>
          <h2
            className="mt-2 text-3xl font-extrabold text-cream sm:text-4xl"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Engineered For Every Sports Facility
          </h2>
          <p className="mt-2 text-sm text-cream-dim max-w-xl mx-auto">
            Configurable slot timings, court dependencies, night floodlight rates, and sport-specific equipment rentals.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {SPORTS_CATEGORIES.map((s) => (
            <div
              key={s.name}
              className="flex flex-col items-center text-center p-5 rounded-2xl border border-border bg-dark transition-all hover:border-orange/50 hover:bg-dark2/60 group"
            >
              <span className="text-4xl mb-3 transition-transform group-hover:scale-110">{s.icon}</span>
              <p className="text-sm font-bold text-cream">{s.name}</p>
              <p className="text-xs text-orange mt-1 font-semibold">{s.courts}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Key Features Grid ── */}
      <section id="features" className="py-20 px-5 border-t border-border bg-dark/30 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-orange">
              End-To-End Architecture
            </span>
            <h2
              className="mt-2 text-3xl font-extrabold text-cream sm:text-5xl"
              style={{ fontFamily: "var(--font-syne)" }}
            >
              Everything Your Sports Venue Needs
            </h2>
            <p className="mt-3 text-sm text-cream-dim max-w-2xl mx-auto">
              Replace outdated spreadsheets, paper registers, and multiple disconnected tools with a single operational source of truth.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <div
                key={i}
                className="group relative rounded-2xl border border-border bg-dark p-7 transition-all duration-300 hover:border-orange/50 hover:bg-dark2/60 hover:shadow-xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange/15 text-lg font-bold text-orange border border-orange/30 group-hover:bg-orange group-hover:text-ink transition-colors">
                    {f.icon}
                  </div>
                  <span className="rounded-full bg-dark2 px-3 py-1 text-[11px] font-semibold text-cream-dim uppercase tracking-wider border border-border">
                    {f.badge}
                  </span>
                </div>
                <h3
                  className="text-xl font-bold text-cream group-hover:text-orange transition-colors"
                  style={{ fontFamily: "var(--font-syne)" }}
                >
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-cream-dim leading-relaxed">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials Section ── */}
      <section id="testimonials" className="py-20 px-5 mx-auto max-w-7xl sm:px-6">
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-orange">
            Trusted By Top Arenas
          </span>
          <h2
            className="mt-2 text-3xl font-extrabold text-cream sm:text-4xl"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            What Venue Owners Say About VenueOS
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-border bg-dark p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex gap-1 text-orange mb-4 text-base">
                  {"★".repeat(t.rating)}
                </div>
                <p className="text-sm text-cream leading-relaxed italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-border">
                <p className="text-sm font-bold text-cream">{t.author}</p>
                <p className="text-xs text-cream-dim mt-0.5">
                  {t.role} · {t.location}
                </p>
                <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider text-orange bg-orange/10 px-2 py-0.5 rounded border border-orange/20">
                  {t.sport}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Bottom Call to Action ── */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6">
        <div
          className="relative overflow-hidden rounded-3xl border border-orange/40 p-10 sm:p-16 text-center"
          style={{
            background: "linear-gradient(135deg, var(--orange-dim) 0%, var(--dark2) 100%)",
          }}
        >
          <h2
            className="text-3xl sm:text-5xl font-extrabold text-cream tracking-tight"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Ready to Run Your Venue Like A Pro?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-cream-dim">
            Join over 500+ top sports clubs, badminton academies, and turf arenas running on VenueOS.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="rounded-xl bg-orange px-8 py-4 text-base font-bold text-ink shadow-[0_0_30px_var(--orange-dim)] transition-all hover-accent-lift"
            >
              Get Started Now (Instant Setup)
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-border bg-dark/80 px-8 py-4 text-base font-bold text-cream backdrop-blur-md transition-all hover:border-orange/50 hover:bg-dark hover:text-orange"
            >
              Sign In to VenueOS
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-dark/80 py-12 px-5 sm:px-6">
        <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-cream-dim">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange text-xs font-black text-ink">
              V
            </div>
            <p className="text-sm font-bold text-cream">VenueOS</p>
            <span>·</span>
            <span>Smart Sports Facility Operating System</span>
          </div>

          <div className="flex gap-6">
            <Link href="/login" className="hover:text-cream hover:text-orange">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-cream hover:text-orange">
              Register Venue
            </Link>
            <Link href="/overview" className="hover:text-cream hover:text-orange">
              Dashboard Demo
            </Link>
          </div>

          <p>© 2025 VenueOS Technologies Inc. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
