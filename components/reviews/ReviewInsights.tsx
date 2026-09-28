import type { ReviewFiltersState, ReviewInsight } from "./mockData";

type ReviewInsightsProps = {
  insights: ReviewInsight[];
  onFacilityLink: () => void;
  onApplyFilters: (filters: Partial<ReviewFiltersState>) => void;
};

export default function ReviewInsights({
  insights,
  onFacilityLink,
  onApplyFilters,
}: ReviewInsightsProps) {
  return (
    <section className="mb-6 rounded-lg border border-border bg-dark px-4 py-4">
      <h2 className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream">
        What needs attention
      </h2>
      <p className="mt-1 text-sm text-cream-dim">
        Observations from this venue&apos;s review dataset. Actions filter the list below.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onApplyFilters({ response: "Needs Response" })}
          className="rounded border border-border bg-dark2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-cream hover:border-orange/40 hover:text-orange"
        >
          Needs Response
        </button>
        <button
          type="button"
          onClick={() => onApplyFilters({ maxRating: "2" })}
          className="rounded border border-border bg-dark2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-cream hover:border-orange/40 hover:text-orange"
        >
          Low Rating
        </button>
        <button
          type="button"
          onClick={() => onApplyFilters({ sentiment: "Negative", datePreset: "month" })}
          className="rounded border border-border bg-dark2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-cream hover:border-orange/40 hover:text-orange"
        >
          Recent Negative
        </button>
      </div>
      <ul className="mt-3 space-y-2">
        {insights.map((insight) => (
          <li
            key={insight.id}
            className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-dark2 px-3 py-2.5 text-sm text-cream"
          >
            <span>{insight.text}</span>
            <div className="flex shrink-0 flex-wrap gap-2">
              {insight.applyFilters ? (
                <button
                  type="button"
                  onClick={() => onApplyFilters(insight.applyFilters ?? {})}
                  className="text-[11px] font-semibold tracking-wide text-orange uppercase hover:underline"
                >
                  Show reviews
                </button>
              ) : null}
              {insight.linkFacilities ? (
                <button
                  type="button"
                  onClick={onFacilityLink}
                  className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase hover:text-cream"
                >
                  View Facilities
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
