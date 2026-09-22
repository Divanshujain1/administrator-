type ReviewInsightsProps = {
  insights: { id: string; text: string; linkFacilities?: boolean }[];
  onFacilityLink: () => void;
  onComingSoon: (label: string) => void;
};

export default function ReviewInsights({
  insights,
  onFacilityLink,
  onComingSoon,
}: ReviewInsightsProps) {
  return (
    <section className="mb-6 rounded-lg border border-border bg-dark px-4 py-4">
      <h2 className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream">
        What needs attention
      </h2>
      <p className="mt-1 text-sm text-cream-dim">
        Observations from this venue&apos;s review dataset.
      </p>
      <ul className="mt-3 space-y-2">
        {insights.map((insight) => (
          <li
            key={insight.id}
            className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-dark2 px-3 py-2.5 text-sm text-cream"
          >
            <span>{insight.text}</span>
            {insight.linkFacilities ? (
              <button
                type="button"
                onClick={onFacilityLink}
                className="shrink-0 text-[11px] font-semibold tracking-wide text-orange uppercase hover:underline"
              >
                View Facilities
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onComingSoon("Insight detail")}
                className="shrink-0 text-[11px] font-semibold tracking-wide text-cream-dim uppercase hover:text-cream"
              >
                Coming Soon
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
