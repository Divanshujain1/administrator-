export type CalendarMode = "day" | "week" | "agenda";

type CalendarToolbarProps = {
  mode: CalendarMode;
  dateLabel: string;
  dateValue: string;
  onModeChange: (mode: CalendarMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onDateChange: (value: string) => void;
  onPrint: () => void;
};

const btn =
  "rounded-lg border border-border bg-dark2 px-3 py-2 text-sm font-medium text-cream transition-colors hover:border-orange/40 hover:text-orange";

export default function CalendarToolbar({
  mode,
  dateLabel,
  dateValue,
  onModeChange,
  onPrev,
  onNext,
  onToday,
  onDateChange,
  onPrint,
}: CalendarToolbarProps) {
  const modes: { id: CalendarMode; label: string }[] = [
    { id: "day", label: "Day" },
    { id: "week", label: "Week" },
    { id: "agenda", label: "Agenda" },
  ];

  return (
    <div className="mb-3 flex flex-col gap-3 rounded-lg border border-border bg-dark p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onPrev} aria-label="Previous" className={btn}>
          ←
        </button>
        <button type="button" onClick={onToday} className={btn}>
          Today
        </button>
        <button type="button" onClick={onNext} aria-label="Next" className={btn}>
          →
        </button>
        <p className="px-1 text-sm font-semibold text-cream">{dateLabel}</p>
        <label className="sr-only" htmlFor="calendar-date-picker">
          Calendar date
        </label>
        <input
          id="calendar-date-picker"
          type="date"
          value={dateValue}
          onChange={(e) => onDateChange(e.target.value)}
          className="rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] accent-orange focus:border-orange"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border bg-dark2 p-0.5">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onModeChange(m.id)}
              className={[
                "rounded-md px-3 py-1.5 text-sm font-semibold transition-colors",
                mode === m.id
                  ? "bg-orange text-black"
                  : "text-cream-dim hover:text-cream",
              ].join(" ")}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={onPrint} className={btn}>
          Print
        </button>
      </div>
    </div>
  );
}
