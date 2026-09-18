import Link from "next/link";
import StatusBadge from "./StatusBadge";
import type { VenueInfo } from "./mockData";

type OverviewHeaderProps = {
  venue: VenueInfo;
  dateLabel: string;
  greeting: string;
};

export default function OverviewHeader({ venue, dateLabel, greeting }: OverviewHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-orange uppercase">Overview</p>
        <h1 className="mt-2 font-[family-name:var(--font-syne)] text-3xl font-extrabold tracking-tight text-cream md:text-4xl">
          {greeting}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-cream-dim">
          Live view of <span className="font-medium text-cream">{venue.name}</span>
          {venue.city ? ` · ${venue.city}` : ""}. {venue.hoursLabel}.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <StatusBadge kind="operating" status={venue.operatingStatus} label={venue.operatingStatus} />
          <span className="text-xs text-cream-dim">{dateLabel}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/calendar"
          className="rounded-[3px] border border-border px-3.5 py-2 text-xs font-semibold tracking-wide text-cream uppercase transition-colors hover:border-orange/40 hover:text-orange"
        >
          Open calendar
        </Link>
        <Link
          href="/bookings"
          className="rounded-[3px] bg-orange px-3.5 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-black uppercase transition-colors hover:bg-[#ff5500]"
        >
          View bookings
        </Link>
      </div>
    </header>
  );
}
