"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  TASK_ASSIGNEES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type MaintenanceTask,
  type TaskPriority,
  type TaskStatus,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CreateTaskDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: Omit<MaintenanceTask, "id">) => void;
};

type FormState = {
  asset: string;
  priority: TaskPriority;
  due: string;
  assignee: string;
  status: TaskStatus;
  notes: string;
};

function emptyForm(): FormState {
  return {
    asset: "",
    priority: "Medium",
    due: new Date().toISOString().slice(0, 10),
    assignee: TASK_ASSIGNEES[0],
    status: "Open",
    notes: "",
  };
}

export default function CreateTaskDrawer({ open, onClose, onCreate }: CreateTaskDrawerProps) {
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
    if (!form.asset.trim()) {
      setError("Task / asset is required.");
      return;
    }
    if (!form.due) {
      setError("Due date is required.");
      return;
    }
    onCreate({
      asset: form.asset.trim(),
      priority: form.priority,
      due: form.due,
      assignee: form.assignee,
      status: form.status,
      notes: form.notes.trim(),
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="create-task-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Create Task
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Schedule preventive or repair work.</p>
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
            <label className={labelCls} htmlFor="ct-asset">
              Task / asset
            </label>
            <input
              id="ct-asset"
              className={inputField}
              value={form.asset}
              onChange={(e) => set("asset", e.target.value)}
              placeholder="e.g. Court 3 net replacement"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ct-priority">
                Priority
              </label>
              <OperateSelect
                id="ct-priority"
                className={field}
                value={form.priority}
                onChange={(priority) => set("priority", priority as TaskPriority)}
                options={TASK_PRIORITIES.map((p) => ({ value: p, label: p }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ct-status">
                Status
              </label>
              <OperateSelect
                id="ct-status"
                className={field}
                value={form.status}
                onChange={(status) => set("status", status as TaskStatus)}
                options={TASK_STATUSES.map((s) => ({ value: s, label: s }))}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="ct-assignee">
              Assignee
            </label>
            <OperateSelect
              id="ct-assignee"
              className={field}
              value={form.assignee}
              onChange={(assignee) => set("assignee", assignee)}
              options={TASK_ASSIGNEES.map((a) => ({ value: a, label: a }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ct-due">
              Due date
            </label>
            <input
              id="ct-due"
              type="date"
              className={inputField}
              value={form.due}
              onChange={(e) => set("due", e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ct-notes">
              Description
            </label>
            <textarea
              id="ct-notes"
              rows={3}
              className={`${inputField} resize-none`}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Staff-facing details"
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
            Create Task
          </button>
        </div>
      </aside>
    </div>
  );
}
