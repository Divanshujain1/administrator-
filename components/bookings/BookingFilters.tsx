import OperateSelect from "@/components/shell/OperateSelect";
import {
  BOOKING_SOURCES,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  type BookingFacility,
  type BookingFiltersState,
} from "./mockData";

type BookingFiltersProps = {
  facilities: BookingFacility[];
  activities: string[];
  filters: BookingFiltersState;
  onChange: (next: BookingFiltersState) => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";

export default function BookingFilters({
  facilities,
  activities,
  filters,
  onChange,
}: BookingFiltersProps) {
  return (
    <div className="mb-4 flex flex-wrap gap-2 rounded-lg border border-border bg-dark p-3">
      <input
        type="search"
        placeholder="Search customer, phone, booking ID"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${field} min-w-[240px] flex-1 text-cream placeholder:text-cream-dim [color-scheme:dark]`}
        aria-label="Search bookings"
      />
      <OperateSelect
        aria-label="Date range"
        className={field}
        value={filters.datePreset}
        onChange={(datePreset) =>
          onChange({
            ...filters,
            datePreset: datePreset as BookingFiltersState["datePreset"],
          })
        }
        options={[
          { value: "today", label: "Today" },
          { value: "tomorrow", label: "Tomorrow" },
          { value: "week", label: "This Week" },
          { value: "custom", label: "Custom date" },
        ]}
      />
      {filters.datePreset === "custom" ? (
        <input
          type="date"
          aria-label="Custom date"
          className={`${field} text-cream [color-scheme:dark]`}
          value={filters.customDate}
          onChange={(e) => onChange({ ...filters, customDate: e.target.value })}
        />
      ) : null}
      <OperateSelect
        aria-label="Status"
        className={field}
        value={filters.status}
        onChange={(status) => onChange({ ...filters, status })}
        options={[
          { value: "", label: "All statuses" },
          ...BOOKING_STATUSES.map((s) => ({ value: s, label: s })),
        ]}
      />
      <OperateSelect
        aria-label="Payment"
        className={field}
        value={filters.payment}
        onChange={(payment) => onChange({ ...filters, payment })}
        options={[
          { value: "", label: "All payments" },
          ...PAYMENT_STATUSES.map((p) => ({ value: p, label: p })),
        ]}
      />
      <OperateSelect
        aria-label="Facility"
        className={field}
        value={filters.facilityId}
        onChange={(facilityId) => onChange({ ...filters, facilityId })}
        options={[
          { value: "", label: "All facilities" },
          ...facilities.map((f) => ({ value: f.id, label: f.name })),
        ]}
      />
      <OperateSelect
        aria-label="Activity"
        className={field}
        value={filters.activity}
        onChange={(activity) => onChange({ ...filters, activity })}
        options={[
          { value: "", label: "All activities" },
          ...activities.map((a) => ({ value: a, label: a })),
        ]}
      />
      <OperateSelect
        aria-label="Source"
        className={field}
        value={filters.source}
        onChange={(source) => onChange({ ...filters, source })}
        options={[
          { value: "", label: "All sources" },
          ...BOOKING_SOURCES.map((s) => ({ value: s, label: s })),
        ]}
      />
    </div>
  );
}
