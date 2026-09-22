import OperateSelect from "@/components/shell/OperateSelect";
import {
  filtersAreActive,
  type ReviewFiltersState,
} from "./mockData";

type ReviewFiltersProps = {
  filters: ReviewFiltersState;
  facilityOptions: { id: string; name: string }[];
  onChange: (next: ReviewFiltersState) => void;
  onClear: () => void;
};

const field =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none focus:border-orange";

export default function ReviewFilters({
  filters,
  facilityOptions,
  onChange,
  onClear,
}: ReviewFiltersProps) {
  const active = filtersAreActive(filters);

  return (
    <div className="mb-4 flex flex-wrap gap-2 rounded-lg border border-border bg-dark p-3">
      <input
        type="search"
        placeholder="Search reviewer, text, or facility"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${inputField} min-w-[220px] flex-1 placeholder:text-cream-dim`}
        aria-label="Search reviews"
      />
      <OperateSelect
        aria-label="Rating"
        className={field}
        value={filters.rating}
        onChange={(rating) =>
          onChange({
            ...filters,
            rating: rating as ReviewFiltersState["rating"],
          })
        }
        options={[
          { value: "", label: "All ratings" },
          { value: "5", label: "5 stars" },
          { value: "4", label: "4 stars" },
          { value: "3", label: "3 stars" },
          { value: "2", label: "2 stars" },
          { value: "1", label: "1 star" },
        ]}
      />
      <OperateSelect
        aria-label="Response status"
        className={field}
        value={filters.response}
        onChange={(response) =>
          onChange({
            ...filters,
            response: response as ReviewFiltersState["response"],
          })
        }
        options={[
          { value: "", label: "All responses" },
          { value: "Needs Response", label: "Needs Response" },
          { value: "Responded", label: "Responded" },
        ]}
      />
      <OperateSelect
        aria-label="Facility"
        className={field}
        value={filters.facilityId}
        onChange={(facilityId) => onChange({ ...filters, facilityId })}
        options={[
          { value: "", label: "All facilities" },
          ...facilityOptions.map((f) => ({ value: f.id, label: f.name })),
        ]}
      />
      <OperateSelect
        aria-label="Date"
        className={field}
        value={filters.datePreset}
        onChange={(datePreset) =>
          onChange({
            ...filters,
            datePreset: datePreset as ReviewFiltersState["datePreset"],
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
        aria-label="Sentiment"
        className={field}
        value={filters.sentiment}
        onChange={(sentiment) =>
          onChange({
            ...filters,
            sentiment: sentiment as ReviewFiltersState["sentiment"],
          })
        }
        options={[
          { value: "", label: "All sentiments" },
          { value: "Positive", label: "Positive" },
          { value: "Neutral", label: "Neutral" },
          { value: "Negative", label: "Negative" },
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
