"use client";
import { useState } from "react";

const PAYMENTS = [
  {
    id: "PAY-9001",
    booking: "BK-24031",
    customer: "Rohan Mehta",
    method: "UPI",
    ref: "razor_72HH1",
    date: "2026-09-18",
    amount: 2400,
    status: "Reconciled",
  },
  {
    id: "PAY-9002",
    booking: "BK-24032",
    customer: "Ananya Kulkarni",
    method: "Membership credit",
    ref: "MEM-220",
    date: "2026-09-18",
    amount: 650,
    status: "Reconciled",
  },
  {
    id: "PAY-9003",
    booking: "BK-24033",
    customer: "BluePeak Technologies",
    method: "Bank transfer",
    ref: "UTR984221",
    date: "2026-09-18",
    amount: 2800,
    status: "Pending review",
  },
  {
    id: "PAY-9004",
    booking: "BB-1007",
    customer: "BluePeak Technologies",
    method: "Bank transfer",
    ref: "UTR981004",
    date: "2026-09-11",
    amount: 24000,
    status: "Reconciled",
  },
  {
    id: "PAY-9005",
    booking: "BK-24034",
    customer: "Vikram Singhania",
    method: "Cash",
    ref: "CASH-09-18",
    date: "2026-09-18",
    amount: 1200,
    status: "Reconciled",
  },
  {
    id: "PAY-9006",
    booking: "BK-24035",
    customer: "Priya Sharma",
    method: "UPI",
    ref: "razor_82KK9",
    date: "2026-09-17",
    amount: 800,
    status: "Reconciled",
  },
  {
    id: "PAY-9007",
    booking: "BK-24036",
    customer: "Abhishek Joshi",
    method: "Split pay",
    ref: "SPLIT-441",
    date: "2026-09-17",
    amount: 1000,
    status: "Pending review",
  },
  {
    id: "PAY-9008",
    booking: "BK-24037",
    customer: "Meera Iyer",
    method: "Card",
    ref: "HDFC_CC_5512",
    date: "2026-09-16",
    amount: 3600,
    status: "Refund pending",
  },
];

const STATUS_STYLES: Record<string, string> = {
  Reconciled: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Pending review": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  "Refund pending": "bg-red-500/15 text-red-400 border border-red-500/30",
};

const STAT_CARDS = [
  {
    label: "Collected Today",
    value: "₹5,850",
    sub: "+12% vs yesterday",
    color: "text-cream",
    icon: "₹",
  },
  {
    label: "Pending Reconciliation",
    value: "2",
    sub: "Needs attention",
    color: "text-amber-400",
    icon: "⏳",
  },
  {
    label: "Cash Drawer",
    value: "₹3,250",
    sub: "Counted at 10:00 AM",
    color: "text-cream",
    icon: "🏧",
  },
  {
    label: "Online Share",
    value: "74%",
    sub: "UPI + Card + Net",
    color: "text-orange",
    icon: "📱",
  },
  {
    label: "Refund Pending",
    value: "₹650",
    sub: "1 transaction",
    color: "text-red-400",
    icon: "↩",
  },
];

export default function PaymentsPage() {
  const [search, setSearch] = useState("");
  const filtered = PAYMENTS.filter(
    (p) =>
      p.customer.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase()) ||
      p.method.toLowerCase().includes(search.toLowerCase()),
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
            Payments &amp; Reconciliation
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Record UPI, QR, card, cash, bank transfer, membership and split
            payments.
          </p>
        </div>
        <div className="flex items-center gap-2.5 mt-4 sm:mt-0">
          <button className="rounded-[3px] border border-border bg-dark2 px-4 py-2.5 text-sm font-semibold text-cream-dim transition-all hover:border-orange/50 hover:text-cream">
            Show Collection QR
          </button>
          <button className="rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift">
            + Record Payment
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STAT_CARDS.map((c) => (
          <div
            key={c.label}
            className="rounded-lg border border-border bg-dark p-4 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
                {c.label}
              </p>
              <span className="text-base">{c.icon}</span>
            </div>
            <p
              className={`text-2xl font-extrabold ${c.color}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {c.value}
            </p>
            <p className="text-[11px] text-cream-dim">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Table card */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        {/* Table toolbar */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">All Transactions</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search payments…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50 focus:ring-1 focus:ring-orange/20"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
                🔍
              </span>
            </div>
            <select className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none focus:border-orange/50">
              <option>All methods</option>
              <option>UPI</option>
              <option>Cash</option>
              <option>Card</option>
              <option>Bank transfer</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  "PAYMENT",
                  "BOOKING",
                  "CUSTOMER",
                  "METHOD",
                  "REFERENCE",
                  "DATE",
                  "AMOUNT",
                  "STATUS",
                  "",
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
              {filtered.map((p, i) => (
                <tr
                  key={p.id}
                  className="border-b border-border transition-colors hover:bg-dark2"
                >
                  <td className="px-5 py-4 font-bold text-cream">{p.id}</td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">
                    {p.booking}
                  </td>
                  <td className="px-5 py-4 text-cream">{p.customer}</td>
                  <td className="px-5 py-4 text-cream-dim">{p.method}</td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">
                    {p.ref}
                  </td>
                  <td className="px-5 py-4 text-cream-dim">{p.date}</td>
                  <td className="px-5 py-4 font-bold text-cream">
                    ₹{p.amount.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[p.status] ?? ""}`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream">
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="border-t border-border px-5 py-3 flex items-center justify-between">
          <p className="text-xs text-cream-dim">
            Showing {filtered.length} of {PAYMENTS.length} transactions
          </p>
          <p className="text-xs font-bold text-orange">
            Total: ₹
            {filtered.reduce((s, p) => s + p.amount, 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>
    </div>
  );
}
