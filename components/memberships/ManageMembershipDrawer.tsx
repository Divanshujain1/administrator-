"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  MEMBERSHIP_STATUSES,
  type Membership,
  type MembershipStatus,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type ManageMembershipDrawerProps = {
  membership: Membership | null;
  onClose: () => void;
  onSave: (id: string, patch: Pick<Membership, "status" | "expires">) => void;
};

export default function ManageMembershipDrawer({
  membership,
  onClose,
  onSave,
}: ManageMembershipDrawerProps) {
  const [status, setStatus] = useState<MembershipStatus>("Active");
  const [expires, setExpires] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(membership));

  useEffect(() => {
    if (!membership) return;
    setStatus(membership.status);
    setExpires(membership.expires);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [membership, onClose]);

  if (!membership) return null;
  const current = membership;

  function submit() {
    if (!expires) {
      setError("Expiry date is required.");
      return;
    }
    onSave(current.id, { status, expires });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-membership-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="manage-membership-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Manage Membership
            </h2>
            <p className="mt-1 text-sm text-cream-dim">{current.id}</p>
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
          <div className="rounded-lg border border-border bg-dark2 px-3 py-3 text-sm text-cream-dim">
            <p className="font-semibold text-cream">{current.customer}</p>
            <p className="mt-1">{current.plan}</p>
            <p className="mt-1">Usage {current.usage}</p>
            <p className="mt-1">Started {current.startDate}</p>
          </div>
          <div>
            <label className={labelCls} htmlFor="mm-status">
              Status
            </label>
            <OperateSelect
              id="mm-status"
              className={field}
              value={status}
              onChange={(value) => setStatus(value as MembershipStatus)}
              options={MEMBERSHIP_STATUSES.map((s) => ({ value: s, label: s }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="mm-expires">
              Expires
            </label>
            <input
              id="mm-expires"
              type="date"
              className={inputField}
              value={expires}
              onChange={(e) => setExpires(e.target.value)}
            />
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
          <button
            type="button"
            onClick={submit}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Save Changes
          </button>
        </div>
      </aside>
    </div>
  );
}
