"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  STAFF_ROLES,
  STAFF_STATUSES,
  defaultPermissionsForRole,
  initialsFromName,
  type StaffMember,
  type StaffStatus,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type InviteStaffDrawerProps = {
  open: boolean;
  venueAccess: string;
  onClose: () => void;
  onCreate: (draft: Omit<StaffMember, "id">) => void;
};

type FormState = {
  name: string;
  email: string;
  phone: string;
  role: string;
  shift: string;
  status: StaffStatus;
};

function emptyForm(): FormState {
  return {
    name: "",
    email: "",
    phone: "",
    role: "Receptionist",
    shift: "Flexible",
    status: "Invited",
  };
}

export default function InviteStaffDrawer({
  open,
  venueAccess,
  onClose,
  onCreate,
}: InviteStaffDrawerProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setForm(emptyForm());
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function submit() {
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    if (!form.email.trim() && !form.phone.trim()) {
      setError("Email or phone is required.");
      return;
    }
    if (form.email.trim() && !form.email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    onCreate({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || "—",
      role: form.role,
      access: form.role === "Organisation Owner" ? "All venues" : venueAccess,
      shift: form.shift.trim() || "Flexible",
      status: form.status,
      avatar: initialsFromName(form.name),
      permissions: defaultPermissionsForRole(form.role),
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-staff-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="invite-staff-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Invite Staff
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Add a teammate to this venue.</p>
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
            <label className={labelCls} htmlFor="is-name">
              Name
            </label>
            <input
              id="is-name"
              className={inputField}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Priya Sharma"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="is-email">
              Email
            </label>
            <input
              id="is-email"
              type="email"
              className={inputField}
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="priya@venue.in"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="is-phone">
              Phone
            </label>
            <input
              id="is-phone"
              type="tel"
              className={inputField}
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+91 98765 00000"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="is-role">
              Role
            </label>
            <OperateSelect
              id="is-role"
              className={field}
              value={form.role}
              onChange={(role) => set("role", role)}
              options={STAFF_ROLES.map((role) => ({ value: role, label: role }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="is-shift">
              Shift
            </label>
            <input
              id="is-shift"
              className={inputField}
              value={form.shift}
              onChange={(e) => set("shift", e.target.value)}
              placeholder="e.g. 6 AM–3 PM"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="is-status">
              Status
            </label>
            <OperateSelect
              id="is-status"
              className={field}
              value={form.status}
              onChange={(status) => set("status", status as StaffStatus)}
              options={STAFF_STATUSES.map((status) => ({ value: status, label: status }))}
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
            Send Invite
          </button>
        </div>
      </aside>
    </div>
  );
}
