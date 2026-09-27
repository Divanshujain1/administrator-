import OpenMatchCard from "./OpenMatchCard";
import type { OpenMatch } from "./mockData";

type OpenMatchGridProps = {
  matches: OpenMatch[];
  selectedId: string | null;
  onView: (m: OpenMatch) => void;
  onClearFilters: () => void;
  onCreate: () => void;
  onMenuAction: (label: string, match: OpenMatch) => void;
};

export default function OpenMatchGrid({
  matches,
  selectedId,
  onView,
  onClearFilters,
  onCreate,
  onMenuAction,
}: OpenMatchGridProps) {
  if (matches.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-dark px-6 py-12 text-center">
        <p className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream">
          No open matches found
        </p>
        <p className="mt-2 text-sm text-cream-dim">
          Try changing your filters or create a new open match.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-[3px] border border-border px-3.5 py-2 text-xs font-semibold tracking-wide text-cream uppercase hover:border-orange/40 hover:text-orange"
          >
            Clear Filters
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="rounded-[3px] bg-orange px-3.5 py-2 text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
          >
            Create Open Match
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {matches.map((m) => (
        <OpenMatchCard
          key={m.id}
          match={m}
          selected={selectedId === m.id}
          onView={() => onView(m)}
          onMenuAction={onMenuAction}
        />
      ))}
    </div>
  );
}
