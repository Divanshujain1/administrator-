"use client";

import type { VenueId } from "@/components/operate/VenueContext";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  BOOKING_SOURCES,
  MOCK_CUSTOMERS,
  durationMinutes,
  findScheduleConflict,
  formatDateKey,
  type Booking,
  type BookingFacility,
  type BookingSource,
  type PaymentStatus,
} from "./mockData";
import { useEffect, useMemo, useState } from "react";

type NewBookingDrawerProps = {
  open: boolean;
  venueId: VenueId;
  facilities: BookingFacility[];
  bookings: Booking[];
  onClose: () => void;
  onCreate: (booking: Omit<Booking, "id" | "createdAt">) => void;
  onComingSoon: (label: string) => void;
};

type FormState = {
  customerIndex: string;
  facilityId: string;
  date: string;
  startTime: string;
  endTime: string;
  activityType: string;
  players: string;
  source: BookingSource;
  payment: "Not paid" | "Partial" | "Paid";
  notes: string;
  totalAmount: string;
};

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

function emptyForm(): FormState {
  return {
    customerIndex: "0",
    facilityId: "",
    date: formatDateKey(new Date()),
    startTime: "18:00",
    endTime: "19:00",
    activityType: "Standard",
    players: "4",
    source: "Walk-in",
    payment: "Not paid",
    notes: "",
    totalAmount: "1000",
  };
}

