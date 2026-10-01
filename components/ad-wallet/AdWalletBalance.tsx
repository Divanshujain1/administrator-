import { formatInr } from "./mockData";

type AdWalletBalanceProps = {
  available: number;
  reserved: number;
  spentThisMonth: number;
  totalAdded: number;
};

export default function AdWalletBalance({
  available,
  reserved,
  spentThisMonth,
  totalAdded,
}: AdWalletBalanceProps) {
  const cards = [
    { label: "Available Balance", value: formatInr(available), accent: true },
    { label: "Reserved", value: formatInr(reserved), accent: false },
    {
      label: "Spent This Month",
      value: formatInr(spentThisMonth),
      accent: false,
    },
    { label: "Total Added", value: formatInr(totalAdded), accent: false },
  ]; 

  return (
    <section className="mb-6">
      <div className="mb-3">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
          Balance
        </h2>
        <p className="mt-1 text-sm text-cream-dim">
          Advertising budget available for campaigns.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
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
                "mt-2 font-[family-name:var(--font-syne)] text-3xl font-extrabold",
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
