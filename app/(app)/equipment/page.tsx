"use client";
import { useState } from "react";

const EQUIPMENT = [
  { id: "EQ-01", name: "Badminton Racquet",  category: "Racquet",   inventory: 12, available: 7, issued: 5, rental: 100,  deposit: 500,  condition: "Good",           lastService: "2026-09-01" },
  { id: "EQ-02", name: "Football Bib Set",   category: "Team kit",  inventory: 8,  available: 5, issued: 3, rental: 150,  deposit: 300,  condition: "Good",           lastService: "2026-08-20" },
  { id: "EQ-03", name: "Cricket Bat",        category: "Bat",       inventory: 6,  available: 2, issued: 4, rental: 180,  deposit: 800,  condition: "Inspection due", lastService: "2026-07-15" },
  { id: "EQ-04", name: "Goalkeeper Gloves",  category: "Gloves",    inventory: 4,  available: 4, issued: 0, rental: 80,   deposit: 400,  condition: "Good",           lastService: "2026-09-10" },
  { id: "EQ-05", name: "Padel Racquet",      category: "Racquet",   inventory: 6,  available: 3, issued: 3, rental: 200,  deposit: 1000, condition: "Good",           lastService: "2026-09-05" },
  { id: "EQ-06", name: "Swimming Kickboard", category: "Float",     inventory: 20, available: 18, issued: 2, rental: 50,  deposit: 200,  condition: "Good",           lastService: "2026-09-12" },
  { id: "EQ-07", name: "Basketball",         category: "Ball",      inventory: 5,  available: 2, issued: 3, rental: 60,   deposit: 300,  condition: "Damaged",        lastService: "2026-06-10" },
];

const CONDITION_STYLES: Record<string, string> = {
  "Good":            "text-emerald-400",
  "Inspection due":  "text-amber-400",
  "Damaged":         "text-red-400",
};

const STATS = [
  { label: "Total Assets",       value: "61 units", sub: "Across 7 categories",   color: "text-white" },
  { label: "Currently Issued",   value: "20 items", sub: "Out with players",      color: "text-[#ff4500]" },
  { label: "Needs Inspection",   value: "2 items",  sub: "Cricket Bat, Basketball",color: "text-amber-400" },
  { label: "Rental Revenue",     value: "₹3,840",   sub: "Today (est.)",          color: "text-emerald-400" },
];

export default function EquipmentPage() {
  const [search, setSearch] = useState("");
  const filtered = EQUIPMENT.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-white" style={{ fontFamily: "var(--font-syne)" }}>
            Equipment Rental
          </h1>
          <p className="mt-1 text-sm text-[#8f8f94]">Reserve, issue, return and reconcile venue equipment.</p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[11px] bg-[#ff4500] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(255,69,0,0.35)] transition-all hover:opacity-90">
          + Add Equipment
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map(s => (
          <div key={s.label} className="rounded-[16px] border border-[#252525] bg-[#141416] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6f6f73]">{s.label}</p>
            <p className={`mt-2 text-xl font-extrabold ${s.color}`} style={{ fontFamily: "var(--font-syne)" }}>{s.value}</p>
            <p className="mt-1 text-[11px] text-[#555]">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-[18px] border border-[#232323] bg-[#0f0f11] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1e1e1e] px-5 py-4">
          <p className="text-sm font-bold text-white">Asset Inventory</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search equipment…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-52 rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-2 pl-8 text-xs text-white placeholder-[#555] outline-none focus:border-[#ff4500]/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555] text-xs">🔍</span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["ASSET","CATEGORY","INVENTORY","AVAILABLE","ISSUED","RENTAL","DEPOSIT","CONDITION","LAST SERVICE",""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-[#555]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(e => {
                const availPct = Math.round((e.available / e.inventory) * 100);
                return (
                  <tr key={e.id} className="border-b border-[#141416] transition-colors hover:bg-[#141416]">
                    <td className="px-5 py-4 font-bold text-white">{e.name}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-full border border-[#2a2a2a] bg-[#1a1a1a] px-2.5 py-0.5 text-[11px] font-semibold text-[#b8b8bc]">
                        {e.category}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-semibold text-white">{e.inventory}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${availPct < 40 ? "text-red-400" : availPct < 70 ? "text-amber-400" : "text-emerald-400"}`}>
                          {e.available}
                        </span>
                        <div className="h-1.5 w-12 rounded-full bg-[#2a2a2a]">
                          <div
                            className={`h-full rounded-full ${availPct < 40 ? "bg-red-500" : availPct < 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                            style={{ width: `${availPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[#ff4500] font-semibold">{e.issued}</td>
                    <td className="px-5 py-4 text-[#b8b8bc]">₹{e.rental}/hr</td>
                    <td className="px-5 py-4 text-[#6f6f73]">₹{e.deposit}</td>
                    <td className={`px-5 py-4 font-semibold ${CONDITION_STYLES[e.condition]}`}>{e.condition}</td>
                    <td className="px-5 py-4 text-[#6f6f73] text-xs">{e.lastService}</td>
                    <td className="px-5 py-4">
                      <button className="rounded-[8px] bg-[#ff4500] px-3 py-1.5 text-[11px] font-bold text-white transition-all hover:opacity-80">
                        Issue
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#1a1a1a] px-5 py-3 flex justify-between items-center">
          <p className="text-xs text-[#555]">Showing {filtered.length} of {EQUIPMENT.length} assets</p>
          <p className="text-xs text-[#555]">Total issued: {filtered.reduce((s,e)=>s+e.issued,0)} items</p>
        </div>
      </div>
    </div>
  );
}
