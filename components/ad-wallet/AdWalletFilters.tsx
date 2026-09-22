import OperateSelect from "@/components/shell/OperateSelect";
import {
  filtersAreActive,
  TXN_STATUSES,
  TXN_TYPES,
  type WalletFiltersState,
} from "./mockData";

type AdWalletFiltersProps = {
  filters: WalletFiltersState;
  campaignOptions: string[];
  onChange: (next: WalletFiltersState) => void;
  onClear: () => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none focus:border-orange";

export default function AdWalletFilters({
  filters,
  campaignOptions,
  onChange,
  onClear,
}: AdWalletFiltersProps) {
  const active = filtersAreActive(filters);

  return (
    <div className="mb-4 flex flex-wrap gap-2 rounded-lg border border-border bg-dark p-3">
      <input
        type="search"
        placeholder="Search transaction or campaign"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${inputField} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search transactions"
      />
      <OperateSelect
        aria-label="Transaction type"
        className={field}
        value={filters.type}
        onChange={(type) =>
          onChange({
            ...filters,
            type: type as WalletFiltersState["type"],
          })
        }
        options={[
          { value: "", label: "All types" },
          ...TXN_TYPES.map((t) => ({ value: t, label: t })),
        ]}
      />
      <OperateSelect
        aria-label="Date"
        className={field}
        value={filters.datePreset}
        onChange={(datePreset) =>
          onChange({
            ...filters,
            datePreset: datePreset as WalletFiltersState["datePreset"],
          })
        }
        options={[
          { value: "", label: "All dates" },
          { value: "week", label: "This Week" },
          { value: "month", label: "This Month" },
          { value: "custom", label: "Custom" },
        ]}
      />
      {filters.datePreset === "custom" ? (
        <>
          <input
            type="date"
            value={filters.customFrom}
            onChange={(e) =>
              onChange({ ...filters, customFrom: e.target.value })
            }
            className={inputField}
            aria-label="From date"
          />
          <input
            type="date"
            value={filters.customTo}
            onChange={(e) => onChange({ ...filters, customTo: e.target.value })}
            className={inputField}
            aria-label="To date"
          />
        </>
      ) : null}
      <OperateSelect
        aria-label="Campaign"
        className={field}
        value={filters.campaign}
        onChange={(campaign) => onChange({ ...filters, campaign })}
        options={[
          { value: "", label: "All campaigns" },
          ...campaignOptions.map((c) => ({ value: c, label: c })),
        ]}
      />
      <OperateSelect
        aria-label="Status"
        className={field}
        value={filters.status}
        onChange={(status) =>
          onChange({
            ...filters,
            status: status as WalletFiltersState["status"],
          })
        }
        options={[
          { value: "", label: "All statuses" },
          ...TXN_STATUSES.map((s) => ({ value: s, label: s })),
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
