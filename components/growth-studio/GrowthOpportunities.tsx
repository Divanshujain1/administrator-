"use client";

import { useState } from "react";
import type { GrowthOpportunity } from "./mockData";

type GrowthOpportunitiesProps = {
  opportunities: GrowthOpportunity[];
  onAction: (opportunity: GrowthOpportunity) => void;
};

export default function GrowthOpportunities({
  opportunities,
  onAction,
}: GrowthOpportunitiesProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section id="growth-opportunities" className="scroll-mt-6">
      <div className="mb-3">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
          Opportunities
        </h2>
        <p className="mt-1 text-sm text-cream-dim">
          What this venue should do next to grow demand and fill capacity.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {opportunities.map((op) => {
          const open = expandedId === op.id;
          return (
            <article
              key={op.id}
              className="flex flex-col rounded-lg border border-border bg-dark px-4 py-4"
            >
              <h3 className="font-[family-name:var(--font-syne)] text-base font-extrabold text-cream">
                {op.title}
              </h3>

              {open ? (
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-cream-dim">{op.explanation}</p>
                  <p className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                    Potential
                  </p>
                  <p className="text-sm font-medium text-orange">{op.impact}</p>
                </div>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : op.id)}
                  className="rounded-[3px] border border-border px-3 py-2 text-xs font-semibold tracking-wide text-cream uppercase hover:border-orange/40 hover:text-orange"
                  aria-expanded={open}
                >
                  {open ? "Show less" : "Read more"}
                </button>
                <button
                  type="button"
                  onClick={() => onAction(op)}
                  className="rounded-[3px] bg-orange px-3.5 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
                >
                  {op.actionLabel}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
