"use client";

import { useState } from "react";
import type { GrowthActivityItem } from "./mockData";

const KIND_LABEL: Record<GrowthActivityItem["kind"], string> = {
  campaign: "Campaign",
  "open-match": "Open Match",
  credits: "Credits",
  reactivation: "Reactivation",
};

export default function GrowthActivity({ activity }: { activity: GrowthActivityItem[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section className="mt-8">
      <div className="mb-3">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
          Recent activity
        </h2>
        <p className="mt-1 text-sm text-cream-dim">
          Latest growth actions and what they produced.
        </p>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border bg-dark">
        {activity.map((item) => {
          const open = expandedId === item.id;
          return (
            <li
              key={item.id}
              className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-semibold text-cream">{item.title}</p>
                {open ? (
                  <div className="mt-1 space-y-0.5">
                    <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
                      {KIND_LABEL[item.kind]}
                    </p>
                    <p className="text-sm text-cream-dim">{item.detail}</p>
                    <p className="text-[11px] text-cream-dim">{item.at}</p>
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <p className="text-sm font-semibold text-cream">{item.result}</p>
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : item.id)}
                  className="rounded border border-border px-2.5 py-1 text-[11px] font-semibold text-cream hover:border-orange/40 hover:text-orange"
                  aria-expanded={open}
                >
                  {open ? "Hide" : "View"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
