"use client";
import { useState } from "react";

const INTEGRATIONS = [
  { id: "INT-1", name: "Razorpay", category: "Payments", desc: "Accept UPI, Cards, and Netbanking online.", status: "Connected" },
  { id: "INT-2", name: "WhatsApp Business API", category: "Messaging", desc: "Automated booking confirmations and OTPs.", status: "Connected" },
  { id: "INT-3", name: "Tally ERP 9", category: "Accounting", desc: "Sync daily sales, invoices and receipts.", status: "Disconnected" },
  { id: "INT-4", name: "Mailchimp", category: "Marketing", desc: "Sync customer lists for email campaigns.", status: "Disconnected" },
  { id: "INT-5", name: "Google Analytics 4", category: "Analytics", desc: "Track booking conversions on your domain.", status: "Connected" },
  { id: "INT-6", name: "Biometric Access", category: "Hardware", desc: "Turnstile integration for memberships.", status: "Beta" },
];

export default function IntegrationsPage() {
  const [search, setSearch] = useState("");
  const filtered = INTEGRATIONS.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Integrations</h1>
          <p className="mt-1 text-sm text-cream-dim">Connect VenueOS with your favorite third-party tools.</p>
        </div>
        <div className="relative mt-4 sm:mt-0">
          <input type="text" placeholder="Search integrations…" value={search} onChange={e => setSearch(e.target.value)}
            className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(int => (
          <div key={int.id} className="rounded-xl border border-border bg-dark p-6 flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
              <span className="inline-flex items-center rounded bg-dark2 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cream-dim border border-border">
                {int.category}
              </span>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                int.status === 'Connected' ? 'bg-emerald-500/15 text-emerald-400' : 
                int.status === 'Beta' ? 'bg-purple-500/15 text-purple-400' : 
                'bg-border text-cream-dim'
              }`}>
                {int.status}
              </span>
            </div>
            <h3 className="text-lg font-bold text-cream mb-2" style={{ fontFamily: "var(--font-syne)" }}>{int.name}</h3>
            <p className="text-sm text-cream-dim flex-1 mb-6">{int.desc}</p>
            <button onClick={() => window.alert(`${int.status === 'Connected' ? 'Disconnecting' : 'Connecting'} ${int.name}...`)} className={`w-full rounded-lg py-2.5 text-sm font-bold transition-all ${
              int.status === 'Connected' 
                ? 'border border-border bg-dark2 text-cream hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30'
                : 'bg-orange text-ink hover-accent-lift'
            }`}>
              {int.status === 'Connected' ? 'Disconnect' : 'Connect'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
