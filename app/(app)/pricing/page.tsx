"use client";
import { useState } from "react";

const PRICING_RULES = [
  { id: "PR-01", name: "Badminton — Standard",    facility: "Badminton Court 1 & 2", sport: "Badminton",    peak: 1200, offpeak: 700, weekend: 1400, unit: "per hour",    gst: 18, status: "Active" },
  { id: "PR-02", name: "Football Turf — 7v7",     facility: "Football Turf A",       sport: "Football",     peak: 4800, offpeak: 3200, weekend: 5500, unit: "per hour",   gst: 18, status: "Active" },
  { id: "PR-03", name: "Box Cricket — Day Rate",   facility: "Box Cricket Arena",     sport: "Box Cricket",  peak: 2400, offpeak: 1800, weekend: 2800, unit: "per hour",   gst: 18, status: "Active" },
  { id: "PR-04", name: "Padel Court — Premium",    facility: "Padel Court 1",         sport: "Padel",        peak: 1800, offpeak: 1200, weekend: 2200, unit: "per hour",   gst: 18, status: "Active" },
  { id: "PR-05", name: "Swimming Lane — Lap Swim", facility: "50m Swimming Pool",    sport: "Swimming",     peak: 400,  offpeak: 250,  weekend: 500,  unit: "per session", gst: 18, status: "Active" },
  { id: "PR-06", name: "Gym Access — Monthly",     facility: "Fitness Centre",        sport: "Gym",          peak: 2500, offpeak: 2500, weekend: 2500, unit: "per month",   gst: 18, status: "Active" },
  { id: "PR-07", name: "Basketball — Half Court",  facility: "Basketball Court",      sport: "Basketball",   peak: 900,  offpeak: 600,  weekend: 1000, unit: "per hour",   gst: 18, status: "Inactive" },
];

const STATUS_STYLES: Record<string, string> = {
  "Active":   "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Inactive": "bg-[#2a2a2a] text-[#555] border border-[#333]",
  "Draft":    "bg-amber-500/15 text-amber-400 border border-amber-500/30",
};

const SPORT_ICON: Record<string, string> = {
  Badminton: "🏸", Football: "⚽", "Box Cricket": "🏏", Padel: "🎾", Swimming: "🏊", Gym: "💪", Basketball: "🏀",
};

export default function PricingPage() {
  const [search, setSearch] = useState("");
  const filtered = PRICING_RULES.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.sport.toLowerCase().includes(search.toLowerCase()) ||
    r.facility.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-white" style={{ fontFamily: "var(--font-syne)" }}>
            Pricing Rules
          </h1>
          <p className="mt-1 text-sm text-[#8f8f94]">Time-based, sport-specific, demand and customer-type pricing configuration.</p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[11px] bg-[#ff4500] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(255,69,0,0.35)] transition-all hover:opacity-90">
          + Add Rule
        </button>
      </div>

      {/* Info callout */}
      <div className="rounded-[14px] border border-[#ff4500]/20 bg-[#ff4500]/5 p-4 flex items-start gap-3">
        <span className="text-lg">⚡</span>
        <div>
          <p className="text-sm font-bold text-[#ff8c00]">Smart Pricing is Active</p>
          <p className="text-xs text-[#8f8f94] mt-0.5">Dynamic demand multipliers apply automatically during high-traffic periods. Peak hours: 6–9 AM & 5–10 PM on weekdays.</p>
        </div>
      </div>

      {/* Sport summary pills */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(SPORT_ICON).map(([sport, icon]) => {
          const count = PRICING_RULES.filter(r => r.sport === sport && r.status === "Active").length;
          return count > 0 ? (
            <span key={sport} className="inline-flex items-center gap-1.5 rounded-full border border-[#2a2a2a] bg-[#141416] px-3 py-1.5 text-xs font-semibold text-[#b8b8bc]">
              <span>{icon}</span>{sport}
              <span className="text-[#ff4500] font-bold">{count}</span>
            </span>
          ) : null;
        })}
      </div>

      {/* Table */}
      <div className="rounded-[18px] border border-[#232323] bg-[#0f0f11] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1e1e1e] px-5 py-4">
          <p className="text-sm font-bold text-white">All Pricing Rules</p>
          <div className="relative">
            <input
              type="text"
              placeholder="Search pricing…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-52 rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-2 pl-8 text-xs text-white placeholder-[#555] outline-none focus:border-[#ff4500]/50"
            />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555] text-xs">🔍</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["ID","RULE NAME","FACILITY","SPORT","PEAK RATE","OFF-PEAK","WEEKEND","UNIT","GST","STATUS",""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-[#555]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id} className="border-b border-[#141416] transition-colors hover:bg-[#141416]">
                  <td className="px-5 py-4 font-mono text-xs text-[#555]">{r.id}</td>
                  <td className="px-5 py-4 font-bold text-white">{r.name}</td>
                  <td className="px-5 py-4 text-[#8f8f94] text-xs">{r.facility}</td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1 text-sm">{SPORT_ICON[r.sport]} <span className="text-xs text-[#b8b8bc]">{r.sport}</span></span>
                  </td>
                  <td className="px-5 py-4 font-bold text-[#ff4500]">₹{r.peak}</td>
                  <td className="px-5 py-4 text-[#b8b8bc]">₹{r.offpeak}</td>
                  <td className="px-5 py-4 text-amber-400 font-semibold">₹{r.weekend}</td>
                  <td className="px-5 py-4 text-[#6f6f73] text-xs">{r.unit}</td>
                  <td className="px-5 py-4 text-[#6f6f73]">{r.gst}%</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[r.status]}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button className="rounded-[8px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-1.5 text-[11px] font-semibold text-[#b8b8bc] transition-all hover:border-[#ff4500]/40 hover:text-white">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#1a1a1a] px-5 py-3">
          <p className="text-xs text-[#555]">{filtered.filter(r=>r.status==="Active").length} active rules · {filtered.filter(r=>r.status==="Inactive").length} inactive</p>
        </div>
      </div>
    </div>
  );
}
