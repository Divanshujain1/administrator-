"use client";
import { useState } from "react";

const BATCHES = [
  { id: "BCH-01", sport: "Football", group: "U-14 Boys", timing: "Mon/Wed/Fri 5 PM", coach: "Amit Jadhav", students: 24, max: 30, fee: 3500 },
  { id: "BCH-02", sport: "Badminton", group: "Adults Beginner", timing: "Tue/Thu 7 AM", coach: "Neha Patil", students: 12, max: 12, fee: 2000 },
  { id: "BCH-03", sport: "Cricket", group: "U-16 Elite", timing: "Weekends 8 AM", coach: "Hemant Bhatia", students: 18, max: 20, fee: 4000 },
];

export default function AcademiesPage() {
  const [search, setSearch] = useState("");
  const filtered = BATCHES.filter(b => b.sport.toLowerCase().includes(search.toLowerCase()) || b.group.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Academies & Coaching</h1>
          <p className="mt-1 text-sm text-cream-dim">Manage batches, attendance, coaches, and recurring fees.</p>
        </div>
        <button onClick={() => window.alert('Opening Create Batch form...')} className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start">
          + Create Batch
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[{l: "Active Batches", v: "8"}, {l: "Total Students", v: "142"}, {l: "Expected Monthly Revenue", v: "₹3,45,000", c: "text-emerald-400"}, {l: "Fee Defaulters", v: "12", c: "text-red-400"}].map(s => (
          <div key={s.l} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">{s.l}</p>
            <p className={`mt-2 text-2xl font-extrabold ${s.c || 'text-cream'}`} style={{ fontFamily: "var(--font-syne)" }}>{s.v}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Coaching Batches</p>
          <input type="text" placeholder="Search batches…" value={search} onChange={e => setSearch(e.target.value)}
            className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["BATCH", "SPORT", "COACH", "TIMINGS", "CAPACITY", "FEE/MO", ""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4 font-bold text-cream">{b.group} <span className="block text-[11px] font-mono text-cream-dim font-normal">{b.id}</span></td>
                  <td className="px-5 py-4 text-cream-dim">{b.sport}</td>
                  <td className="px-5 py-4 text-cream-dim">{b.coach}</td>
                  <td className="px-5 py-4 text-cream-dim">{b.timing}</td>
                  <td className="px-5 py-4">
                    <span className={`font-bold ${b.students >= b.max ? 'text-orange' : 'text-cream'}`}>{b.students} / {b.max}</span>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">₹{b.fee}</td>
                  <td className="px-5 py-4">
                    <button onClick={() => window.alert(`Managing roster for ${b.group}...`)} className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim hover:border-orange/40 hover:text-cream">
                      Manage Roster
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
