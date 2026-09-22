type CreditsBalanceCardProps = {
  available: number;
  usedThisMonth: number;
  expiringSoon: number;
  onUseCredits: () => void;
};

export default function CreditsBalanceCard({
  available,
  usedThisMonth,
  expiringSoon,
  onUseCredits,
}: CreditsBalanceCardProps) {
  const cards = [
    {
      label: "Available Credits",
      value: String(available),
      accent: true,
    },
    {
      label: "Used This Month",
      value: String(usedThisMonth),
      accent: false,
    },
    {
      label: "Expiring Soon",
      value: String(expiringSoon),
      accent: false,
    },
  ];

  return (
    <section className="mb-6">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
            Balance
          </h2>
          <p className="mt-1 text-sm text-cream-dim">
            How much growth budget you have right now.
          </p>
        </div>
        <button
          type="button"
          onClick={onUseCredits}
          className="rounded-[3px] bg-orange px-3.5 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
        >
          Use Credits
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className={[
              "rounded-lg border px-4 py-4",
              card.accent
                ? "border-orange/50 bg-orange-dim"
                : "border-border bg-dark",
            ].join(" ")}
          >
            <p className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              {card.label}
            </p>
            <p
              className={[
                "mt-2 font-[family-name:var(--font-syne)] text-4xl font-extrabold",
                card.accent ? "text-orange" : "text-cream",
              ].join(" ")}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
