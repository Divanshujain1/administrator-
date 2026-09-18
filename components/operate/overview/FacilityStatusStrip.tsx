import Link from "next/link";
import StatusBadge from "./StatusBadge";
import type { FacilitySnapshot } from "./mockData";

type FacilityStatusStripProps = {
  facilities: FacilitySnapshot[];
};

export default function FacilityStatusStrip({ facilities }: FacilityStatusStripProps) {
  return (
    <section className="rounded-xl border border-border bg-dark2 px-5 py-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold text-cream">
            Facility status
          </h2>
          <p className="mt-1 text-xs text-cream-dim">Quick scan of courts and turfs right now</p>
        </div>
        <Link
          href="/facilities"
          className="shrink-0 text-xs font-semibold tracking-wide text-orange uppercase hover:underline"
        >
          Manage facilities
        </Link>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1">
        {facilities.map((facility) => (
          <div
            key={facility.id}
            className="min-w-[160px] shrink-0 rounded-lg border border-border bg-dark px-3 py-3"
          >
            <p className="truncate font-[family-name:var(--font-syne)] text-sm font-bold text-cream">
              {facility.name}
            </p>
            <p className="mt-0.5 text-[11px] text-cream-dim">{facility.sport}</p>
            <div className="mt-3">
              <StatusBadge kind="facility" status={facility.status} label={facility.status} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
