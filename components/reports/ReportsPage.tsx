"use client";
import { useState } from "react";

const RANGES = ["Today", "This Week", "This Month", "Last Month", "Last 3 Months", "Financial Year 25-26"] as const;
type Range = typeof RANGES[number];

type Category = "All" | "Operations" | "Financial" | "Customer" | "Growth";

interface ReportDef {
  id: string;
  category: "Operations" | "Financial" | "Customer" | "Growth";
  icon: string;
  title: string;
  desc: string;
  badge?: string;
  formats: string[];
}

const REPORT_CARDS: ReportDef[] = [
  {
    id: "daily-ops",
    category: "Operations",
    icon: "📋",
    title: "Daily operations",
    desc: "Daily summary of confirmed bookings, check-ins, walk-ins, cancellations and no-shows across all courts.",
    formats: ["CSV", "XLSX", "PDF"],
  },
  {
    id: "booking-report",
    category: "Operations",
    icon: "🏸",
    title: "Booking report",
    desc: "Detailed breakdown by sport, facility, time slot, pricing tier and booking channel (App, Walk-in, Direct).",
    formats: ["CSV", "XLSX"],
  },
  {
    id: "facility-utilisation",
    category: "Operations",
    icon: "📊",
    title: "Facility utilisation",
    desc: "Court and turf occupancy rates, peak vs non-peak utilization analysis and maintenance downtime logs.",
    formats: ["CSV", "PDF"],
  },
  {
    id: "payment-reconciliation",
    category: "Financial",
    icon: "💳",
    title: "Payment reconciliation",
    desc: "UPI, card, cash, split-payment and gateway payouts matched with bank credits and settlement batches.",
    formats: ["CSV", "XLSX"],
  },
  {
    id: "gst-invoices",
    category: "Financial",
    icon: "🧾",
    title: "GST and invoices",
    desc: "B2B and B2C tax invoices, credit notes, reverse charges and quarterly GSTR-1 ready schedules.",
    formats: ["CSV", "XLSX", "PDF"],
  },
  {
    id: "membership-utilisation",
    category: "Customer",
    icon: "⭐",
    title: "Membership utilisation",
    desc: "Member attendance frequency, renewal rates, unutilised hour credits and membership tier trends.",
    formats: ["CSV", "XLSX"],
  },
  {
    id: "bulk-booking-profitability",
    category: "Financial",
    icon: "🏢",
    title: "Bulk-booking profitability",
    desc: "Corporate and academy contracts, recurring slot commitments, realized revenues and discount margins.",
    formats: ["CSV", "XLSX"],
  },
  {
    id: "customer-retention",
    category: "Customer",
    icon: "👥",
    title: "Customer retention",
    desc: "Monthly cohort analysis, return frequency, top 100 high-LTV customers and 30-day churn alerts.",
    formats: ["CSV", "XLSX"],
  },
  {
    id: "staff-activity",
    category: "Operations",
    icon: "🛡️",
    title: "Staff activity",
    desc: "Shift logs, cash counter reconciliation, check-in audit trails and manual price override logs.",
    formats: ["CSV"],
  },
  {
    id: "equipment-rental",
    category: "Operations",
    icon: "🎾",
    title: "Equipment rental",
    desc: "Rackets, bibs, balls, lighting meters and gear inventory checkouts, damage reports and add-on income.",
    formats: ["CSV", "XLSX"],
  },
  {
    id: "pacee-demand",
    category: "Growth",
    icon: "⚡",
    title: "PACEE demand",
    desc: "Inbound search impressions from PACEE player app, unserviced search queries and peak hour waitlists.",
    badge: "AI Powered",
    formats: ["CSV", "PDF"],
  },
  {
    id: "growth-credit-ledger",
    category: "Growth",
    icon: "💎",
    title: "Growth Credit ledger",
    desc: "Detailed ledger of credit grants, ad spends, boost campaigns, sponsored search ROI and conversion events.",
    formats: ["CSV", "XLSX"],
  },
];

