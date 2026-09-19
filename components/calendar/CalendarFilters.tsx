import OperateSelect from "@/components/shell/OperateSelect";
import type { CalendarFacility, CalendarFiltersState } from "./mockData";
import { ACTIVITY_FILTER_OPTIONS, PAYMENT_FILTER_OPTIONS } from "./mockData";

type CalendarFiltersProps = {
  facilities: CalendarFacility[];
  filters: CalendarFiltersState;
  onChange: (next: CalendarFiltersState) => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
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
        className={`${inputField} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search calendar"
      />
      <OperateSelect
        aria-label="Filter by sport"
        className={field}
        value={filters.sport}
        onChange={(sport) => onChange({ ...filters, sport })}
        options={[
          { value: "", label: "All sports" },
          ...sports.map((s) => ({ value: s, label: s })),
        ]}
      />
      <OperateSelect
        aria-label="Filter by facility"
        className={field}
        value={filters.facilityId}
        onChange={(facilityId) => onChange({ ...filters, facilityId })}
        options={[
          { value: "", label: "All facilities" },
          ...facilities.map((f) => ({ value: f.id, label: f.name })),
        ]}
      />
      <OperateSelect
        aria-label="Filter by activity"
        className={field}
        value={filters.activity}
        onChange={(activity) => onChange({ ...filters, activity })}
        options={[
          { value: "", label: "All activities" },
          ...ACTIVITY_FILTER_OPTIONS.map((a) => ({ value: a, label: a })),
        ]}
      />
      <OperateSelect
        aria-label="Filter by payment"
        className={field}
        value={filters.payment}
        onChange={(payment) => onChange({ ...filters, payment })}
        options={[
          { value: "", label: "All payments" },
          ...PAYMENT_FILTER_OPTIONS.map((p) => ({
            value: p,
            label: p === "Partial" ? "Partially paid" : p === "Pending" ? "Unpaid" : p,
          })),
        ]}
      />
    </div>
  );
}
