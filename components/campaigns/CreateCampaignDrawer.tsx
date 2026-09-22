"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { VenueId } from "@/components/operate/VenueContext";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  CAMPAIGN_CHANNELS,
  CAMPAIGN_OBJECTIVES,
  nextCampaignIds,
  statusFromDates,
  type Campaign,
  type CampaignChannel,
  type CampaignObjective,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls =
  "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CreateCampaignDrawerProps = {
  open: boolean;
  venueId: VenueId;
  existing: Campaign[];
  onClose: () => void;
  onCreate: (campaign: Campaign) => void;
};

type FormState = {
  name: string;
  objective: CampaignObjective | "";
  audience: string;
  channel: CampaignChannel;
  startDate: string;
  endDate: string;
  budgetCredits: string;
  description: string;
};

function emptyForm(): FormState {
  const today = new Date();
  const start = today.toISOString().slice(0, 10);
  const end = new Date(today);
  end.setDate(end.getDate() + 14);
  return {
    name: "",
    objective: "",
    audience: "",
    channel: "Venue Network",
    startDate: start,
    endDate: end.toISOString().slice(0, 10),
    budgetCredits: "50",
    description: "",
  };
}

export default function CreateCampaignDrawer({
  open,
  venueId,
  existing,
  onClose,
  onCreate,
}: CreateCampaignDrawerProps) {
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

  function submit(e: FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setError("Campaign name is required.");
      return;
    }
    if (!form.objective) {
      setError("Objective is required.");
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError("Start and end dates are required.");
      return;
    }
    if (form.endDate < form.startDate) {
      setError("End date must be on or after the start date.");
      return;
    }
    const budget = Number(form.budgetCredits);
    if (!Number.isFinite(budget) || budget < 0) {
      setError("Budget must be zero or greater.");
      return;
    }

    const ids = nextCampaignIds(existing, venueId);
    const campaign: Campaign = {
      id: ids.id,
      code: ids.code,
      venueId,
      name,
      status: statusFromDates(form.startDate, form.endDate),
      objective: form.objective,
      channel: form.channel,
      audience: form.audience.trim() || "Venue audience",
      description: form.description.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      budgetCredits: budget,
      reach: 0,
      bookings: 0,
      revenue: 0,
      creditsSpent: 0,
    };
    onCreate(campaign);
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
        aria-labelledby="create-campaign-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
              Grow
            </p>
            <h2
              id="create-campaign-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Create Campaign
            </h2>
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

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            <div>
              <label htmlFor="campaign-name" className={labelCls}>
                Campaign Name
              </label>
              <input
                id="campaign-name"
                className={inputField}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Objective</label>
              <OperateSelect
                aria-label="Objective"
                className={field}
                value={form.objective}
                onChange={(objective) =>
                  setForm({
                    ...form,
                    objective: objective as CampaignObjective | "",
                  })
                }
                options={[
                  { value: "", label: "Select objective" },
                  ...CAMPAIGN_OBJECTIVES.map((o) => ({ value: o, label: o })),
                ]}
              />
            </div>
            <div>
              <label htmlFor="campaign-audience" className={labelCls}>
                Audience
              </label>
              <input
                id="campaign-audience"
                className={inputField}
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
                placeholder="e.g. Football · 5 km · Intermediate"
              />
            </div>
            <div>
              <label className={labelCls}>Channel</label>
              <OperateSelect
                aria-label="Channel"
                className={field}
                value={form.channel}
                onChange={(channel) =>
                  setForm({ ...form, channel: channel as CampaignChannel })
                }
                options={CAMPAIGN_CHANNELS.map((c) => ({ value: c, label: c }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="campaign-start" className={labelCls}>
                  Start Date
                </label>
                <input
                  id="campaign-start"
                  type="date"
                  className={inputField}
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="campaign-end" className={labelCls}>
                  End Date
                </label>
                <input
                  id="campaign-end"
                  type="date"
                  className={inputField}
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="campaign-budget" className={labelCls}>
                Budget / Growth Credits
              </label>
              <input
                id="campaign-budget"
                type="number"
                min={0}
                className={inputField}
                value={form.budgetCredits}
                onChange={(e) => setForm({ ...form, budgetCredits: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="campaign-description" className={labelCls}>
                Description
              </label>
              <textarea
                id="campaign-description"
                rows={3}
                className={`${inputField} resize-none`}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          </div>

          <div className="flex justify-end gap-2 border-t border-border px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[3px] border border-border px-3.5 py-2 text-xs font-semibold tracking-wide text-cream uppercase hover:border-orange/40"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-[3px] bg-orange px-3.5 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
            >
              Create Campaign
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
