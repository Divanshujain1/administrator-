"use client";
import { useState } from "react";

const SETTLEMENTS = [
  {
    id: "ST-809",
    period: "21–27 Jul",
    gross: 84500,
    commission: 6760,
    gateway: 1482,
    net: 76258,
    status: "Paid",
    date: "2026-08-01",
  },
  {
    id: "ST-810",
    period: "28 Jul–3 Aug",
    gross: 112300,
    commission: 8984,
    gateway: 1961,
    net: 101355,
    status: "Processing",
    date: "2026-08-10",
  },
  {
    id: "ST-811",
    period: "4–10 Aug",
    gross: 98750,
    commission: 7900,
    gateway: 1728,
    net: 89122,
    status: "Paid",
    date: "2026-08-17",
  },
  {
    id: "ST-812",
    period: "11–17 Aug",
    gross: 136400,
    commission: 10912,
    gateway: 2389,
    net: 123099,
    status: "Paid",
    date: "2026-08-24",
  },
  {
    id: "ST-813",
    period: "18–24 Aug",
    gross: 91200,
    commission: 7296,
    gateway: 1596,
    net: 82308,
    status: "Paid",
    date: "2026-08-31",
  },
  {
    id: "ST-814",
    period: "25–31 Aug",
    gross: 154700,
    commission: 12376,
    gateway: 2708,
    net: 139616,
    status: "Processing",
    date: "2026-09-07",
  },
  {
    id: "ST-815",
    period: "1–7 Sep",
    gross: 108900,
    commission: 8712,
    gateway: 1906,
    net: 98282,
    status: "Scheduled",
    date: "2026-09-14",
  },
];

const STATUS_STYLES: Record<string, string> = {
  Paid: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Processing: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  Scheduled: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "On hold": "bg-red-500/15 text-red-400 border border-red-500/30",
};

const totalGross = SETTLEMENTS.reduce((s, x) => s + x.gross, 0);
const totalNet = SETTLEMENTS.reduce((s, x) => s + x.net, 0);
const totalCommission = SETTLEMENTS.reduce((s, x) => s + x.commission, 0);

const STATS = [
  {
    label: "Total Gross Bookings",
    value: `₹${totalGross.toLocaleString("en-IN")}`,
    sub: "All settlements",
    color: "text-cream",
  },
  {
    label: "PACEE Commission",
    value: `₹${totalCommission.toLocaleString("en-IN")}`,
    sub: "8% average rate",
    color: "text-orange",
  },
  {
    label: "Net Owner Payout",
    value: `₹${totalNet.toLocaleString("en-IN")}`,
    sub: "After gateway + fees",
    color: "text-emerald-400",
  },
  {
    label: "Avg Weekly Settlement",
    value: `₹${Math.round(totalNet / 7).toLocaleString("en-IN")}`,
    sub: "Across 7 settlements",
    color: "text-cream",
  },
];

export default function SettlementsPage() {
  const [search, setSearch] = useState("");
  const filtered = SETTLEMENTS.filter(
    (s) =>
      s.id.toLowerCase().includes(search.toLowerCase()) ||
      s.period.toLowerCase().includes(search.toLowerCase()),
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
            Settlements
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Reconcile PACEE demand commissions, gateway fees and owner payouts.
          </p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift">
          Run Settlement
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
              className={`mt-2 text-xl font-extrabold ${s.color}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {s.value}
            </p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Timeline bar visual */}
      <div className="rounded-lg border border-border bg-dark p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">
          Settlement Cycle Timeline
        </p>
        <div className="flex items-end gap-1.5 h-20">
          {SETTLEMENTS.map((s) => {
            const maxGross = Math.max(...SETTLEMENTS.map((x) => x.gross));
            const height = Math.round((s.gross / maxGross) * 100);
            return (
              <div
                key={s.id}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <div
                  className="w-full rounded-t-[4px] bg-gradient-to-t from-orange/40 to-orange/80 transition-all hover:from-orange/60 hover:to-orange"
                  style={{ height: `${height}%` }}
                  title={`${s.id}: ₹${s.gross.toLocaleString("en-IN")}`}
                />
                <span className="text-[9px] text-cream-dim truncate w-full text-center">
                  {s.id}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Settlement Ledger</p>
          <div className="relative">
            <input
              type="text"
              placeholder="Search settlements…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
            />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
              🔍
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  "SETTLEMENT",
                  "PERIOD",
                  "SETTLED ON",
                  "GROSS BOOKINGS",
                  "COMMISSION",
                  "GATEWAY FEE",
                  "NET PAYOUT",
                  "STATUS",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-border transition-colors hover:bg-dark2"
                >
                  <td className="px-5 py-4 font-bold font-mono text-orange">
                    {s.id}
                  </td>
                  <td className="px-5 py-4 text-cream">{s.period}</td>
                  <td className="px-5 py-4 text-cream-dim">{s.date}</td>
                  <td className="px-5 py-4 font-semibold text-cream">
                    ₹{s.gross.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-4 text-orange">
                    ₹{s.commission.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-4 text-cream-dim">
                    ₹{s.gateway.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-4 font-bold text-emerald-400">
                    ₹{s.net.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[s.status] ?? ""}`}
                    >
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3 flex items-center justify-between">
          <p className="text-xs text-cream-dim">
            Showing {filtered.length} of {SETTLEMENTS.length} settlement cycles
          </p>
          <p className="text-xs font-bold text-emerald-400">
            Net payout: ₹
            {filtered.reduce((s, x) => s + x.net, 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>
    </div>
  );
}
