import OperateSelect from "@/components/shell/OperateSelect";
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
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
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
        className={`${inputField} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search facilities"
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
          ...FACILITY_STATUSES.map((s) => ({ value: s, label: s })),
        ]}
      />
      <OperateSelect
        aria-label="Facility type"
        className={field}
        value={filters.type}
        onChange={(type) => onChange({ ...filters, type })}
        options={[
          { value: "", label: "All types" },
          ...FACILITY_TYPES.map((t) => ({ value: t, label: t })),
        ]}
      />
      <OperateSelect
        aria-label="Availability"
        className={field}
        value={filters.availability}
        onChange={(availability) => onChange({ ...filters, availability })}
        options={[
          { value: "", label: "All availability" },
          { value: "available", label: "Available Today" },
          { value: "unavailable", label: "Unavailable Today" },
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
