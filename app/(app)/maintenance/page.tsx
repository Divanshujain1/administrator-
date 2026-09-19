"use client";
import { useState } from "react";

const TASKS = [
  { id: "MT-81", asset: "Badminton Court 2 flooring",  priority: "High",   due: "2026-09-19", assignee: "Rakesh More",  status: "In progress", notes: "Surface bubbling near baseline, player safety risk." },
  { id: "MT-82", asset: "Floodlight bank B",           priority: "Medium", due: "2026-09-22", assignee: "Rakesh More",  status: "Scheduled",   notes: "3 of 8 bulbs at 70% lux output." },
  { id: "MT-83", asset: "First-aid inventory",         priority: "Low",    due: "2026-09-25", assignee: "Neha Patil",   status: "Open",        notes: "Restock bandages and antiseptic spray." },
  { id: "MT-84", asset: "HVAC — Sports Hall",          priority: "High",   due: "2026-09-20", assignee: "Amit Jadhav",  status: "Open",        notes: "Cooling capacity dropped by ~30% — service call booked." },
  { id: "MT-85", asset: "Swimming pool pump filter",   priority: "Medium", due: "2026-09-28", assignee: "Rakesh More",  status: "Scheduled",   notes: "Monthly filter replacement due." },
  { id: "MT-80", asset: "Gym treadmill #3",            priority: "Low",    due: "2026-09-15", assignee: "Neha Patil",   status: "Completed",   notes: "Belt replaced and motor lubricated." },
];

const PRIORITY_STYLES: Record<string, string> = {
  "High":   "bg-red-500/20 text-red-400 border border-red-500/40",
  "Medium": "bg-amber-500/20 text-amber-400 border border-amber-500/40",
  "Low":    "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
};

const STATUS_STYLES: Record<string, string> = {
  "In progress": "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "Scheduled":   "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  "Open":        "bg-[#2a2a2a] text-[#8f8f94] border border-[#333]",
  "Completed":   "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
};

const STATS = [
  { label: "Open Tasks",       value: "2",  sub: "Needs assignment",      color: "text-[#8f8f94]" },
  { label: "In Progress",      value: "1",  sub: "Rakesh on Court 2",     color: "text-blue-400" },
  { label: "High Priority",    value: "2",  sub: "Safety critical",       color: "text-red-400" },
  { label: "Completed (Sep)",  value: "3",  sub: "MT-79, MT-80, MT-78",   color: "text-emerald-400" },
];

export default function MaintenancePage() {
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const filtered = TASKS.filter(t =>
    (priorityFilter === "All" || t.priority === priorityFilter) &&
    (t.asset.toLowerCase().includes(search.toLowerCase()) ||
     t.assignee.toLowerCase().includes(search.toLowerCase()) ||
     t.id.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-white" style={{ fontFamily: "var(--font-syne)" }}>
            Maintenance &amp; Assets
          </h1>
          <p className="mt-1 text-sm text-[#8f8f94]">Schedule preventive work, block affected inventory and record evidence.</p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[11px] bg-[#ff4500] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(255,69,0,0.35)] transition-all hover:opacity-90">
          + Create Task
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map(s => (
          <div key={s.label} className="rounded-[16px] border border-[#252525] bg-[#141416] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6f6f73]">{s.label}</p>
            <p className={`mt-2 text-3xl font-extrabold ${s.color}`} style={{ fontFamily: "var(--font-syne)" }}>{s.value}</p>
            <p className="mt-1 text-[11px] text-[#555]">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Alert for high priority items */}
      {TASKS.filter(t=>t.priority==="High" && t.status!=="Completed").length > 0 && (
        <div className="rounded-[14px] border border-red-500/30 bg-red-500/5 p-4 flex items-start gap-3">
          <span className="text-lg">🚨</span>
          <div>
            <p className="text-sm font-bold text-red-400">2 High-Priority Tasks Pending</p>
            <p className="text-xs text-[#8f8f94] mt-0.5">MT-81 (Court flooring) and MT-84 (HVAC) require immediate attention. Player safety may be affected.</p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-[18px] border border-[#232323] bg-[#0f0f11] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e1e1e] px-5 py-4">
          <p className="text-sm font-bold text-white">Maintenance Log</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search tasks…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-48 rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-2 pl-8 text-xs text-white placeholder-[#555] outline-none focus:border-[#ff4500]/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555] text-xs">🔍</span>
            </div>
            <div className="flex items-center gap-1 rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] p-1">
              {["All","High","Medium","Low"].map(p => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  className={`rounded-[8px] px-3 py-1.5 text-xs font-bold transition-all ${priorityFilter === p ? "bg-[#ff4500] text-white" : "text-[#555] hover:text-white"}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["TASK","ASSET","NOTES","PRIORITY","DUE DATE","ASSIGNEE","STATUS",""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-[#555]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <tr key={t.id} className="border-b border-[#141416] transition-colors hover:bg-[#141416]">
                  <td className="px-5 py-4 font-bold font-mono text-[#ff4500]">{t.id}</td>
                  <td className="px-5 py-4 font-semibold text-white max-w-[160px]">{t.asset}</td>
                  <td className="px-5 py-4 text-[#6f6f73] text-xs max-w-[200px] truncate" title={t.notes}>{t.notes}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${PRIORITY_STYLES[t.priority]}`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className={`px-5 py-4 font-semibold ${
                    new Date(t.due) <= new Date(new Date().getTime() + 86400000) && t.status !== "Completed"
                      ? "text-red-400" : "text-[#8f8f94]"
                  }`}>{t.due}</td>
                  <td className="px-5 py-4 text-[#b8b8bc]">{t.assignee}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[t.status]}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button className="rounded-[8px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-1.5 text-[11px] font-semibold text-[#b8b8bc] transition-all hover:border-[#ff4500]/40 hover:text-white">
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#1a1a1a] px-5 py-3">
          <p className="text-xs text-[#555]">Showing {filtered.length} of {TASKS.length} tasks</p>
        </div>
      </div>
    </div>
  );
}
