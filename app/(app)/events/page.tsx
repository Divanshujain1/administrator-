"use client";
import { useState } from "react";

const EVENTS = [
  {
    id: "EV-101",
    name: "Friday Night Football League",
    sport: "Football",
    type: "Open Match Tournament",
    venue: "Turf A",
    date: "2026-09-20",
    time: "7:00 PM",
    teams: "8 teams · 80 players",
    capacity: 80,
    registered: 74,
    revenue: 28000,
    status: "Registration open",
  },
  {
    id: "EV-102",
    name: "Corporate Badminton Challenge",
    sport: "Badminton",
    type: "Corporate Day",
    venue: "Courts 1–3",
    date: "2026-09-21",
    time: "9:00 AM",
    teams: "12 pairs",
    capacity: 24,
    registered: 20,
    revenue: 16800,
    status: "Confirmed",
  },
  {
    id: "EV-103",
    name: "PACEE Super-Over Weekend Bash",
    sport: "Box Cricket",
    type: "Player Tournament",
    venue: "Cricket Arena",
    date: "2026-09-28",
    time: "6:00 PM",
    teams: "12 teams · 144 players",
    capacity: 144,
    registered: 96,
    revenue: 57600,
    status: "Registration open",
  },
  {
    id: "EV-104",
    name: "School Sports Day — St. Xavier's",
    sport: "Multi-sport",
    type: "Private Booking",
    venue: "Full Venue",
    date: "2026-10-02",
    time: "8:00 AM",
    teams: "220 students",
    capacity: 220,
    registered: 220,
    revenue: 44000,
    status: "Confirmed",
  },
  {
    id: "EV-105",
    name: "Padel Doubles Open",
    sport: "Padel",
    type: "Open Match Tournament",
    venue: "Padel Court 1",
    date: "2026-10-12",
    time: "10:00 AM",
    teams: "16 pairs",
    capacity: 32,
    registered: 8,
    revenue: 9600,
    status: "Upcoming",
  },
  {
    id: "EV-103",
    name: "Monthly Gym Challenge",
    sport: "Gym",
    type: "Internal Challenge",
    venue: "Fitness Centre",
    date: "2026-09-30",
    time: "7:00 AM",
    teams: "Open to members",
    capacity: 50,
    registered: 31,
    revenue: 0,
    status: "Upcoming",
  },
];

const STATUS_STYLES: Record<string, string> = {
  "Registration open": "bg-orange/15 text-orange border border-orange/30",
  Confirmed: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Upcoming: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  Completed: "bg-border text-cream-dim border border-border",
  Cancelled: "bg-red-500/15 text-red-400 border border-red-500/30",
};

const SPORT_ICON: Record<string, string> = {
  Football: "⚽",
  Badminton: "🏸",
  "Box Cricket": "🏏",
  Padel: "🎾",
  "Multi-sport": "🏅",
  Gym: "💪",
};

const totalRevenue = EVENTS.reduce((s, e) => s + e.revenue, 0);
const totalRegistered = EVENTS.reduce((s, e) => s + e.registered, 0);

const STATS = [
  {
    label: "Events This Month",
    value: "6",
    sub: "3 confirmed, 2 open",
    color: "text-cream",
  },
  {
    label: "Total Registered",
    value: `${totalRegistered}`,
    sub: "Players & participants",
    color: "text-orange",
  },
  {
    label: "Projected Revenue",
    value: `₹${totalRevenue.toLocaleString("en-IN")}`,
    sub: "Across all events",
    color: "text-emerald-400",
  },
  {
    label: "Avg. Fill Rate",
    value: "81%",
    sub: "Across open events",
    color: "text-amber-400",
  },
];

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const filtered = EVENTS.filter(
    (e) =>
      (filter === "All" || e.status === filter || e.type === filter) &&
      (e.name.toLowerCase().includes(search.toLowerCase()) ||
        e.sport.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Events &amp; Tournaments
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Tournaments, corporate days, open events and player registrations.
          </p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift">
          + Create Event
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map((s) => (
          <div
            key={s.label}
            className="rounded-lg border border-border bg-dark p-5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
              {s.label}
            </p>
            <p
              className={`mt-2 text-2xl font-extrabold ${s.color}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {s.value}
            </p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Event Cards Grid */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <p className="text-sm font-bold text-cream">All Events</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search events…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-48 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
                🔍
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-dark p-1">
              {["All", "Confirmed", "Registration open", "Upcoming"].map(
                (f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded px-3 py-1.5 text-[11px] font-bold transition-all whitespace-nowrap ${filter === f ? "bg-orange text-ink" : "text-cream-dim hover:text-cream"}`}
                  >
                    {f}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((e, i) => {
            const fillPct = Math.round((e.registered / e.capacity) * 100);
            return (
              <div
                key={i}
                className="group rounded-lg border border-border bg-dark p-5 transition-all hover:border-orange/30 hover:bg-dark2"
              >
                {/* Card top */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">
                      {SPORT_ICON[e.sport] ?? "🏟️"}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cream-dim">
                      {e.type}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[e.status]}`}
                  >
                    {e.status}
                  </span>
                </div>

                {/* Event name */}
                <h3 className="text-sm font-bold text-cream leading-snug group-hover:text-orange transition-colors">
                  {e.name}
                </h3>

                {/* Meta */}
                <div className="mt-3 flex flex-col gap-1 text-xs text-cream-dim">
                  <span>
                    📅 {e.date} · {e.time}
                  </span>
                  <span>📍 {e.venue}</span>
                  <span>👥 {e.teams}</span>
                </div>

                {/* Fill rate bar */}
                <div className="mt-4">
                  <div className="flex justify-between text-[10px] text-cream-dim mb-1">
                    <span>Registrations</span>
                    <span
                      className={`font-bold ${fillPct >= 90 ? "text-red-400" : fillPct >= 60 ? "text-amber-400" : "text-emerald-400"}`}
                    >
                      {e.registered}/{e.capacity} ({fillPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-border">
                    <div
                      className={`h-full rounded-full ${fillPct >= 90 ? "bg-red-500" : fillPct >= 60 ? "bg-amber-500" : "bg-orange"}`}
                      style={{ width: `${Math.min(fillPct, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Bottom */}
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm font-bold text-emerald-400">
                    {e.revenue > 0
                      ? `₹${e.revenue.toLocaleString("en-IN")}`
                      : "Free event"}
                  </span>
                  <button className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream">
                    Manage
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="rounded-lg border border-border bg-dark p-12 text-center">
            <p className="text-cream-dim">No events match your search.</p>
          </div>
        )}
      </div>
    </div>
  );
}
