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

type UpdateTaskDrawerProps = {
  task: MaintenanceTask | null;
  onClose: () => void;
  onSave: (id: string, patch: Omit<MaintenanceTask, "id">) => void;
};

export default function UpdateTaskDrawer({ task, onClose, onSave }: UpdateTaskDrawerProps) {
  const [asset, setAsset] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [due, setDue] = useState("");
  const [assignee, setAssignee] = useState<string>(TASK_ASSIGNEES[0]);
  const [status, setStatus] = useState<TaskStatus>("Open");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(task));

  useEffect(() => {
    if (!task) return;
    setAsset(task.asset);
    setPriority(task.priority);
    setDue(task.due);
    setAssignee(task.assignee);
    setStatus(task.status);
    setNotes(task.notes);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [task, onClose]);

  if (!task) return null;
  const current = task;

  const assigneeOptions = TASK_ASSIGNEES.includes(current.assignee as (typeof TASK_ASSIGNEES)[number])
    ? TASK_ASSIGNEES
    : [current.assignee, ...TASK_ASSIGNEES];

  function submit() {
    if (!asset.trim()) {
      setError("Task / asset is required.");
      return;
    }
    if (!due) {
      setError("Due date is required.");
      return;
    }
    onSave(current.id, {
      asset: asset.trim(),
      priority,
      due,
      assignee,
      status,
      notes: notes.trim(),
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-task-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="update-task-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Update Task
            </h2>
            <p className="mt-1 text-sm text-cream-dim">{task.id}</p>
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
            <label className={labelCls} htmlFor="ut-asset">
              Task / asset
            </label>
            <input
              id="ut-asset"
              className={inputField}
              value={asset}
              onChange={(e) => setAsset(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ut-priority">
                Priority
              </label>
              <OperateSelect
                id="ut-priority"
                className={field}
                value={priority}
                onChange={(value) => setPriority(value as TaskPriority)}
                options={TASK_PRIORITIES.map((p) => ({ value: p, label: p }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ut-status">
                Status
              </label>
              <OperateSelect
                id="ut-status"
                className={field}
                value={status}
                onChange={(value) => setStatus(value as TaskStatus)}
                options={TASK_STATUSES.map((s) => ({ value: s, label: s }))}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="ut-assignee">
              Assignee
            </label>
            <OperateSelect
              id="ut-assignee"
              className={field}
              value={assignee}
              onChange={setAssignee}
              options={assigneeOptions.map((a) => ({ value: a, label: a }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ut-due">
              Due date
            </label>
            <input
              id="ut-due"
              type="date"
              className={inputField}
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ut-notes">
              Description
            </label>
            <textarea
              id="ut-notes"
              rows={3}
              className={`${inputField} resize-none`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
            Save Changes
          </button>
        </div>
      </aside>
    </div>
  );
}
