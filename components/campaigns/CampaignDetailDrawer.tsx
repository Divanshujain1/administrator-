"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import CampaignStatusChip from "./CampaignStatusChip";
import {
  conversionRate,
  formatInr,
  type Campaign,
  type CampaignStatus,
} from "./mockData";

type CampaignDetailDrawerProps = {
  campaign: Campaign | null;
  onClose: () => void;
  onStatusChange: (id: string, status: CampaignStatus) => void;
  onComingSoon: (label: string) => void;
};

const actionBtn =
  "rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange";

export default function CampaignDetailDrawer({
  campaign,
  onClose,
  onStatusChange,
  onComingSoon,
}: CampaignDetailDrawerProps) {
  useBodyScrollLock(Boolean(campaign));

  useEffect(() => {
    if (!campaign) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [campaign, onClose]);

  if (!campaign) return null;

  const canPause = campaign.status === "Active";
  const canResume = campaign.status === "Paused";

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 scrim"
        aria-label="Close"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="campaign-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
              Campaign
            </p>
            <h2
              id="campaign-drawer-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              {campaign.name}
            </h2>
            <p className="mt-0.5 text-sm text-cream-dim">{campaign.code}</p>
            <div className="mt-2">
              <CampaignStatusChip status={campaign.status} />
            </div>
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

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Overview
            </h3>
            <dl className="grid grid-cols-2 gap-2">
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Objective</dt>
                <dd className="text-cream">{campaign.objective}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Channel</dt>
                <dd className="text-cream">{campaign.channel}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] text-cream-dim uppercase">Audience</dt>
                <dd className="text-cream">{campaign.audience}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Start</dt>
                <dd className="text-cream">{campaign.startDate}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">End</dt>
                <dd className="text-cream">{campaign.endDate}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Budget</dt>
                <dd className="text-cream">{campaign.budgetCredits} credits</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Credits spent</dt>
                <dd className="text-cream">{campaign.creditsSpent}</dd>
              </div>
            </dl>
            {campaign.description ? (
              <p className="mt-3 text-cream-dim">{campaign.description}</p>
            ) : null}
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Performance
            </h3>
            <dl className="grid grid-cols-2 gap-2">
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Reach</dt>
                <dd className="text-cream">{campaign.reach.toLocaleString("en-IN")}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Bookings</dt>
                <dd className="text-cream">{campaign.bookings}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Revenue</dt>
                <dd className="text-cream">{formatInr(campaign.revenue)}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Conversion</dt>
                <dd className="text-cream">{conversionRate(campaign)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
          {canPause ? (
            <button
              type="button"
              className={actionBtn}
              onClick={() => onStatusChange(campaign.id, "Paused")}
            >
              Pause
            </button>
          ) : null}
          {canResume ? (
            <button
              type="button"
              className={actionBtn}
              onClick={() => onStatusChange(campaign.id, "Active")}
            >
              Resume
            </button>
          ) : null}
          <button type="button" className={actionBtn} onClick={() => onComingSoon("Edit")}>
            Edit
          </button>
          <button
            type="button"
            className={actionBtn}
            onClick={() => onComingSoon("Duplicate")}
          >
            Duplicate
          </button>
          <button
            type="button"
            className={actionBtn}
            onClick={() => onComingSoon("Cancel campaign")}
          >
            Cancel
          </button>
        </div>
      </aside>
    </div>
  );
}
