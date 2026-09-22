import OperateSelect from "@/components/shell/OperateSelect";
import {
  CAMPAIGN_CHANNELS,
  CAMPAIGN_OBJECTIVES,
  CAMPAIGN_STATUSES,
  filtersAreActive,
  type CampaignFiltersState,
} from "./mockData";

type CampaignFiltersProps = {
  filters: CampaignFiltersState;
  onChange: (next: CampaignFiltersState) => void;
  onClear: () => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none focus:border-orange";

export default function CampaignFilters({
  filters,
  onChange,
  onClear,
}: CampaignFiltersProps) {
  const active = filtersAreActive(filters);

  return (
    <div className="mb-4 flex flex-wrap gap-2 rounded-lg border border-border bg-dark p-3">
      <input
        type="search"
        placeholder="Search name or campaign ID"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${inputField} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search campaigns"
      />
      <OperateSelect
        aria-label="Status"
        className={field}
        value={filters.status}
        onChange={(status) => onChange({ ...filters, status })}
        options={[
          { value: "", label: "All statuses" },
          ...CAMPAIGN_STATUSES.map((s) => ({ value: s, label: s })),
        ]}
      />
      <OperateSelect
        aria-label="Channel"
        className={field}
        value={filters.channel}
        onChange={(channel) => onChange({ ...filters, channel })}
        options={[
          { value: "", label: "All channels" },
          ...CAMPAIGN_CHANNELS.map((c) => ({ value: c, label: c })),
        ]}
      />
      <OperateSelect
        aria-label="Objective"
        className={field}
        value={filters.objective}
        onChange={(objective) => onChange({ ...filters, objective })}
        options={[
          { value: "", label: "All objectives" },
          ...CAMPAIGN_OBJECTIVES.map((o) => ({ value: o, label: o })),
        ]}
      />
      <OperateSelect
        aria-label="Date"
        className={field}
        value={filters.datePreset}
        onChange={(datePreset) =>
          onChange({
            ...filters,
            datePreset: datePreset as CampaignFiltersState["datePreset"],
          })
        }
        options={[
          { value: "", label: "All dates" },
          { value: "week", label: "This Week" },
          { value: "month", label: "This Month" },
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