const RANGE_STATS: Record<Range, { revenue: number; bookings: number; avgTicket: number; occupancy: number; daily: number[] }> = {
  "Today": { revenue: 24600, bookings: 18, avgTicket: 1366, occupancy: 74, daily: [1200, 2400, 3100, 4200, 5800, 4600, 3300] },
  "This Week": { revenue: 148200, bookings: 112, avgTicket: 1323, occupancy: 78, daily: [18400, 22100, 16800, 24000, 22200, 26900, 17800] },
  "This Month": { revenue: 524000, bookings: 396, avgTicket: 1323, occupancy: 72, daily: [16000, 18000, 14000, 22000, 19000, 17000, 20000, 15000, 21000, 18000, 16500, 23000, 19500, 17000, 20000, 22000, 18000, 16000, 24000, 21000, 19000, 17500, 22500, 20000, 18500, 16000, 21500, 19000, 17000, 23000] },
  "Last Month": { revenue: 472500, bookings: 360, avgTicket: 1312, occupancy: 68, daily: [15000, 17000, 13000, 20000, 18000, 16000, 19000, 14000, 20000, 17000, 15500, 21000, 18500, 16000, 19000, 21000, 17000, 15000, 23000, 20000, 18000, 16500, 21500, 19000, 17500, 15000, 20500, 18000, 16000, 22000] },
  "Last 3 Months": { revenue: 1488000, bookings: 1140, avgTicket: 1305, occupancy: 70, daily: [80000, 95000, 88000, 102000, 98000, 85000, 110000, 92000, 107000, 115000, 98000, 125000] },
  "Financial Year 25-26": { revenue: 4210000, bookings: 3240, avgTicket: 1299, occupancy: 71, daily: [310000, 340000, 290000, 360000, 410000, 380000, 430000, 390000, 410000, 440000, 420000, 430000] },
};

