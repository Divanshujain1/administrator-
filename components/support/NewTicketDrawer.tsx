"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  type SupportTicket,
  type TicketPriority,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type NewTicketDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: Omit<SupportTicket, "id">) => void;
};

export default function NewTicketDrawer({ open, onClose, onCreate }: NewTicketDrawerProps) {
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>(TICKET_CATEGORIES[0]);
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setSubject("");
    setCategory(TICKET_CATEGORIES[0]);
    setPriority("Medium");
    setDescription("");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function submit() {
    if (!subject.trim()) {
      setError("Subject is required.");
      return;
    }
    if (!description.trim()) {
      setError("Description is required.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    onCreate({
      subject: subject.trim(),
      category,
      priority,
      description: description.trim(),
      status: "Open",
      date: "Just now",
      created: today,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-ticket-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="new-ticket-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              New Ticket
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Log a local support request.</p>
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
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="nt-subject">
              Subject
            </label>
            <input
              id="nt-subject"
              className={inputField}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Invoice GST mismatch"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="nt-category">
                Category
              </label>
              <OperateSelect
                id="nt-category"
                className={field}
                value={category}
                onChange={setCategory}
                options={TICKET_CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="nt-priority">
                Priority
              </label>
              <OperateSelect
                id="nt-priority"
                className={field}
                value={priority}
                onChange={(value) => setPriority(value as TicketPriority)}
                options={TICKET_PRIORITIES.map((p) => ({ value: p, label: p }))}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="nt-desc">
              Description
            </label>
            <textarea
              id="nt-desc"
              rows={5}
              className={`${inputField} resize-none`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What happened?"
            />
          </div>
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Create Ticket
          </button>
        </div>
      </aside>
    </div>
  );
}
