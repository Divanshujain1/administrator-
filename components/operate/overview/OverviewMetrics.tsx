import type { OverviewMetric } from "./mockData";

type OverviewMetricsProps = {
  metrics: OverviewMetric[];
};

function valueClass(tone?: OverviewMetric["tone"]) {
  if (tone === "warning") return "text-amber-400";
  if (tone === "positive") return "text-emerald-400";
  return "text-cream";
}

export default function OverviewMetrics({ metrics }: OverviewMetricsProps) {
  return (
    <section aria-label="Today's key metrics" className="mb-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {metrics.map((metric) => (
          <article
            key={metric.id}
            className="rounded-xl border border-border bg-dark2 px-4 py-4 transition-colors hover:border-orange/25"
          >
            <p className="text-[11px] font-semibold tracking-[0.12em] text-cream-dim uppercase">
              {metric.label}
            </p>
            <p
              className={[
                "mt-3 font-[family-name:var(--font-syne)] text-[1.65rem] leading-none font-extrabold tracking-tight",
                valueClass(metric.tone),
              ].join(" ")}
            >
              {metric.value}
            </p>
            <p className="mt-2 text-xs text-cream-dim">{metric.context}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
