import { computeRoas, formatInr, type CampaignWalletUsage } from "./mockData";

type AdWalletCampaignsProps = {
  campaigns: CampaignWalletUsage[];
  onViewCampaigns: () => void;
};

export default function AdWalletCampaigns({
  campaigns,
  onViewCampaigns,
}: AdWalletCampaignsProps) {
  return (
    <section className="mb-6">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
            Campaign usage
          </h2>
          <p className="mt-1 text-sm text-cream-dim">
            Active and recent campaigns drawing from this wallet.
          </p>
        </div>
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {campaigns.map((c) => {
          const roas = computeRoas(c.revenue, c.spent);
          return (
            <article
              key={c.id}
              className="rounded-lg border border-border bg-dark px-4 py-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-[family-name:var(--font-syne)] text-lg font-bold text-cream">
                  {c.campaignName}
                </h3>
                <button
                  type="button"
                  onClick={onViewCampaigns}
                  className="shrink-0 text-[11px] font-semibold tracking-wide text-orange uppercase hover:underline"
                >
                  View Campaign
                </button>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <div>
                  <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                    Spent
                  </dt>
                  <dd className="font-semibold text-cream">{formatInr(c.spent)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                    Revenue
                  </dt>
                  <dd className="font-semibold text-cream">
                    {formatInr(c.revenue)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                    Bookings
                  </dt>
                  <dd className="font-semibold text-cream">{c.bookings}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                    ROAS
                  </dt>
                  <dd className="font-semibold text-cream">{roas.toFixed(1)}x</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}
