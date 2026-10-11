"use client";

import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { STAFF_PERMISSIONS, type StaffMember } from "./mockData";

type StaffPermissionsDrawerProps = {
  staff: StaffMember | null;
  onClose: () => void;
  onSave: (id: string, permissions: string[]) => void;
};

export default function StaffPermissionsDrawer({
  staff,
  onClose,
  onSave,
}: StaffPermissionsDrawerProps) {
  const [selected, setSelected] = useState<string[]>([]);
  useBodyScrollLock(Boolean(staff));

  useEffect(() => {
    if (!staff) return;
    const perms = Array.isArray(staff.permissions)
      ? staff.permissions
      : staff.permissions && typeof staff.permissions === "object"
      ? Object.keys(staff.permissions).filter((k) => Boolean((staff.permissions as Record<string, unknown>)[k]))
      : defaultPermissionsForRole(staff.role);
    setSelected([...perms]);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [staff, onClose]);

  if (!staff) return null;

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-permissions-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="staff-permissions-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Permissions
            </h2>
            <p className="mt-1 text-sm text-cream-dim">
              {staff.name} · {staff.role}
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

        <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4">
          <p className="text-xs text-cream-dim">
            Mock access for this role. Changes stay on this device only.
          </p>
          {STAFF_PERMISSIONS.map((perm) => {
            const checked = selected.includes(perm.id);
            return (
              <label
                key={perm.id}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-dark2 px-3 py-3"
              >
                <span className="text-sm font-semibold text-cream">{perm.label}</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(perm.id)}
                  className="h-4 w-4 accent-[var(--orange)]"
                />
              </label>
            );
          })}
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
            onClick={() => onSave(staff.id, selected)}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Save Permissions
          </button>
        </div>
      </aside>
    </div>
  );
}
