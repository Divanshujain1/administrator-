"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  AGREEMENT_FACILITIES,
  AGREEMENT_TYPES,
  formatAgreementDates,
  type AgreementType,
  type BulkAgreement,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type NewAgreementDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: Omit<BulkAgreement, "id">) => void;
};

export default function NewAgreementDrawer({ open, onClose, onCreate }: NewAgreementDrawerProps) {
  const [client, setClient] = useState("");
  const [type, setType] = useState<AgreementType>("Recurring");
  const [courts, setCourts] = useState<string>(AGREEMENT_FACILITIES[0]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [time, setTime] = useState("18:00");
  const [amount, setAmount] = useState("25000");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const today = new Date().toISOString().slice(0, 10);
    setClient("");
    setType("Recurring");
    setCourts(AGREEMENT_FACILITIES[0]);
    setStartDate(today);
    setEndDate(today);
    setTime("18:00");
    setAmount("25000");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function submit() {
    if (!client.trim()) {
      setError("Customer / company is required.");
      return;
    }
    if (!startDate || !endDate) {
      setError("Start and end dates are required.");
      return;
    }
    if (endDate < startDate) {
      setError("End date must be on or after the start date.");
      return;
    }
    onCreate({
      client: client.trim(),
      type,
      courts,
      startDate,
      endDate,
      time,
      dates: formatAgreementDates(startDate, endDate, time),
      amount: Number(amount) || 0,
      status: "Draft",
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-agreement-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="new-agreement-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              New Agreement
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Create a commercial or recurring booking.</p>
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
            <label className={labelCls} htmlFor="na-client">
              Customer / company
            </label>
            <input
              id="na-client"
              className={inputField}
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="e.g. Mumbai FC Academy"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="na-type">
                Booking type
              </label>
              <OperateSelect
                id="na-type"
                className={field}
                value={type}
                onChange={(value) => setType(value as AgreementType)}
                options={AGREEMENT_TYPES.map((t) => ({ value: t, label: t }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="na-facility">
                Facility
              </label>
              <OperateSelect
                id="na-facility"
                className={field}
                value={courts}
                onChange={setCourts}
                options={AGREEMENT_FACILITIES.map((f) => ({ value: f, label: f }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="na-start">
                Start date
              </label>
              <input
                id="na-start"
                type="date"
                className={inputField}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="na-end">
                End date
              </label>
              <input
                id="na-end"
                type="date"
                className={inputField}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="na-time">
                Time
              </label>
              <input
                id="na-time"
                type="time"
                className={inputField}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="na-amount">
                Contract value (₹)
              </label>
              <input
                id="na-amount"
                type="number"
                min={0}
                className={inputField}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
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
            Create Agreement
          </button>
        </div>
      </aside>
    </div>
  );
}
