"use client";

import { useEffect, useMemo, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";

export type SlotAction = {
  id: string;
  label: string;
};

export const SLOT_ACTIONS: SlotAction[] = [
  { id: "booking", label: "Regular / recurring booking" },
  { id: "block", label: "Block / maintenance" },
  { id: "open-match", label: "Open community match" },
  { id: "event", label: "Event / tournament" },
  { id: "class", label: "Class / coaching" },
  { id: "holiday", label: "Holiday closure" },
];

type FormState = {
  customer: string;
  players: string;
  recurring: boolean;
  notes: string;
  blockReason: string;
  blockKind: "Blocking" | "Maintenance";
  skillLevel: string;
  spots: string;
  eventName: string;
  capacity: string;
  className: string;
  coach: string;
  holidayTitle: string;
};

export type SlotFormState = FormState;

type SlotActionMenuProps = {
  open: boolean;
  title?: string;
  contextLabel?: string;
  onClose: () => void;
  onSelectAction: (action: SlotAction, form: FormState) => void;
};

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none placeholder:text-cream-dim accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

const EMPTY_FORM: FormState = {
  customer: "",
  players: "",
  recurring: false,
  notes: "",
  blockReason: "",
  blockKind: "Blocking",
  skillLevel: "All levels",
  spots: "8",
  eventName: "",
  capacity: "",
  className: "",
  coach: "",
  holidayTitle: "Venue closed",
};

function TypeFields({
  typeId,
  form,
  setForm,
}: {
  typeId: string;
  form: FormState;
  setForm: (next: FormState) => void;
}) {
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm({ ...form, [key]: value });

  if (typeId === "booking") {
    return (
      <div className="grid gap-3">
        <div>
          <label className={labelCls} htmlFor="slot-customer">
            Customer
          </label>
          <input
            id="slot-customer"
            className={inputField}
            value={form.customer}
            onChange={(e) => set("customer", e.target.value)}
            placeholder="Name or organisation"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="slot-players">
              Players
            </label>
            <input
              id="slot-players"
              type="number"
              min={1}
              className={inputField}
              value={form.players}
              onChange={(e) => set("players", e.target.value)}
              placeholder="e.g. 4"
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-cream">
              <input
                type="checkbox"
                checked={form.recurring}
                onChange={(e) => set("recurring", e.target.checked)}
                className="size-4 rounded border-border accent-orange"
              />
              Recurring series
            </label>
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="slot-booking-notes">
            Notes
          </label>
          <textarea
            id="slot-booking-notes"
            rows={2}
            className={`${field} resize-none`}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Optional booking notes"
          />
        </div>
        <p className="text-[11px] text-cream-dim">
          Creates a standard booking in this slot. Payment and check-in stay on the bookings
          workflow later.
        </p>
      </div>
    );
  }

  if (typeId === "block") {
    return (
      <div className="grid gap-3">
        <div>
          <label className={labelCls} htmlFor="slot-block-kind">
            Block type
          </label>
          <OperateSelect
            id="slot-block-kind"
            className={field}
            value={form.blockKind}
            onChange={(blockKind) => set("blockKind", blockKind as FormState["blockKind"])}
            options={[
              { value: "Blocking", label: "Facility block" },
              { value: "Maintenance", label: "Maintenance" },
            ]}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="slot-block-reason">
            Reason
          </label>
          <input
            id="slot-block-reason"
            className={inputField}
            value={form.blockReason}
            onChange={(e) => set("blockReason", e.target.value)}
            placeholder="e.g. Flooring repair"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="slot-block-notes">
            Notes
          </label>
          <textarea
            id="slot-block-notes"
            rows={2}
            className={`${field} resize-none`}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Staff-facing details"
          />
        </div>
        <p className="text-[11px] text-cream-dim">
          Blocks inventory for this facility and time. Shown as a maintenance/block chip on the
          grid.
        </p>
      </div>
    );
  }

  if (typeId === "open-match") {
    return (
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="slot-skill">
              Skill level
            </label>
            <OperateSelect
              id="slot-skill"
              className={field}
              value={form.skillLevel}
              onChange={(skillLevel) => set("skillLevel", skillLevel)}
              options={[
                { value: "All levels", label: "All levels" },
                { value: "Beginner", label: "Beginner" },
                { value: "Intermediate", label: "Intermediate" },
                { value: "Advanced", label: "Advanced" },
              ]}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="slot-spots">
              Spots to fill
            </label>
            <input
              id="slot-spots"
              type="number"
              min={1}
              className={inputField}
              value={form.spots}
              onChange={(e) => set("spots", e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="slot-om-notes">
            Match notes
          </label>
          <textarea
            id="slot-om-notes"
            rows={2}
            className={`${field} resize-none`}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Rules, gear, meetup point"
          />
        </div>
        <p className="text-[11px] text-cream-dim">
          Publishes an open match from empty inventory for community players to join.
        </p>
      </div>
    );
  }

  if (typeId === "event") {
    return (
      <div className="grid gap-3">
        <div>
          <label className={labelCls} htmlFor="slot-event-name">
            Event name
          </label>
          <input
            id="slot-event-name"
            className={inputField}
            value={form.eventName}
            onChange={(e) => set("eventName", e.target.value)}
            placeholder="Tournament or private event"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="slot-capacity">
            Capacity
          </label>
          <input
            id="slot-capacity"
            type="number"
            min={1}
            className={inputField}
            value={form.capacity}
            onChange={(e) => set("capacity", e.target.value)}
            placeholder="Expected participants"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="slot-event-notes">
            Notes
          </label>
          <textarea
            id="slot-event-notes"
            rows={2}
            className={`${field} resize-none`}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Setup, registration, staffing"
          />
        </div>
        <p className="text-[11px] text-cream-dim">
          Reserves the slot as an event/tournament block on the operational calendar.
        </p>
      </div>
    );
  }

  if (typeId === "class") {
    return (
      <div className="grid gap-3">
        <div>
          <label className={labelCls} htmlFor="slot-class-name">
            Class name
          </label>
          <input
            id="slot-class-name"
            className={inputField}
            value={form.className}
            onChange={(e) => set("className", e.target.value)}
            placeholder="e.g. Junior badminton"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="slot-coach">
              Coach
            </label>
            <input
              id="slot-coach"
              className={inputField}
              value={form.coach}
              onChange={(e) => set("coach", e.target.value)}
              placeholder="Coach name"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="slot-class-cap">
              Capacity
            </label>
            <input
              id="slot-class-cap"
              type="number"
              min={1}
              className={inputField}
              value={form.capacity}
              onChange={(e) => set("capacity", e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="slot-class-notes">
            Notes
          </label>
          <textarea
            id="slot-class-notes"
            rows={2}
            className={`${field} resize-none`}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Batch, age group, equipment"
          />
        </div>
        <p className="text-[11px] text-cream-dim">
          Schedules academy/coaching inventory. Attendance and fees stay on Academies later.
        </p>
      </div>
    );
  }

  // holiday
  return (
    <div className="grid gap-3">
      <div>
        <label className={labelCls} htmlFor="slot-holiday-title">
          Closure title
        </label>
        <input
          id="slot-holiday-title"
          className={inputField}
          value={form.holidayTitle}
          onChange={(e) => set("holidayTitle", e.target.value)}
          placeholder="Holiday / weather closure"
        />
      </div>
      <div>
        <label className={labelCls} htmlFor="slot-holiday-notes">
          Public note
        </label>
        <textarea
          id="slot-holiday-notes"
          rows={2}
          className={`${field} resize-none`}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Shown to staff when reviewing the calendar"
        />
      </div>
      <p className="text-[11px] text-cream-dim">
        Marks the selected time as a holiday or weather closure. Does not create a customer
        booking.
      </p>
    </div>
  );
}

function validateSlotForm(typeId: string, form: FormState): string | null {
  if (typeId === "booking" && !form.customer.trim()) {
    return "Customer is required.";
  }
  if (typeId === "block" && !form.blockReason.trim()) {
    return "Reason is required.";
  }
  if (typeId === "event" && !form.eventName.trim()) {
    return "Event name is required.";
  }
  if (typeId === "class" && !form.className.trim()) {
    return "Class name is required.";
  }
  if (typeId === "holiday" && !form.holidayTitle.trim()) {
    return "Closure title is required.";
  }
  return null;
}

function primaryLabel(typeId: string): string {
  switch (typeId) {
    case "booking":
      return "Create booking";
    case "block":
      return "Apply block";
    case "open-match":
      return "Publish open match";
    case "event":
      return "Schedule event";
    case "class":
      return "Schedule class";
    case "holiday":
      return "Apply closure";
    default:
      return "Continue";
  }
}

export default function SlotActionMenu({
  open,
  title = "Add schedule activity",
  contextLabel,
  onClose,
  onSelectAction,
}: SlotActionMenuProps) {
  const [typeId, setTypeId] = useState(SLOT_ACTIONS[0].id);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setTypeId(SLOT_ACTIONS[0].id);
    setForm(EMPTY_FORM);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const selected = useMemo(
    () => SLOT_ACTIONS.find((a) => a.id === typeId) ?? SLOT_ACTIONS[0],
    [typeId],
  );

  if (!open) return null;

  function submit() {
    const requiredError = validateSlotForm(typeId, form);
    if (requiredError) {
      setError(requiredError);
      return;
    }
    onSelectAction(selected, form);
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 scrim"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="slot-action-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="slot-action-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            {title}
          </h2>
          {contextLabel ? <p className="mt-1 text-sm text-cream-dim">{contextLabel}</p> : null}
        </div>

        <div className="flex min-h-[320px] flex-col gap-4 px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="slot-activity-type">
              Activity type
            </label>
            <OperateSelect
              id="slot-activity-type"
              className={field}
              value={typeId}
              onChange={(next) => {
                setTypeId(next);
                setForm(EMPTY_FORM);
              }}
              options={SLOT_ACTIONS.map((action) => ({
                value: action.id,
                label: action.label,
              }))}
            />
          </div>

          <div className="min-h-[200px] rounded-lg border border-border bg-dark2 p-3">
            <TypeFields typeId={typeId} form={form} setForm={setForm} />
          </div>
        </div>

        <div className="flex gap-2 border-t border-border px-5 py-4">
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
            {primaryLabel(typeId)}
          </button>
        </div>
      </div>
    </div>
  );
}
