type GrowthStudioHeaderProps = {
  venueName: string;
  venueLocation: string;
  onCreateCampaign: () => void;
  onExploreOpportunities: () => void;
};

const ghostBtn =
  "rounded-[3px] border border-border bg-dark px-3.5 py-2 text-xs font-semibold tracking-wide text-cream uppercase transition-colors hover:border-orange/40 hover:text-orange";

const primaryBtn =
  "rounded-[3px] bg-orange px-3.5 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-ink uppercase transition-colors hover-accent-lift";

export default function GrowthStudioHeader({
  venueName,
  venueLocation,
  onCreateCampaign,
  onExploreOpportunities,
}: GrowthStudioHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-orange uppercase">Grow</p>
        <h1 className="mt-2 font-[family-name:var(--font-syne)] text-4xl font-extrabold tracking-tight text-cream md:text-5xl">
          Growth Studio
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-cream-dim">
          Turn empty capacity into more bookings, matches and repeat players for{" "}
          <span className="font-medium text-cream">{venueName}</span>
          {venueLocation ? ` · ${venueLocation}` : ""}.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onExploreOpportunities} className={ghostBtn}>
          Explore Opportunities
        </button>
        <button type="button" onClick={onCreateCampaign} className={primaryBtn}>
          Create Campaign
        </button>
      </div>
    </div>
  );
}
