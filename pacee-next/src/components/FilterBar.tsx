"use client";

export default function FilterBar({
  labels,
  values,
  activeValue,
  defaultActive = 0,
  onChange,
}: {
  labels: string[];
  values?: string[];
  activeValue?: string;
  defaultActive?: number;
  onChange?: (value: string) => void;
}) {
  const filterValues = values || labels;

  const currentValue =
    activeValue !== undefined
      ? activeValue
      : filterValues[defaultActive] || "";

  return (
    <div className="filters">
      {labels.map((label, index) => {
        const value = filterValues[index] ?? label;
        const active = value === currentValue;

        return (
          <button
            key={label}
            type="button"
            className={`filter${active ? " active" : ""}`}
            onClick={() => onChange?.(value)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}