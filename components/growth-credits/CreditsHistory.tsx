"use client";

import { useState } from "react";
import type { CreditHistoryRow } from "./mockData";

export default function CreditsHistory({ history }: { history: CreditHistoryRow[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section className="mb-6">
      <div className="mb-3">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
          Credit history
        </h2>
        <p className="mt-1 text-sm text-cream-dim">
          Ledger of used, added, refunded and expired credits.
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-dark">
        <table className="w-full min-w-[520px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-dark2 text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
              <th className="px-3 py-2.5">Activity</th>
              <th className="px-3 py-2.5">Credits</th>
              <th className="px-3 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {history.map((row) => {
              const open = expandedId === row.id;
              return (
                <tr key={row.id} className="border-b border-border last:border-b-0">
                  <td className="px-3 py-3 align-top">
                    <p className="font-semibold text-cream">{row.activity}</p>
                    {open ? (
                      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-cream-dim">
                        <div>
                          <dt className="uppercase tracking-wide">Date</dt>
                          <dd className="text-cream">{row.date}</dd>
                        </div>
                        <div>
                          <dt className="uppercase tracking-wide">Type</dt>
                          <dd className="text-cream">{row.type}</dd>
                        </div>
                        <div>
                          <dt className="uppercase tracking-wide">Balance</dt>
                          <dd className="text-cream">{row.balance}</dd>
                        </div>
                        <div>
                          <dt className="uppercase tracking-wide">Status</dt>
                          <dd className="text-cream">{row.status}</dd>
                        </div>
                      </dl>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <p
                      className={[
                        "font-semibold",
                        row.credits < 0 ? "text-cream" : "text-orange",
                      ].join(" ")}
                    >
                      {row.credits > 0 ? `+${row.credits}` : row.credits}
                    </p>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <button
                      type="button"
                      onClick={() => setExpandedId(open ? null : row.id)}
                      className="rounded border border-border px-2.5 py-1 text-[11px] font-semibold text-cream hover:border-orange/40 hover:text-orange"
                      aria-expanded={open}
                    >
                      {open ? "Hide" : "View"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
