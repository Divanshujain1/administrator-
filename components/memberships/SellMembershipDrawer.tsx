"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  MEMBERSHIP_PLANS,
  addDays,
  type Membership,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type SellMembershipDrawerProps = {
  open: boolean;
  customers: string[];
  onClose: () => void;
  onCreate: (draft: Omit<Membership, "id">) => void;
};

export default function SellMembershipDrawer({
  open,
  customers,
  onClose,
  onCreate,
}: SellMembershipDrawerProps) {
  const [customer, setCustomer] = useState("");
  const [plan, setPlan] = useState<string>(MEMBERSHIP_PLANS[0].name);
  const [startDate, setStartDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setCustomer(customers[0] ?? "");
    setPlan(MEMBERSHIP_PLANS[0].name);
    setStartDate(new Date().toISOString().slice(0, 10));
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, customers, onClose]);

  if (!open) return null;

  const selectedPlan = MEMBERSHIP_PLANS.find((p) => p.name === plan) ?? MEMBERSHIP_PLANS[0];
  const expires = startDate ? addDays(startDate, selectedPlan.days) : "";

  function submit() {
    if (!customer) {
      setError("Customer is required.");
      return;
    }
    if (!startDate) {
      setError("Start date is required.");
      return;
    }
    onCreate({
      customer,
      plan,
      status: "Active",
      startDate,
      expires,
      usage: selectedPlan.usage,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="sell-membership-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="sell-membership-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Sell Membership
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Issue a passbook from existing plans.</p>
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
            <label className={labelCls} htmlFor="sm-customer">
              Customer
            </label>
            <OperateSelect
              id="sm-customer"
              className={field}
              value={customer}
              onChange={setCustomer}
              options={customers.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="sm-plan">
              Membership plan
            </label>
            <OperateSelect
              id="sm-plan"
              className={field}
              value={plan}
              onChange={setPlan}
              options={MEMBERSHIP_PLANS.map((p) => ({ value: p.name, label: p.name }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="sm-start">
              Start date
            </label>
            <input
              id="sm-start"
              type="date"
              className={inputField}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="sm-end">
              End date
            </label>
            <input id="sm-end" type="date" className={inputField} value={expires} readOnly />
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
            Sell Membership
          </button>
        </div>
      </aside>
    </div>
  );
}
