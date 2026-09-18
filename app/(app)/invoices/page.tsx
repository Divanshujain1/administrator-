"use client";
import { useState } from "react";

const INVOICES = [
  { id: "INV-26-1042", customer: "Rohan Mehta",           type: "B2C Invoice",     taxable: 2034,  gst: 366,  total: 2400,  status: "Paid",           date: "2026-09-18" },
  { id: "INV-26-1043", customer: "BluePeak Technologies",  type: "B2B Tax Invoice", taxable: 20339, gst: 3661, total: 24000, status: "Partially paid", date: "2026-09-18" },
  { id: "CN-26-0014",  customer: "Ananya Kulkarni",        type: "Credit Note",     taxable: 551,   gst: 99,   total: 650,   status: "Issued",         date: "2026-09-16" },
  { id: "INV-26-1040", customer: "Vikram Singhania",       type: "B2C Invoice",     taxable: 1017,  gst: 183,  total: 1200,  status: "Paid",           date: "2026-09-15" },
  { id: "INV-26-1041", customer: "Phoenix Corporate Park", type: "B2B Tax Invoice", taxable: 42373, gst: 7627, total: 50000, status: "Paid",           date: "2026-09-12" },
  { id: "QT-26-0031",  customer: "SunSport Academy",       type: "Quotation",       taxable: 8475,  gst: 1525, total: 10000, status: "Sent",           date: "2026-09-11" },
  { id: "INV-26-1039", customer: "Priya Sharma",           type: "B2C Invoice",     taxable: 678,   gst: 122,  total: 800,   status: "Overdue",        date: "2026-09-05" },
];

const STATUS_STYLES: Record<string, string> = {
  "Paid":           "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Partially paid": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  "Issued":         "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "Sent":           "bg-purple-500/15 text-purple-400 border border-purple-500/30",
  "Overdue":        "bg-red-500/15 text-red-400 border border-red-500/30",
};

const TYPE_BADGE: Record<string, string> = {
  "B2C Invoice":     "bg-[#ff4500]/10 text-[#ff7a00] border border-[#ff4500]/30",
  "B2B Tax Invoice": "bg-blue-500/10 text-blue-300 border border-blue-500/30",
  "Credit Note":     "bg-purple-500/10 text-purple-300 border border-purple-500/30",
  "Quotation":       "bg-teal-500/10 text-teal-300 border border-teal-500/30",
};

const STATS = [
  { label: "Total Invoiced (Sep)",  value: "₹88,650", sub: "7 invoices",           color: "text-white" },
  { label: "GST Collected",         value: "₹13,583", sub: "Payable to Govt",      color: "text-[#ff4500]" },
  { label: "Paid & Settled",        value: "₹75,200", sub: "3 invoices cleared",   color: "text-emerald-400" },
  { label: "Outstanding",           value: "₹24,650", sub: "1 partially paid + 1 overdue", color: "text-amber-400" },
];

export default function InvoicesPage() {
  const [search, setSearch] = useState("");
  const filtered = INVOICES.filter(inv =>
    inv.customer.toLowerCase().includes(search.toLowerCase()) ||
    inv.id.toLowerCase().includes(search.toLowerCase()) ||
    inv.type.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-white" style={{ fontFamily: "var(--font-syne)" }}>
            Invoices &amp; GST
          </h1>
          <p className="mt-1 text-sm text-[#8f8f94]">Generate B2B/B2C invoices, receipts, credit notes and quotations.</p>
        </div>
        <button className="mt-4 sm:mt-0 rounded-[11px] bg-[#ff4500] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(255,69,0,0.35)] transition-all hover:opacity-90 hover:shadow-[0_0_30px_rgba(255,69,0,0.5)] self-start">
          + Create Invoice
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map(s => (
          <div key={s.label} className="rounded-[16px] border border-[#252525] bg-[#141416] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6f6f73]">{s.label}</p>
            <p className={`mt-2 text-2xl font-extrabold ${s.color}`} style={{ fontFamily: "var(--font-syne)" }}>{s.value}</p>
            <p className="mt-1 text-[11px] text-[#555]">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-[18px] border border-[#232323] bg-[#0f0f11] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1e1e1e] px-5 py-4">
          <p className="text-sm font-bold text-white">All Documents</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search invoices…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-52 rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-2 pl-8 text-xs text-white placeholder-[#555] outline-none focus:border-[#ff4500]/50 focus:ring-1 focus:ring-[#ff4500]/20"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555] text-xs">🔍</span>
            </div>
            <select className="rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-2 text-xs text-[#b8b8bc] outline-none focus:border-[#ff4500]/50">
              <option>All types</option>
              <option>B2C Invoice</option>
              <option>B2B Tax Invoice</option>
              <option>Credit Note</option>
              <option>Quotation</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["INVOICE","CUSTOMER","TYPE","DATE","TAXABLE","GST","TOTAL","STATUS",""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-[#555]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(inv => (
                <tr key={inv.id} className="border-b border-[#141416] transition-colors hover:bg-[#141416]">
                  <td className="px-5 py-4 font-bold font-mono text-[#ff4500]">{inv.id}</td>
                  <td className="px-5 py-4 text-[#d4d4d6]">{inv.customer}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TYPE_BADGE[inv.type] ?? ""}`}>
                      {inv.type}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-[#6f6f73]">{inv.date}</td>
                  <td className="px-5 py-4 text-[#b8b8bc]">₹{inv.taxable.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4 text-[#b8b8bc]">₹{inv.gst.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4 font-bold text-white">₹{inv.total.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[inv.status] ?? ""}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button className="rounded-[8px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-1.5 text-[11px] font-semibold text-[#b8b8bc] transition-all hover:border-[#ff4500]/40 hover:text-white">
                      View PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#1a1a1a] px-5 py-3 flex items-center justify-between">
          <p className="text-xs text-[#555]">Showing {filtered.length} of {INVOICES.length} documents</p>
          <p className="text-xs font-bold text-[#ff4500]">Total GST: ₹{filtered.reduce((s,i)=>s+i.gst,0).toLocaleString("en-IN")}</p>
        </div>
      </div>
    </div>
  );
}
