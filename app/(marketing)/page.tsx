"use client";

import Link from "next/link";
import { useState } from "react";
import AuthBackground from "@/components/auth/AuthBackground";

const SPORTS_CATEGORIES = [
  { icon: "🏸", name: "Badminton", courts: "1,200+ Courts" },
  { icon: "⚽", name: "Football / Turf", courts: "480+ Turfs" },
  { icon: "🏏", name: "Box Cricket", courts: "650+ Arenas" },
  { icon: "🎾", name: "Tennis & Padel", courts: "320+ Courts" },
  { icon: "🏀", name: "Basketball", courts: "190+ Courts" },
  { icon: "🏊‍♂️", name: "Swimming & Gym", courts: "210+ Facilities" },
];

const FEATURES = [
  {
    icon: "▦",
    badge: "Operations",
    title: "Real-Time Court & Slot Engine",
    desc: "Eliminate double bookings instantly. Drag-and-drop slots, lock maintenance downtime, and sync online app bookings with on-ground walk-ins in real time.",
  },
  {
    icon: "₹",
    badge: "Finance",
    title: "Instant Split-Pay & Settlements",
    desc: "Generate front-desk UPI QRs, let players split court fees among friends automatically, and receive automated T+1 settlements with GST-compliant receipts.",
  },
  {
    icon: "⚽",
    badge: "Growth Engine",
    title: "PACEE Open Matches",
    desc: "Turn idle morning and afternoon slots into revenue. Host open matches on the PACEE player network to automatically fill vacant turf inventory.",
  },
  {
    icon: "◇",
    badge: "CRM & Retention",
    title: "Memberships & Passbooks",
    desc: "Sell prepaid court hours, recurring monthly packages, coaching academy batches, and track player loyalty with personalized WhatsApp promotions.",
  },
  {
    icon: "♟",
    badge: "Team & Staff",
    title: "Staff Roles & Shift Control",
    desc: "Granular permissions for front-desk operators, managers, and coaches with tamper-proof audit trails for every cash transaction and slot adjustment.",
  },
  {
    icon: "▥",
    badge: "Intelligence",
    title: "Occupancy & Revenue Analytics",
    desc: "Understand peak vs off-peak utilization, player churn rates, court yield per hour, and export one-click financial audit sheets for your accountant.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "PACEE VenueOS cut our front-desk phone calls by 70%. The real-time calendar and instant WhatsApp slot confirmations made our 6-court badminton facility completely hassle-free.",
    author: "Rajesh Kulkarni",
    role: "Founder, SmashZone Badminton Arena (Pune)",
    rating: 5,
    sport: "Badminton",
  },
  {
    quote:
      "The Open Matches feature is a game-changer. We used to have zero bookings on weekday afternoons. Now our 7-a-side football turf is 85% occupied even on Tuesday 3 PM.",
    author: "Farhan Ansari",
    role: "Operations Director, KickOff Sports Hub (Mumbai)",
    rating: 5,
    sport: "Football Turf",
  },
  {
    quote:
      "Split-billing and instant UPI settlements save our staff hours of daily cash reconciliation. VenueOS is by far the most reliable platform we have tested.",
    author: "Vikram Singhania",
    role: "Managing Director, Apex Sports Complex (Bengaluru)",
    rating: 5,
    sport: "Multi-Sport Club",
  },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<"calendar" | "match" | "revenue">("calendar");

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-black text-[#f0ece4]">
      {/* ── Background subtle canvas glow ── */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-40">
        <AuthBackground />
      </div>

      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-black/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff4500] shadow-[0_0_24px_rgba(255,69,0,0.6)] transition-transform group-hover:scale-105">
              <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
              </svg>
            </div>
            <div>
              <p className="text-xl font-black leading-none tracking-tight text-[#f0ece4]" style={{ fontFamily: "var(--font-syne)" }}>
                Venue<span className="text-[#ff4500]">OS</span>
              </p>
              <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-[#ff4500]/60">
                PACEE · pacee.in
              </p>
            </div>
          </Link>

          {/* Nav links */}
          <nav className="hidden items-center gap-8 md:flex text-sm font-medium text-cream/70">
            <a href="#features" className="transition-colors hover:text-[#ff4500]">Features</a>
            <a href="#demo" className="transition-colors hover:text-[#ff4500]">Platform Demo</a>
            <a href="#sports" className="transition-colors hover:text-[#ff4500]">Sports</a>
            <a href="#testimonials" className="transition-colors hover:text-[#ff4500]">Testimonials</a>
            <Link href="/overview" className="flex items-center gap-1.5 text-cream hover:text-[#ff4500]">
              <span className="h-2 w-2 rounded-full bg-green-400 animate-ping" />
              Live Dashboard
            </Link>
          </nav>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              id="landing-login-btn"
              className="rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-cream transition-all hover:border-[#ff4500]/40 hover:bg-white/[0.08] hover:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              id="landing-register-btn"
              className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-[#ff4500] to-[#ff7a00] px-5 py-2 text-sm font-bold text-white shadow-[0_0_20px_rgba(255,69,0,0.4)] transition-all duration-300 hover:shadow-[0_0_30px_rgba(255,69,0,0.6)] active:scale-[0.98]"
            >
              <span className="pointer-events-none absolute inset-0 translate-x-[-100%] bg-white/20 skew-x-[-20deg] transition-transform duration-500 group-hover:translate-x-[200%]" />
              Register Venue →
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Hero Section ── */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pt-16 pb-24 text-center lg:pt-24">
        {/* Pill Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#ff4500]/30 bg-[#ff4500]/10 px-4 py-1.5 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-[#ff4500] animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-widest text-[#ff4500]">
            PACEE VenueOS 2.0 · Sports Operating System
          </span>
        </div>

        {/* Hero Title */}
        <h1
          className="mx-auto mt-7 max-w-5xl text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl leading-[1.08]"
          style={{ fontFamily: "var(--font-syne)" }}
        >
          Never Play Alone Again. <br />
          <span className="bg-gradient-to-r from-[#ff4500] via-[#ff8c00] to-[#ffaa00] bg-clip-text text-transparent">
            The Complete Operating System
          </span>{" "}
          For Sports Venues.
        </h1>

        {/* Hero Subtitle */}
        <p className="mx-auto mt-6 max-w-2xl text-base text-cream/60 sm:text-lg leading-relaxed">
          Manage real-time court availability, split-payments, recurring memberships, open player matches,
          and daily operations across your turfs and courts — all in one synchronized workspace.
        </p>

        {/* Hero CTA Action Strip */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/register"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff4500] to-[#ff7a00] px-7 py-4 text-base font-bold text-white shadow-[0_0_30px_rgba(255,69,0,0.5)] transition-all hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(255,69,0,0.7)]"
          >
            Start Free Venue Trial
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
            </svg>
          </Link>

          <Link
            href="/login"
            className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.05] px-7 py-4 text-base font-bold text-cream backdrop-blur-md transition-all hover:border-[#ff4500]/50 hover:bg-white/[0.1] hover:text-white"
          >
            <svg className="h-5 w-5 text-[#ff4500]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l3 3m0 0-3 3m3-3H2.25" />
            </svg>
            Sign In to Account
          </Link>

          <Link
            href="/overview"
            className="flex items-center gap-2 rounded-xl border border-[#ff4500]/40 bg-[#ff4500]/10 px-6 py-4 text-base font-semibold text-[#ff8c00] transition-all hover:bg-[#ff4500]/20"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            Explore Live Dashboard Demo
          </Link>
        </div>

        {/* Social Proof Stats Banner */}
        <div className="mt-16 grid grid-cols-2 gap-4 rounded-2xl border border-white/[0.08] bg-[#0f0f11]/70 p-6 backdrop-blur-xl sm:grid-cols-4">
          <div>
            <p className="text-3xl font-extrabold text-[#ff4500]" style={{ fontFamily: "var(--font-syne)" }}>500+</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-cream/40">Partner Venues</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-white" style={{ fontFamily: "var(--font-syne)" }}>2.4M+</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-cream/40">Bookings Handled</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-[#ff8c00]" style={{ fontFamily: "var(--font-syne)" }}>₹45 Cr+</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-cream/40">Volume Reconciled</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-emerald-400" style={{ fontFamily: "var(--font-syne)" }}>99.98%</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-cream/40">Platform Uptime</p>
          </div>
        </div>
      </section>

      {/* ── Interactive Live Preview Section ── */}
      <section id="demo" className="relative z-10 border-y border-white/[0.08] bg-[#0a0a0c]/80 py-20 px-6 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#ff4500]">Live Interactive Preview</span>
              <h2 className="mt-2 text-3xl font-extrabold text-cream sm:text-4xl" style={{ fontFamily: "var(--font-syne)" }}>
                Built for High-Velocity Sports Venues
              </h2>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-1.5">
              <button
                onClick={() => setActiveTab("calendar")}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  activeTab === "calendar" ? "bg-[#ff4500] text-white shadow-md" : "text-cream/60 hover:text-white"
                }`}
              >
                📅 Court Schedule
              </button>
              <button
                onClick={() => setActiveTab("match")}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  activeTab === "match" ? "bg-[#ff4500] text-white shadow-md" : "text-cream/60 hover:text-white"
                }`}
              >
                ⚽ Open Matches
              </button>
              <button
                onClick={() => setActiveTab("revenue")}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  activeTab === "revenue" ? "bg-[#ff4500] text-white shadow-md" : "text-cream/60 hover:text-white"
                }`}
              >
                📊 Financials
              </button>
            </div>
          </div>

          {/* Live Mock Screen */}
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#121214] shadow-[0_20px_70px_rgba(0,0,0,0.8)]">
            {/* Window bar */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#18181b] px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-red-500/80" />
                <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
                <span className="h-3 w-3 rounded-full bg-green-500/80" />
                <span className="ml-3 text-xs font-mono text-cream/40">https://venueos.pacee.in/overview</span>
              </div>
              <Link href="/overview" className="text-xs font-bold text-[#ff4500] hover:underline">
                Open Full Screen Dashboard ↗
              </Link>
            </div>

            {/* Tab Body */}
            <div className="p-6 lg:p-8">
              {activeTab === "calendar" && (
                <div className="grid gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-cream">Court 1 & 2 · Badminton Wooden Pro</p>
                      <p className="text-xs text-cream/40">Today: 24 of 28 slots booked (85% occupancy)</p>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                      ● Live Real-Time Sync
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {[
                      { time: "06:00 - 07:00 AM", user: "Vikram R. (Pass #412)", status: "Confirmed", paid: "₹800", color: "border-green-500/30 bg-green-500/5" },
                      { time: "07:00 - 08:00 AM", user: "Smashers Club Batch", status: "Coaching", paid: "₹1,200", color: "border-blue-500/30 bg-blue-500/5" },
                      { time: "08:00 - 09:00 AM", user: "Available for Walk-in", status: "Open Slot", paid: "₹800", color: "border-orange/40 bg-orange/10" },
                      { time: "09:00 - 10:00 AM", user: "Rohan S. (PACEE App)", status: "Paid UPI", paid: "₹800", color: "border-green-500/30 bg-green-500/5" },
                      { time: "05:00 - 06:00 PM", user: "Ananya M. + 3 Friends", status: "Split Pay", paid: "₹1,000", color: "border-purple-500/30 bg-purple-500/5" },
                      { time: "06:00 - 07:00 PM", user: "Open Match #894", status: "4/4 Players", paid: "₹1,000", color: "border-emerald-500/30 bg-emerald-500/5" },
                      { time: "07:00 - 08:00 PM", user: "Corporate League", status: "Confirmed", paid: "₹1,400", color: "border-green-500/30 bg-green-500/5" },
                      { time: "08:00 - 09:00 PM", user: "Prime Time Slot", status: "Open", paid: "₹1,200", color: "border-orange/40 bg-orange/10" },
                    ].map((slot, idx) => (
                      <div key={idx} className={`rounded-xl border p-3.5 flex flex-col justify-between ${slot.color}`}>
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-mono font-bold text-cream/70">{slot.time}</span>
                          <span className="text-[10px] font-bold uppercase text-white/80">{slot.status}</span>
                        </div>
                        <p className="my-2 text-xs font-bold text-cream truncate">{slot.user}</p>
                        <div className="flex justify-between items-center pt-2 border-t border-white/5">
                          <span className="text-[11px] font-extrabold text-[#ff4500]">{slot.paid}</span>
                          <span className="text-[10px] text-cream/40">Court #1</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "match" && (
                <div className="grid gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-cream">PACEE Player Matchmaking Network</p>
                      <p className="text-xs text-cream/40">Vacant slots automatically matched with nearby players seeking matches</p>
                    </div>
                    <span className="rounded-full bg-[#ff4500]/15 px-3 py-1 text-xs font-bold text-[#ff4500] border border-[#ff4500]/30">
                      ⚡ 100% Monetized Slots
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4 pt-2">
                    {[
                      { sport: "Football 7v7", title: "Friday Night Turf Clash", players: "14/14 Joined", pot: "₹4,200 Revenue", time: "Tonight · 8:30 PM", status: "Full" },
                      { sport: "Badminton Doubles", title: "Intermediate Doubles Round Robin", players: "4/4 Joined", pot: "₹1,200 Revenue", time: "Tomorrow · 7:00 AM", status: "Full" },
                      { sport: "Box Cricket", title: "Super-Over Weekend Showdown", players: "10/12 Joined", pot: "₹3,600 Potential", time: "Saturday · 6:00 PM", status: "2 Spots Left" },
                    ].map((m, i) => (
                      <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-[#ff4500]">{m.sport}</span>
                            <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-cream/80">{m.status}</span>
                          </div>
                          <p className="mt-2 text-sm font-bold text-cream">{m.title}</p>
                          <p className="text-xs text-cream/40 mt-0.5">{m.time}</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-white/10 flex justify-between items-center text-xs">
                          <span className="font-semibold text-cream/70">👥 {m.players}</span>
                          <span className="font-bold text-emerald-400">{m.pot}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "revenue" && (
                <div className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                      <span className="text-xs text-cream/40 uppercase font-semibold">Today&apos;s Gross Collection</span>
                      <p className="text-2xl font-extrabold text-white mt-1" style={{ fontFamily: "var(--font-syne)" }}>₹34,800</p>
                      <p className="text-xs text-emerald-400 mt-1">↑ +18% vs last Friday</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                      <span className="text-xs text-cream/40 uppercase font-semibold">UPI & Online Split</span>
                      <p className="text-2xl font-extrabold text-[#ff4500] mt-1" style={{ fontFamily: "var(--font-syne)" }}>84.2%</p>
                      <p className="text-xs text-cream/40 mt-1">Zero cash discrepancy</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                      <span className="text-xs text-cream/40 uppercase font-semibold">Active Memberships</span>
                      <p className="text-2xl font-extrabold text-white mt-1" style={{ fontFamily: "var(--font-syne)" }}>128 Passes</p>
                      <p className="text-xs text-emerald-400 mt-1">₹1,92,000 monthly recurring</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Supported Sports Strip ── */}
      <section id="sports" className="py-20 px-6 mx-auto max-w-7xl">
        <div className="text-center mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#ff4500]">Multi-Sport Architecture</span>
          <h2 className="mt-2 text-3xl font-extrabold text-cream sm:text-4xl" style={{ fontFamily: "var(--font-syne)" }}>
            Engineered For Every Sports Facility
          </h2>
          <p className="mt-2 text-sm text-cream/50 max-w-xl mx-auto">
            Configurable slot timings, court dependencies, night floodlight rates, and sport-specific equipment rentals.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {SPORTS_CATEGORIES.map((s) => (
            <div
              key={s.name}
              className="flex flex-col items-center text-center p-5 rounded-2xl border border-white/10 bg-[#121214] transition-all hover:border-[#ff4500]/50 hover:bg-[#18181b]"
            >
              <span className="text-4xl mb-3">{s.icon}</span>
              <p className="text-sm font-bold text-cream">{s.name}</p>
              <p className="text-xs text-[#ff4500] mt-1 font-semibold">{s.courts}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Key Features Grid ── */}
      <section id="features" className="py-20 px-6 border-t border-white/[0.08] bg-[#0c0c0e]/60">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-[#ff4500]">End-To-End Architecture</span>
            <h2 className="mt-2 text-3xl font-extrabold text-cream sm:text-5xl" style={{ fontFamily: "var(--font-syne)" }}>
              Everything Your Sports Venue Needs
            </h2>
            <p className="mt-3 text-sm text-cream/50 max-w-2xl mx-auto">
              Replace outdated spreadsheets, paper registers, and multiple disconnected software tools with a single operational source of truth.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <div
                key={i}
                className="group relative rounded-2xl border border-white/10 bg-[#141416]/80 p-7 transition-all duration-300 hover:border-[#ff4500]/50 hover:bg-[#18181b] hover:shadow-[0_10px_40px_rgba(255,69,0,0.15)]"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff4500]/15 text-lg font-bold text-[#ff4500] border border-[#ff4500]/30 group-hover:bg-[#ff4500] group-hover:text-white transition-colors">
                    {f.icon}
                  </div>
                  <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] font-semibold text-cream/40 uppercase tracking-wider">
                    {f.badge}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-cream group-hover:text-white transition-colors" style={{ fontFamily: "var(--font-syne)" }}>
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-cream/50 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials Section ── */}
      <section id="testimonials" className="py-20 px-6 mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-[#ff4500]">Trusted By Top Arenas</span>
          <h2 className="mt-2 text-3xl font-extrabold text-cream sm:text-4xl" style={{ fontFamily: "var(--font-syne)" }}>
            What Venue Owners Say About PACEE
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-white/10 bg-[#121214] p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex gap-1 text-orange mb-4">
                  {"★".repeat(t.rating)}
                </div>
                <p className="text-sm text-cream/80 leading-relaxed italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-white/10">
                <p className="text-sm font-bold text-cream">{t.author}</p>
                <p className="text-xs text-cream/40 mt-0.5">{t.role}</p>
                <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider text-[#ff4500] bg-[#ff4500]/10 px-2 py-0.5 rounded">
                  {t.sport}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Bottom Call to Action ── */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div
          className="relative overflow-hidden rounded-3xl border border-[#ff4500]/40 p-10 sm:p-16 text-center"
          style={{
            background: "linear-gradient(135deg, rgba(255,69,0,0.2) 0%, rgba(20,20,22,0.9) 60%)",
          }}
        >
          <h2
            className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Ready to Run Your Venue Like A Pro?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-cream/70">
            Join over 500+ top sports clubs, badminton academies, and turf arenas running on PACEE VenueOS.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="rounded-xl bg-gradient-to-r from-[#ff4500] to-[#ff7a00] px-8 py-4 text-base font-bold text-white shadow-[0_0_30px_rgba(255,69,0,0.6)] transition-all hover:scale-105"
            >
              Get Started Now (Instant Setup)
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/20 bg-white/10 px-8 py-4 text-base font-bold text-cream backdrop-blur-md transition-all hover:bg-white/20 hover:text-white"
            >
              Sign In to VenueOS
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/10 bg-[#08080a] py-12 px-6">
        <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-cream/40">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff4500] text-xs font-bold text-white">
              P
            </div>
            <p className="text-sm font-bold text-cream">PACEE VenueOS</p>
            <span>·</span>
            <span>Pacee Arena Private Limited</span>
          </div>

          <div className="flex gap-6">
            <Link href="/login" className="hover:text-cream">Sign In</Link>
            <Link href="/register" className="hover:text-cream">Register</Link>
            <Link href="/overview" className="hover:text-cream">Dashboard Demo</Link>
            <a href="https://pacee.in" target="_blank" rel="noopener noreferrer" className="hover:text-[#ff4500]">
              pacee.in ↗
            </a>
          </div>

          <p>© 2025 PACEE Arena Private Limited. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
