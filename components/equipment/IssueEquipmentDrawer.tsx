"use client";

import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { EquipmentItem } from "./mockData";

const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type IssueEquipmentDrawerProps = {
  item: EquipmentItem | null;
  onClose: () => void;
  onIssue: (id: string, quantity: number, issuedTo: string) => void;
};

export default function IssueEquipmentDrawer({
  item,
  onClose,
  onIssue,
}: IssueEquipmentDrawerProps) {
  const [quantity, setQuantity] = useState("1");
  const [issuedTo, setIssuedTo] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(item));

  useEffect(() => {
    if (!item) return;
    setQuantity("1");
    setIssuedTo("");
    setNotes("");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;
  const current = item;

  function submit() {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < 1) {
      setError("Issue at least 1 unit.");
      return;
    }
    if (qty > current.available) {
      setError(`Only ${current.available} available.`);
      return;
    }
    if (!issuedTo.trim()) {
      setError("Issued to is required.");
      return;
    }
    onIssue(current.id, qty, issuedTo.trim());
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-equipment-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="issue-equipment-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Issue Equipment
            </h2>
            <p className="mt-1 text-sm text-cream-dim">
              {item.name} · {item.available} available
            </p>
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
            <label className={labelCls} htmlFor="ie-qty">
              Quantity
            </label>
            <input
              id="ie-qty"
              type="number"
              min={1}
              max={item.available}
              className={inputField}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ie-to">
              Issued to
            </label>
            <input
              id="ie-to"
              className={inputField}
              value={issuedTo}
              onChange={(e) => setIssuedTo(e.target.value)}
              placeholder="Player or staff name"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ie-notes">
              Notes
            </label>
            <textarea
              id="ie-notes"
              rows={3}
              className={`${inputField} resize-none`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional issue notes"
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
            Issue
          </button>
        </div>
      </aside>
    </div>
  );
}
