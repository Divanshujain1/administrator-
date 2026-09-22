"use client";

import { useState } from "react";
import CampaignStatusChip from "./CampaignStatusChip";
import type { Campaign } from "./mockData";

type CampaignTableProps = {
  campaigns: Campaign[];
  selectedId: string | null;
  onView: (c: Campaign) => void;
  onClearFilters: () => void;
  onCreate: () => void;
  onComingSoon: (label: string) => void;
};

export default function CampaignTable({
  campaigns,
  selectedId,
  onView,
  onClearFilters,
  onCreate,
  onComingSoon,
}: CampaignTableProps) {
  const [menuId, setMenuId] = useState<string | null>(null);

  if (campaigns.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-dark px-6 py-12 text-center">
        <p className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream">
          No campaigns found
        </p>
        <p className="mt-2 text-sm text-cream-dim">
          Try changing your filters or create a new campaign.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-[3px] border border-border px-3.5 py-2 text-xs font-bold tracking-wide text-cream uppercase hover:border-orange/40 hover:text-orange"
          >
            Clear filters
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="rounded-[3px] bg-orange px-3.5 py-2 text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
          >
            Create Campaign
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-dark">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-dark2 text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
            <th className="px-3 py-2.5">Campaign</th>
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5">Channel</th>
            <th className="px-3 py-2.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((c) => (
            <tr
              key={c.id}
              onClick={() => onView(c)}
              className={[
                "cursor-pointer border-b border-border last:border-b-0 hover:bg-dark2/80",
                selectedId === c.id ? "bg-orange-dim" : "",
              ].join(" ")}
            >
              <td className="px-3 py-3">
                <p className="font-semibold text-cream">{c.name}</p>
              </td>
              <td className="px-3 py-3">
                <CampaignStatusChip status={c.status} />
              </td>
              <td className="px-3 py-3">
                <p className="font-semibold text-cream">{c.channel}</p>
              </td>
              <td
                className="relative px-3 py-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onView(c)}
                    className="rounded border border-border bg-dark2 px-2.5 py-1 text-[11px] font-semibold text-cream hover:border-orange/40 hover:text-orange"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    aria-label={`More actions for ${c.name}`}
                    onClick={() => setMenuId(menuId === c.id ? null : c.id)}
                    className="rounded border border-border bg-dark2 px-2 py-1 text-[11px] font-semibold text-cream hover:border-orange/40"
                  >
                    ···
                  </button>
                </div>
                {menuId === c.id ? (
                  <div className="absolute right-3 z-10 mt-1 min-w-[140px] rounded-lg border border-border bg-dark2 py-1 shadow-lg">
                    <button
                      type="button"
                      className="block w-full px-3 py-1.5 text-left text-xs text-cream hover:bg-dark"
                      onClick={() => {
                        setMenuId(null);
                        onComingSoon("Duplicate");
                      }}
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      className="block w-full px-3 py-1.5 text-left text-xs text-cream hover:bg-dark"
                      onClick={() => {
                        setMenuId(null);
                        onComingSoon("Edit");
                      }}
                    >
                      Edit
                    </button>
                  </div>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
