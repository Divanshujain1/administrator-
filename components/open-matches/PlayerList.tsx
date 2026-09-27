import type { MatchPlayer } from "./mockData";

function initial(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export default function PlayerList({ players }: { players: MatchPlayer[] }) {
  if (players.length === 0) {
    return <p className="text-sm text-cream-dim">No players joined yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {players.map((p) => (
        <li
          key={p.id}
          className="flex items-center gap-3 rounded-lg border border-border bg-dark2 px-3 py-2"
        >
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange/20 text-[11px] font-bold text-orange"
            aria-hidden
          >
            {initial(p.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-cream">{p.name}</p>
            <p className="text-[11px] text-cream-dim">
              Joined {new Date(p.joinedAt).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {p.checkedIn ? (
              <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Checked in
              </span>
            ) : null}
            <span
              className={[
                "rounded border px-2 py-0.5 text-[10px] font-semibold",
                p.paymentStatus === "Paid"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/15 text-amber-200",
              ].join(" ")}
            >
              {p.paymentStatus}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
