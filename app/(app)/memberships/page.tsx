"use client";
import { useState, useMemo } from "react";

const MEMBERSHIPS = [
  { id: "MEM-001", customer: "Rohan Mehta", plan: "Gold Annual", status: "Active", expires: "2027-09-20", usage: "45 / 100 hrs" },
  { id: "MEM-002", customer: "Ananya Kulkarni", plan: "Silver Monthly", status: "Expiring soon", expires: "2026-09-30", usage: "8 / 10 hrs" },
  { id: "MEM-003", customer: "Vikram Singhania", plan: "Weekend Pass", status: "Expired", expires: "2026-08-01", usage: "10 / 10 hrs" },
  { id: "MEM-004", customer: "Priya Sharma", plan: "Gold Annual", status: "Active", expires: "2027-01-15", usage: "12 / 100 hrs" },
];

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Expiring soon": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  Expired: "bg-red-500/15 text-red-400 border border-red-500/30",
};

export default function MembershipsPage() {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => MEMBERSHIPS.filter(m => 
    m.customer.toLowerCase().includes(search.toLowerCase()) || m.plan.toLowerCase().includes(search.toLowerCase())
  ), [search]);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Memberships</h1>
          <p className="mt-1 text-sm text-cream-dim">Passbooks, usage limits, renewals and retention.</p>
        </div>
        <button onClick={() => window.alert('Opening Sell Membership form...')} className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start">
          + Sell Membership
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">Active Members</p>
          <p className="mt-2 text-2xl font-extrabold text-cream" style={{ fontFamily: "var(--font-syne)" }}>425</p>
        </div>
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">Expiring Next 30 Days</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-400" style={{ fontFamily: "var(--font-syne)" }}>42</p>
        </div>
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">Monthly Recurring Rev</p>
          <p className="mt-2 text-2xl font-extrabold text-orange" style={{ fontFamily: "var(--font-syne)" }}>₹1,25,000</p>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Issued Passbooks</p>
          <div className="relative">
            <input type="text" placeholder="Search members…" value={search} onChange={e => setSearch(e.target.value)}
              className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["ID", "MEMBER", "PLAN", "USAGE", "EXPIRES", "STATUS", ""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(m => (
                <tr key={m.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4 font-mono text-xs text-orange">{m.id}</td>
                  <td className="px-5 py-4 font-bold text-cream">{m.customer}</td>
                  <td className="px-5 py-4 text-cream-dim">{m.plan}</td>
                  <td className="px-5 py-4 text-cream-dim">{m.usage}</td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">{m.expires}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[m.status]}`}>{m.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => window.alert(`Managing membership ${m.id}...`)} className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream">
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
