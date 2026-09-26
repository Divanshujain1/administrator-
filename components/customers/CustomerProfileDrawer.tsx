"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { Customer } from "./mockData";

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "At Risk": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  VIP: "bg-purple-500/15 text-purple-400 border border-purple-500/30",
  Churned: "bg-red-500/15 text-red-400 border border-red-500/30",
};

function fmt(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

type CustomerProfileDrawerProps = {
  customer: Customer | null;
  onClose: () => void;
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-dark2 px-3 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-cream-dim">{label}</p>
      <p className="mt-1 text-sm font-semibold text-cream">{value}</p>
    </div>
  );
}

export default function CustomerProfileDrawer({ customer, onClose }: CustomerProfileDrawerProps) {
  useBodyScrollLock(Boolean(customer));

  useEffect(() => {
    if (!customer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [customer, onClose]);

  if (!customer) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-profile-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="customer-profile-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Customer Profile
            </h2>
            <p className="mt-1 text-sm text-cream-dim">{customer.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border px-2 py-1 text-sm text-cream-dim hover:text-cream"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-lg font-bold text-cream">{customer.name}</p>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[customer.status]}`}
            >
              {customer.status}
            </span>
          </div>
          <Row label="Phone" value={customer.phone} />
          <Row label="Email" value={customer.email || "—"} />
          {customer.sport ? <Row label="Sport" value={customer.sport} /> : null}
          {customer.skillLevel ? <Row label="Skill level" value={customer.skillLevel} /> : null}
          <Row label="Lifetime spend" value={fmt(customer.totalSpend)} />
          <Row label="Last visit" value={customer.lastVisit} />
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
