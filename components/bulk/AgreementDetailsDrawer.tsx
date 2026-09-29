"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { BulkAgreement } from "./mockData";

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Confirmed: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  Draft: "bg-border text-cream-dim border border-border",
};

type AgreementDetailsDrawerProps = {
  agreement: BulkAgreement | null;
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

export default function AgreementDetailsDrawer({ agreement, onClose }: AgreementDetailsDrawerProps) {
  useBodyScrollLock(Boolean(agreement));

  useEffect(() => {
    if (!agreement) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [agreement, onClose]);

  if (!agreement) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="agreement-details-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="agreement-details-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Agreement Details
            </h2>
            <p className="mt-1 text-sm text-cream-dim">{agreement.id}</p>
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
            <p className="text-lg font-bold text-cream">{agreement.client}</p>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[agreement.status]}`}
            >
              {agreement.status}
            </span>
          </div>
          <Row label="Type" value={agreement.type} />
          <Row label="Schedule" value={agreement.dates} />
          <Row label="Start date" value={agreement.startDate} />
          <Row label="End date" value={agreement.endDate} />
          <Row label="Time" value={agreement.time || "—"} />
          <Row label="Courts locked" value={agreement.courts} />
          <Row label="Contract value" value={`₹${agreement.amount.toLocaleString("en-IN")}`} />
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
