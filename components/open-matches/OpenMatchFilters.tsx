import OperateSelect from "@/components/shell/OperateSelect";
import {
  FILTER_STATUS_OPTIONS,
  MATCH_LEVELS,
  filtersAreActive,
  type MatchFacility,
  type OpenMatch,
  type OpenMatchFiltersState,
} from "./mockData";

type OpenMatchFiltersProps = {
  matches: OpenMatch[];
  facilities: MatchFacility[];
  filters: OpenMatchFiltersState;
  onChange: (next: OpenMatchFiltersState) => void;
  onClear: () => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] focus:border-orange";

export default function OpenMatchFilters({
  matches,
  facilities,
  filters,
  onChange,
  onClear,
}: OpenMatchFiltersProps) {
  const sports = Array.from(new Set(matches.map((m) => m.sport))).sort();
  const active = filtersAreActive(filters);

  return (
    <div className="mb-4 flex flex-wrap gap-2 rounded-lg border border-border bg-dark p-3">
      <input
        type="search"
        placeholder="Search title, match ID, or facility"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${inputField} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search open matches"
      />
      <OperateSelect
        aria-label="Sport"
        className={field}
        value={filters.sport}
        onChange={(sport) => onChange({ ...filters, sport })}
        options={[
          { value: "", label: "All sports" },
          ...sports.map((s) => ({ value: s, label: s })),
        ]}
      />
      <OperateSelect
        aria-label="Status"
        className={field}
        value={filters.status}
        onChange={(status) => onChange({ ...filters, status })}
        options={[
          { value: "", label: "All statuses" },
          ...FILTER_STATUS_OPTIONS.map((s) => ({ value: s, label: s })),
        ]}
      />
      <OperateSelect
        aria-label="Date"
        className={field}
        value={filters.date}
        onChange={(date) => onChange({ ...filters, date })}
        options={[
          { value: "", label: "All dates" },
          { value: "Today", label: "Today" },
          { value: "Tomorrow", label: "Tomorrow" },
          { value: "This Week", label: "This Week" },
          { value: "Upcoming", label: "Upcoming" },
          { value: "Custom", label: "Custom" },
        ]}
      />
      {filters.date === "Custom" ? (
        <>
          <input
            type="date"
            aria-label="From date"
            className={inputField}
            value={filters.customFrom}
            onChange={(e) => onChange({ ...filters, customFrom: e.target.value })}
          />
          <input
            type="date"
            aria-label="To date"
            className={inputField}
            value={filters.customTo}
            onChange={(e) => onChange({ ...filters, customTo: e.target.value })}
          />
        </>
      ) : null}
      <OperateSelect
        aria-label="Level"
        className={field}
        value={filters.level}
        onChange={(level) => onChange({ ...filters, level })}
        options={[
          { value: "", label: "All levels" },
          ...MATCH_LEVELS.map((l) => ({ value: l, label: l })),
        ]}
      />
      <OperateSelect
        aria-label="Facility"
        className={field}
        value={filters.facility}
        onChange={(facility) => onChange({ ...filters, facility })}
        options={[
          { value: "", label: "All facilities" },
          ...facilities.map((f) => ({ value: f.id, label: f.name })),
        ]}
      />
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
