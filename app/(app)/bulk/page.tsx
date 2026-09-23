"use client";
import { useState } from "react";

const BULK = [
  { id: "BLK-1001", client: "Mumbai FC Academy", type: "Recurring", dates: "Every Mon/Wed (3mo)", courts: "Turf A, Turf B", amount: 45000, status: "Active" },
  { id: "BLK-1002", client: "TechCorp Annual Sports", type: "Event", dates: "2026-10-15 to 2026-10-16", courts: "All Courts", amount: 120000, status: "Confirmed" },
  { id: "BLK-1003", client: "Local League Qualifiers", type: "Event", dates: "2026-11-01", courts: "Turf C", amount: 15000, status: "Draft" },
];

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Confirmed: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  Draft: "bg-border text-cream-dim border border-border",
};

export default function BulkPage() {
  const [search, setSearch] = useState("");
  const filtered = BULK.filter(b => b.client.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Bulk Bookings</h1>
          <p className="mt-1 text-sm text-cream-dim">Commercial agreements, recurring slots, and full-venue lockouts.</p>
        </div>
        <button onClick={() => window.alert('New Agreement flow coming soon.')} className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start">
          + New Agreement
        </button>
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Commercial Agreements</p>
          <input type="text" placeholder="Search clients…" value={search} onChange={e => setSearch(e.target.value)}
            className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["ID", "CLIENT", "TYPE", "SCHEDULE", "COURTS LOCKED", "CONTRACT VALUE", "STATUS", ""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4 font-mono text-xs text-orange">{b.id}</td>
                  <td className="px-5 py-4 font-bold text-cream">{b.client}</td>
                  <td className="px-5 py-4 text-cream-dim">{b.type}</td>
                  <td className="px-5 py-4 text-cream-dim text-xs">{b.dates}</td>
                  <td className="px-5 py-4 text-cream-dim">{b.courts}</td>
                  <td className="px-5 py-4 font-bold text-cream">₹{b.amount.toLocaleString("en-IN")}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[b.status]}`}>{b.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => window.alert(`Viewing details for ${b.id}`)} className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim hover:border-orange/40 hover:text-cream">
                      Details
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
