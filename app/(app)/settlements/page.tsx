"use client";
import { useState } from "react";

const SETTLEMENTS = [
  { id: "ST-809", period: "21–27 Jul", gross: 84500,  commission: 6760,  gateway: 1482,  net: 76258,  status: "Paid",       date: "2026-08-01" },
  { id: "ST-810", period: "28 Jul–3 Aug", gross: 112300, commission: 8984, gateway: 1961, net: 101355, status: "Processing", date: "2026-08-10" },
  { id: "ST-811", period: "4–10 Aug",  gross: 98750,  commission: 7900,  gateway: 1728,  net: 89122,  status: "Paid",       date: "2026-08-17" },
  { id: "ST-812", period: "11–17 Aug", gross: 136400, commission: 10912, gateway: 2389,  net: 123099, status: "Paid",       date: "2026-08-24" },
  { id: "ST-813", period: "18–24 Aug", gross: 91200,  commission: 7296,  gateway: 1596,  net: 82308,  status: "Paid",       date: "2026-08-31" },
  { id: "ST-814", period: "25–31 Aug", gross: 154700, commission: 12376, gateway: 2708,  net: 139616, status: "Processing", date: "2026-09-07" },
  { id: "ST-815", period: "1–7 Sep",   gross: 108900, commission: 8712,  gateway: 1906,  net: 98282,  status: "Scheduled",  date: "2026-09-14" },
];

const STATUS_STYLES: Record<string, string> = {
  "Paid":       "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Processing": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  "Scheduled":  "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "On hold":    "bg-red-500/15 text-red-400 border border-red-500/30",
};

const totalGross = SETTLEMENTS.reduce((s, x) => s + x.gross, 0);
const totalNet = SETTLEMENTS.reduce((s, x) => s + x.net, 0);
const totalCommission = SETTLEMENTS.reduce((s, x) => s + x.commission, 0);

const STATS = [
  { label: "Total Gross Bookings",  value: `₹${totalGross.toLocaleString("en-IN")}`,      sub: "All settlements",       color: "text-white" },
  { label: "PACEE Commission",      value: `₹${totalCommission.toLocaleString("en-IN")}`, sub: "8% average rate",       color: "text-[#ff4500]" },
  { label: "Net Owner Payout",      value: `₹${totalNet.toLocaleString("en-IN")}`,        sub: "After gateway + fees",  color: "text-emerald-400" },
  { label: "Avg Weekly Settlement", value: `₹${Math.round(totalNet/7).toLocaleString("en-IN")}`, sub: "Across 7 settlements",  color: "text-white" },
];

export default function SettlementsPage() {
  const [search, setSearch] = useState("");
  const filtered = SETTLEMENTS.filter(s =>
    s.id.toLowerCase().includes(search.toLowerCase()) ||
    s.period.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-white" style={{ fontFamily: "var(--font-syne)" }}>
            Settlements
          </h1>
          <p className="mt-1 text-sm text-[#8f8f94]">Reconcile PACEE demand commissions, gateway fees and owner payouts.</p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[11px] bg-[#ff4500] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(255,69,0,0.35)] transition-all hover:opacity-90 hover:shadow-[0_0_30px_rgba(255,69,0,0.5)]">
          Run Settlement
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

      {/* Timeline bar visual */}
      <div className="rounded-[16px] border border-[#252525] bg-[#141416] p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#555] mb-3">Settlement Cycle Timeline</p>
        <div className="flex items-end gap-1.5 h-20">
          {SETTLEMENTS.map((s) => {
            const maxGross = Math.max(...SETTLEMENTS.map(x => x.gross));
            const height = Math.round((s.gross / maxGross) * 100);
            return (
              <div key={s.id} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t-[4px] bg-gradient-to-t from-[#ff4500]/40 to-[#ff4500]/80 transition-all hover:from-[#ff4500]/60 hover:to-[#ff4500]"
                  style={{ height: `${height}%` }}
                  title={`${s.id}: ₹${s.gross.toLocaleString("en-IN")}`}
                />
                <span className="text-[9px] text-[#555] truncate w-full text-center">{s.id}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-[18px] border border-[#232323] bg-[#0f0f11] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1e1e1e] px-5 py-4">
          <p className="text-sm font-bold text-white">Settlement Ledger</p>
          <div className="relative">
            <input
              type="text"
              placeholder="Search settlements…"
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
                {["SETTLEMENT","PERIOD","SETTLED ON","GROSS BOOKINGS","COMMISSION","GATEWAY FEE","NET PAYOUT","STATUS"].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-[#555]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id} className="border-b border-[#141416] transition-colors hover:bg-[#141416]">
                  <td className="px-5 py-4 font-bold font-mono text-[#ff4500]">{s.id}</td>
                  <td className="px-5 py-4 text-[#d4d4d6]">{s.period}</td>
                  <td className="px-5 py-4 text-[#6f6f73]">{s.date}</td>
                  <td className="px-5 py-4 font-semibold text-white">₹{s.gross.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4 text-[#ff4500]">₹{s.commission.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4 text-[#b8b8bc]">₹{s.gateway.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4 font-bold text-emerald-400">₹{s.net.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[s.status] ?? ""}`}>
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#1a1a1a] px-5 py-3 flex items-center justify-between">
          <p className="text-xs text-[#555]">Showing {filtered.length} of {SETTLEMENTS.length} settlement cycles</p>
          <p className="text-xs font-bold text-emerald-400">
            Net payout: ₹{filtered.reduce((s,x)=>s+x.net,0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>
    </div>
  );
}
