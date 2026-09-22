import { formatInr } from "./mockData";

type AdWalletPerformanceProps = {
  campaignsUsingWallet: number;
  revenueAttributed: number;
  roas: number;
};

export default function AdWalletPerformance({
  campaignsUsingWallet,
  revenueAttributed,
  roas,
}: AdWalletPerformanceProps) {
  const cards = [
    {
      label: "Campaigns Using Wallet",
      value: String(campaignsUsingWallet),
    },
    {
      label: "Revenue Attributed",
      value: formatInr(revenueAttributed),
    },
    {
      label: "ROAS",
      value: `${roas.toFixed(1)}x`,
    },
  ];

  return (
    <section className="mb-6">
      <div className="mb-3">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
          Performance
        </h2>
        <p className="mt-1 text-sm text-cream-dim">
          What advertising spend is producing for this venue.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-border bg-dark px-3 py-3"
          >
            <p className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              {card.label}
            </p>
            <p className="mt-1.5 font-[family-name:var(--font-syne)] text-3xl font-extrabold text-cream">
              {card.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
