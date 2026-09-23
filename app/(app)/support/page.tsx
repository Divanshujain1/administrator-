"use client";
import { useState } from "react";

const TICKETS = [
  { id: "TK-4021", subject: "WhatsApp OTP not delivering", status: "Open", priority: "High", date: "2 hrs ago" },
  { id: "TK-4020", subject: "GST Registration update request", status: "In Progress", priority: "Medium", date: "1 day ago" },
  { id: "TK-4015", subject: "Refund for BK-24012 failed", status: "Resolved", priority: "High", date: "3 days ago" },
];

export default function SupportPage() {
  const [search, setSearch] = useState("");
  const filtered = TICKETS.filter(t => t.subject.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Help & Support</h1>
          <p className="mt-1 text-sm text-cream-dim">Create support tickets, view documentation, and get onboarding help.</p>
        </div>
        <button onClick={() => window.alert('Opening New Ticket form...')} className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start">
          + New Ticket
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="col-span-2 rounded-lg border border-border bg-dark overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <p className="text-sm font-bold text-cream">Your Support Tickets</p>
            <input type="text" placeholder="Search tickets…" value={search} onChange={e => setSearch(e.target.value)}
              className="w-40 rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream outline-none focus:border-orange/50" />
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["ID", "SUBJECT", "STATUS", "PRIORITY", "UPDATED"].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className="border-b border-border transition-colors hover:bg-dark2 cursor-pointer">
                    <td className="px-5 py-4 font-mono text-xs text-orange">{t.id}</td>
                    <td className="px-5 py-4 font-bold text-cream">{t.subject}</td>
                    <td className="px-5 py-4 text-xs">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-bold ${
                        t.status === 'Open' ? 'bg-amber-500/15 text-amber-400' :
                        t.status === 'Resolved' ? 'bg-emerald-500/15 text-emerald-400' :
                        'bg-blue-500/15 text-blue-400'
                      }`}>{t.status}</span>
                    </td>
                    <td className="px-5 py-4 text-cream-dim text-xs">{t.priority}</td>
                    <td className="px-5 py-4 text-cream-dim text-xs">{t.date}</td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-cream-dim">No tickets found</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="rounded-xl border border-border bg-dark p-6">
            <h3 className="text-lg font-bold text-cream mb-2" style={{ fontFamily: "var(--font-syne)" }}>Contact Account Manager</h3>
            <p className="text-sm text-cream-dim mb-4">For urgent business queries or escalations, contact your dedicated account manager.</p>
            <p className="font-bold text-cream mb-1">Riya Desai</p>
            <p className="text-sm text-cream-dim">riya.d@pacevenue.com</p>
            <p className="text-sm text-cream-dim">+91 99999 88888</p>
          </div>
          <div className="rounded-xl border border-border bg-dark p-6">
            <h3 className="text-lg font-bold text-cream mb-2" style={{ fontFamily: "var(--font-syne)" }}>Knowledge Base</h3>
            <p className="text-sm text-cream-dim mb-4">Read articles on how to set up your venue, configure GST, and more.</p>
            <button onClick={() => window.alert('Opening Knowledge Base...')} className="w-full rounded-lg border border-border bg-dark2 py-2.5 text-sm font-bold text-cream hover:bg-dark hover:border-orange/50 transition-colors">
              Browse Articles ↗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
