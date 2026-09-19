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
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] focus:border-orange";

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
        className={`${field} min-w-[240px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search bookings"
      />
      <select
        aria-label="Date range"
        className={field}
        value={filters.datePreset}
        onChange={(e) =>
          onChange({
            ...filters,
            datePreset: e.target.value as BookingFiltersState["datePreset"],
          })
        }
      >
        <option value="today">Today</option>
        <option value="tomorrow">Tomorrow</option>
        <option value="week">This Week</option>
        <option value="custom">Custom date</option>
      </select>
      {filters.datePreset === "custom" ? (
        <input
          type="date"
          aria-label="Custom date"
          className={field}
          value={filters.customDate}
          onChange={(e) => onChange({ ...filters, customDate: e.target.value })}
        />
      ) : null}
      <select
        aria-label="Status"
        className={field}
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value })}
      >
        <option value="">All statuses</option>
        {BOOKING_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <select
        aria-label="Payment"
        className={field}
        value={filters.payment}
        onChange={(e) => onChange({ ...filters, payment: e.target.value })}
      >
        <option value="">All payments</option>
        {PAYMENT_STATUSES.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <select
        aria-label="Facility"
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
        aria-label="Activity"
        className={field}
        value={filters.activity}
        onChange={(e) => onChange({ ...filters, activity: e.target.value })}
      >
        <option value="">All activities</option>
        {activities.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </select>
      <select
        aria-label="Source"
        className={field}
        value={filters.source}
        onChange={(e) => onChange({ ...filters, source: e.target.value })}
      >
        <option value="">All sources</option>
        {BOOKING_SOURCES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