function fmtRupee(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function ReportsPage() {
  const [range, setRange] = useState<Range>("This Month");
  const [category, setCategory] = useState<Category>("All");
  const [generatingReport, setGeneratingReport] = useState<ReportDef | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<string>("CSV");
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const stats = RANGE_STATS[range];

  const filteredReports = REPORT_CARDS.filter(r => category === "All" || r.category === category);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function handleOpenGenerate(report: ReportDef) {
    setGeneratingReport(report);
    setSelectedFormat(report.formats[0] || "CSV");
  }

  function handleExportConfirm() {
    if (!generatingReport) return;
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      const repName = generatingReport.title;
      setGeneratingReport(null);
      showToast(`Exported "${repName}" (${selectedFormat}) for ${range}`);
    }, 700);
  }

  function handleExportCurrentView() {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      showToast(`Exported current consolidated overview (${range}) to XLSX`);
    }, 600);
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
            Reports and intelligence
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Export operational, financial, customer and growth reports based on completed and collected activity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Range Selector */}
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as Range)}
            className="rounded-lg border border-border bg-dark px-3 py-2 text-xs font-semibold text-cream outline-none focus:border-orange/60"
          >
            {RANGES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          {/* Export Current View */}
          <button
            onClick={handleExportCurrentView}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-dark2 px-3.5 py-2 text-xs font-bold text-cream hover:bg-dark hover:border-orange/40 transition-colors"
          >
            <svg className="w-3.5 h-3.5 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export current view
          </button>
        </div>
      </div>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-dark p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">Total Revenue ({range})</p>
          <p className="mt-1 text-2xl font-extrabold text-orange">{fmtRupee(stats.revenue)}</p>
          <p className="mt-1 text-[11px] text-emerald-400 font-medium">↑ +14.2% vs previous period</p>
        </div>
        <div className="rounded-xl border border-border bg-dark p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">Bookings Count</p>
          <p className="mt-1 text-2xl font-extrabold text-cream">{stats.bookings}</p>
          <p className="mt-1 text-[11px] text-emerald-400 font-medium">↑ 98% completed / paid</p>
        </div>
        <div className="rounded-xl border border-border bg-dark p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">Average Ticket</p>
          <p className="mt-1 text-2xl font-extrabold text-cream">₹{stats.avgTicket.toLocaleString("en-IN")}</p>
          <p className="mt-1 text-[11px] text-cream-dim">per slot booking</p>
        </div>
        <div className="rounded-xl border border-border bg-dark p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">Slot Occupancy</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-400">{stats.occupancy}%</p>
          <p className="mt-1 text-[11px] text-orange">Peak hours: 91%</p>
        </div>
      </div>

      {/* Daily Revenue Distribution Chart */}
      <div className="rounded-xl border border-border bg-dark p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm font-bold text-cream">Activity & Revenue Trend ({range})</p>
            <p className="text-xs text-cream-dim">Daily collections across offline and online bookings</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-cream-dim">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-orange" />
              Collections
            </span>
          </div>
        </div>

        <div className="flex items-end gap-1.5 h-24 w-full pt-2">
          {stats.daily.map((val, idx) => {
            const maxVal = Math.max(...stats.daily, 1);
            const pct = Math.max(8, Math.round((val / maxVal) * 100));
            return (
              <div key={idx} className="relative flex flex-1 flex-col items-center group h-full justify-end">
                <div
                  className="w-full rounded-t-[3px] bg-gradient-to-t from-orange/40 to-orange transition-all duration-200 group-hover:from-orange/70 group-hover:to-orange cursor-pointer"
                  style={{ height: `${pct}%` }}
                >
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 rounded bg-dark2 border border-border px-1.5 py-0.5 text-[10px] font-bold text-cream whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                    ₹{val.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2.5 flex justify-between text-[10px] text-cream-dim">
          <span>Start of period</span>
          <span>Today / End</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(["All", "Operations", "Financial", "Customer", "Growth"] as Category[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? "bg-orange text-ink font-bold shadow"
                  : "text-cream-dim hover:text-cream hover:bg-dark"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <p className="text-xs text-cream-dim hidden sm:block">
          Showing {filteredReports.length} reports
        </p>
      </div>

      {/* 4-Column Grid matching reference */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {filteredReports.map((report) => (
          <div
            key={report.id}
            className="flex flex-col justify-between rounded-xl border border-border bg-dark p-4 transition-all hover:border-orange/40 hover:shadow-lg"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-dark2 text-xl">
                  {report.icon}
                </div>
                {report.badge ? (
                  <span className="rounded-full border border-orange/40 bg-orange/10 px-2 py-0.5 text-[10px] font-semibold text-orange">
                    {report.badge}
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-cream-dim uppercase tracking-wider">
                    {report.category}
                  </span>
                )}
              </div>
              <h3 className="mt-3 text-sm font-bold text-cream">{report.title}</h3>
              <p className="mt-1.5 text-xs text-cream-dim leading-relaxed min-h-[3.5rem]">
                {report.desc}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between">
              <span className="text-[10px] text-cream-dim">
                {report.formats.join(" · ")}
              </span>
              <button
                onClick={() => handleOpenGenerate(report)}
                className="rounded-lg bg-orange px-3 py-1.5 text-xs font-bold text-ink hover-accent-lift transition-transform active:scale-95"
              >
                Generate
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Generate / Export Modal */}
      {generatingReport && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-dark2 p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{generatingReport.icon}</span>
                <div>
                  <h3 className="text-base font-bold text-cream">{generatingReport.title}</h3>
                  <p className="text-xs text-cream-dim">{generatingReport.category} Intelligence</p>
                </div>
              </div>
              <button
                onClick={() => setGeneratingReport(null)}
                className="rounded-lg p-1.5 text-cream-dim hover:text-cream hover:bg-dark transition-colors"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-xs text-cream-dim leading-relaxed">
              {generatingReport.desc}
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                  Time Period
                </label>
                <select
                  value={range}
                  onChange={(e) => setRange(e.target.value as Range)}
                  className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-sm text-cream outline-none focus:border-orange/60"
                >
                  {RANGES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                  Export Format
                </label>
                <div className="mt-1 flex gap-2">
                  {generatingReport.formats.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setSelectedFormat(fmt)}
                      className={`flex-1 rounded-lg border py-2 text-xs font-bold transition-all ${
                        selectedFormat === fmt
                          ? "border-orange bg-orange/15 text-orange"
                          : "border-border bg-dark text-cream-dim hover:text-cream"
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-dark/60 p-3 text-[11px] text-cream-dim">
                💡 Includes header timestamps, venue GST details, verified checksum, and timezone tags (IST).
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-border">
              <button
                onClick={() => setGeneratingReport(null)}
                className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-cream-dim hover:text-cream"
              >
                Cancel
              </button>
              <button
                onClick={handleExportConfirm}
                disabled={isExporting}
                className="inline-flex items-center gap-2 rounded-lg bg-orange px-5 py-2 text-xs font-bold text-ink hover-accent-lift disabled:opacity-50"
              >
                {isExporting ? "Compiling..." : `Download ${selectedFormat}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-xl border border-emerald-500/40 bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2"
        >
          <span className="text-emerald-400 font-bold mr-2">✓</span>
          {toast}
        </div>
      )}
    </div>
  );
}
