import type { CalendarFacility, CalendarFiltersState } from "./mockData";
import { ACTIVITY_FILTER_OPTIONS, PAYMENT_FILTER_OPTIONS } from "./mockData";

type CalendarFiltersProps = {
  facilities: CalendarFacility[];
  filters: CalendarFiltersState;
  onChange: (next: CalendarFiltersState) => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] focus:border-orange";

export default function CalendarFilters({ facilities, filters, onChange }: CalendarFiltersProps) {
  const sports = Array.from(new Set(facilities.map((f) => f.sport))).sort();

  return (
    <div className="mb-3 flex flex-wrap gap-2 rounded-lg border border-border bg-dark p-3">
      <input
        type="search"
        placeholder="Search player, booking, notes"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${field} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search calendar"
      />
      <select
        aria-label="Filter by sport"
        className={field}
        value={filters.sport}
        onChange={(e) => onChange({ ...filters, sport: e.target.value })}
      >
        <option value="">All sports</option>
        {sports.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by facility"
        className={field}
        value={filters.facilityId}
        onChange={(e) => onChange({ ...filters, facilityId: e.target.value })}
      >
        <option value="">All facilities</option>
        {facilities.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by activity"
        className={field}
        value={filters.activity}
        onChange={(e) => onChange({ ...filters, activity: e.target.value })}
      >
        <option value="">All activities</option>
        {ACTIVITY_FILTER_OPTIONS.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by payment"
        className={field}
        value={filters.payment}
        onChange={(e) => onChange({ ...filters, payment: e.target.value })}
      >
        <option value="">All payments</option>
        {PAYMENT_FILTER_OPTIONS.map((p) => (
          <option key={p} value={p}>
            {p === "Partial" ? "Partially paid" : p === "Pending" ? "Unpaid" : p}
          </option>
        ))}
      </select>
    </div>
  );
}
