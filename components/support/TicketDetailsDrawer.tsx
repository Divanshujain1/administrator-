"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { SupportTicket } from "./mockData";

type TicketDetailsDrawerProps = {
  ticket: SupportTicket | null;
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

export default function TicketDetailsDrawer({ ticket, onClose }: TicketDetailsDrawerProps) {
  useBodyScrollLock(Boolean(ticket));

  useEffect(() => {
    if (!ticket) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ticket, onClose]);

  if (!ticket) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-details-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="ticket-details-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Ticket Details
            </h2>
            <p className="mt-1 text-sm text-cream-dim">{ticket.id}</p>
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
          <Row label="Subject" value={ticket.subject} />
          <Row label="Category" value={ticket.category} />
          <Row label="Priority" value={ticket.priority} />
          <Row label="Status" value={ticket.status} />
          <Row label="Created" value={ticket.created} />
          <Row label="Updated" value={ticket.date} />
          <div className="rounded-lg border border-border bg-dark2 px-3 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-cream-dim">
              Description
            </p>
            <p className="mt-2 text-sm leading-relaxed text-cream">{ticket.description}</p>
          </div>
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