export default function NewBookingDrawer({
  open,
  venueId,
  facilities,
  bookings,
  onClose,
  onCreate,
  onComingSoon,
}: NewBookingDrawerProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setForm({
      ...emptyForm(),
      facilityId: facilities[0]?.id ?? "",
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, facilities, onClose]);

  const scheduleReady = Boolean(
    form.facilityId && form.date && form.startTime && form.endTime,
  );

  const availability = useMemo(() => {
    if (!scheduleReady) return null;
    if (durationMinutes(form.startTime, form.endTime) <= 0) {
      return {
        kind: "invalid" as const,
        message: "End time must be after start time",
      };
    }
    const result = findScheduleConflict(
      bookings,
      form.facilityId,
      form.date,
      form.startTime,
      form.endTime,
    );
    if (result.available) {
      return { kind: "available" as const, message: "Available" };
    }
    const more =
      result.conflictCount > 1 ? ` (+${result.conflictCount - 1} more)` : "";
    return {
      kind: "conflict" as const,
      message: `Conflict — Facility already booked from ${result.conflictStart}–${result.conflictEnd}${more}`,
    };
  }, [bookings, form.date, form.endTime, form.facilityId, form.startTime, scheduleReady]);

  if (!open) return null;

  const facility = facilities.find((f) => f.id === form.facilityId);
  const canCreate =
    scheduleReady &&
    availability?.kind === "available" &&
    form.customerIndex !== "" &&
    Number(form.players) > 0;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function submit() {
    if (!canCreate || !facility) return;
    const customer = MOCK_CUSTOMERS[Number(form.customerIndex)] ?? MOCK_CUSTOMERS[0];
    const total = Number(form.totalAmount) || 0;
    let paymentStatus: PaymentStatus = "Pending";
    let paidAmount = 0;
    if (form.payment === "Paid") {
      paymentStatus = "Paid";
      paidAmount = total;
    } else if (form.payment === "Partial") {
      paymentStatus = "Partially Paid";
      paidAmount = Math.round(total / 2);
    }

    onCreate({
      venueId,
      customer,
      facilityId: facility.id,
      facilityName: facility.name,
      sport: facility.sport,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      durationMinutes: durationMinutes(form.startTime, form.endTime),
      activityType: form.activityType,
      status: "Confirmed",
      paymentStatus,
      totalAmount: total,
      paidAmount,
      players: Number(form.players) || 1,
      source: form.source,
      notes: form.notes || undefined,
      createdBy: "Front desk",
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
        aria-label="Close"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-booking-title"
        className="relative z-[81] flex max-h-[min(90vh,840px)] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-border bg-dark shadow-xl"
      >
        <div className="shrink-0 border-b border-border px-5 py-4">
          <h2
            id="new-booking-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            New Booking
          </h2>
          <p className="mt-1 text-sm text-cream-dim">
            Create a reservation for the selected venue.
          </p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <div>
            <label className={labelCls} htmlFor="nb-facility">
              Facility
            </label>
            <OperateSelect
              id="nb-facility"
              className={field}
              value={form.facilityId}
              onChange={(facilityId) => set("facilityId", facilityId)}
              options={facilities.map((f) => ({ value: f.id, label: f.name }))}
            />
          </div>

          <div>
            <label className={labelCls} htmlFor="nb-date">
              Date
            </label>
            <input
              id="nb-date"
              type="date"
              className={inputField}
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="nb-start">
                Start time
              </label>
              <input
                id="nb-start"
                type="time"
                className={inputField}
                value={form.startTime}
                onChange={(e) => set("startTime", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="nb-end">
                End time
              </label>
              <input
                id="nb-end"
                type="time"
                className={inputField}
                value={form.endTime}
                onChange={(e) => set("endTime", e.target.value)}
              />
            </div>
          </div>

          <div
            className={[
              "rounded-lg border px-3 py-2 text-sm font-semibold",
              !availability
                ? "border-border bg-dark2 text-cream-dim"
                : availability.kind === "available"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-red-500/40 bg-red-500/15 text-red-300",
            ].join(" ")}
            role="status"
            aria-live="polite"
          >
            {!availability
              ? "Select facility, date, and times to check availability"
              : availability.message}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className={labelCls} htmlFor="nb-customer">
                Customer
              </label>
              <button
                type="button"
                onClick={() => onComingSoon("Create customer")}
                className="text-[11px] font-semibold text-orange hover:underline"
              >
                Create customer
              </button>
            </div>
            <OperateSelect
              id="nb-customer"
              className={field}
              value={form.customerIndex}
              onChange={(customerIndex) => set("customerIndex", customerIndex)}
              options={MOCK_CUSTOMERS.map((c, i) => ({
                value: String(i),
                label: `${c.name} · ${c.phone}`,
              }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="nb-activity">
                Activity
              </label>
              <input
                id="nb-activity"
                className={inputField}
                value={form.activityType}
                onChange={(e) => set("activityType", e.target.value)}
                placeholder="Standard"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="nb-players">
                Players
              </label>
              <input
                id="nb-players"
                type="number"
                min={1}
                className={inputField}
                value={form.players}
                onChange={(e) => set("players", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="nb-source">
                Booking source
              </label>
              <OperateSelect
                id="nb-source"
                className={field}
                value={form.source}
                onChange={(source) => set("source", source as BookingSource)}
                options={BOOKING_SOURCES.map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="nb-payment">
                Payment
              </label>
              <OperateSelect
                id="nb-payment"
                className={field}
                value={form.payment}
                onChange={(payment) => set("payment", payment as FormState["payment"])}
                options={[
                  { value: "Not paid", label: "Not paid" },
                  { value: "Partial", label: "Partial" },
                  { value: "Paid", label: "Paid" },
                ]}
              />
            </div>
          </div>

          <div>
            <label className={labelCls} htmlFor="nb-amount">
              Total amount (₹)
            </label>
            <input
              id="nb-amount"
              type="number"
              min={0}
              className={inputField}
              value={form.totalAmount}
              onChange={(e) => set("totalAmount", e.target.value)}
            />
          </div>

          <div>
            <label className={labelCls} htmlFor="nb-notes">
              Notes
            </label>
            <textarea
              id="nb-notes"
              rows={2}
              className={`${field} resize-none`}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Optional notes"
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
            disabled={!canCreate}
            onClick={submit}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-black hover:bg-[#ff5500] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Create Booking
          </button>
        </div>
      </aside>
    </div>
  );
}
