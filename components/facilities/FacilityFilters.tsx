import {
  FACILITY_STATUSES,
  FACILITY_TYPES,
  filtersAreActive,
  type Facility,
  type FacilityFiltersState,
} from "./mockData";

type FacilityFiltersProps = {
  facilities: Facility[];
  filters: FacilityFiltersState;
  onChange: (next: FacilityFiltersState) => void;
  onClear: () => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] focus:border-orange";

export default function FacilityFilters({
  facilities,
  filters,
  onChange,
  onClear,
}: FacilityFiltersProps) {
  const sports = Array.from(new Set(facilities.map((f) => f.sport))).sort();
  const active = filtersAreActive(filters);

  return (
    <div className="mb-4 flex flex-wrap gap-2 rounded-lg border border-border bg-dark p-3">
      <input
        type="search"
        placeholder="Search name or facility ID"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${field} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search facilities"
      />
      <select
        aria-label="Sport"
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
        aria-label="Status"
        className={field}
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value })}
      >
        <option value="">All statuses</option>
        {FACILITY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <select
        aria-label="Facility type"
        className={field}
        value={filters.type}
        onChange={(e) => onChange({ ...filters, type: e.target.value })}
      >
        <option value="">All types</option>
        {FACILITY_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <select
        aria-label="Availability"
        className={field}
        value={filters.availability}
        onChange={(e) => onChange({ ...filters, availability: e.target.value })}
      >
        <option value="">All availability</option>
        <option value="available">Available Today</option>
        <option value="unavailable">Unavailable Today</option>
      </select>
      {active ? (
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-cream-dim hover:text-cream"
        >
          Clear filters
        </button>
      ) : null}
    </div>
  );
}
