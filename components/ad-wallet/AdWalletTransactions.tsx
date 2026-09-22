import {
  formatSignedInr,
  formatTxnDate,
  type WalletTransaction,
} from "./mockData";

type AdWalletTransactionsProps = {
  rows: WalletTransaction[];
};

function statusClass(status: WalletTransaction["status"]) {
  if (status === "Completed")
    return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
  if (status === "Pending")
    return "border-amber-500/40 bg-amber-500/15 text-amber-200";
  return "border-border bg-dark2 text-cream-dim";
}

export default function AdWalletTransactions({
  rows,
}: AdWalletTransactionsProps) {
  return (
    <section className="mb-6">
      <div className="mb-3">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
          Transaction history
        </h2>
        <p className="mt-1 text-sm text-cream-dim">
          Wallet movements for this venue. Filters apply here only.
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-[860px] w-full border-collapse text-left text-sm">
          <thead className="bg-dark2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Transaction</th>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Balance</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-cream-dim"
                >
                  No transactions match these filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-border bg-dark hover:bg-dark2/60"
                >
                  <td className="px-4 py-3 whitespace-nowrap text-cream">
                    {formatTxnDate(row.date)}
                  </td>
                  <td className="px-4 py-3 text-cream">{row.label}</td>
                  <td className="px-4 py-3 text-cream-dim">{row.campaign}</td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-border bg-dark2 px-2 py-0.5 text-[10px] font-semibold text-cream">
                      {row.type}
                    </span>
                  </td>
                  <td
                    className={[
                      "px-4 py-3 font-semibold whitespace-nowrap",
                      row.amount < 0 ? "text-cream" : "text-emerald-300",
                    ].join(" ")}
                  >
                    <span className="sr-only">
                      {row.amount < 0 ? "Debit" : "Credit"}{" "}
                    </span>
                    {formatSignedInr(row.amount)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-cream">
                    ₹{row.balanceAfter.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-semibold ${statusClass(row.status)}`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
