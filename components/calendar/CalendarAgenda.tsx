"use client";

import {
  addDays,
  parseDateKey,
  startOfWeekMonday,
  type CalendarFacility,
  type CalendarItem,
} from "./mockData";

type CalendarAgendaProps = {
  anchorDate: string;
  items: CalendarItem[];
  facilities: CalendarFacility[];
  selectedId: string | null;
  onSelectItem: (item: CalendarItem) => void;
};

export default function CalendarAgenda({
  anchorDate,
  items,
  facilities,
  selectedId,
  onSelectItem,
}: CalendarAgendaProps) {
  const start = startOfWeekMonday(anchorDate);
  const end = addDays(start, 13);
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));

  const upcoming = items
    .filter((i) => i.date >= start && i.date <= end)
    .slice()
    .sort((a, b) => {
      const c = a.date.localeCompare(b.date);
      if (c !== 0) return c;
      return a.startTime.localeCompare(b.startTime);
    });

  return (
    <div className="rounded-lg border border-border bg-dark">
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-cream">Upcoming agenda</h3>
        <p className="text-[11px] text-cream-dim">Next 14 days from week start</p>
      </div>
      <ul className="divide-y divide-border">
        {upcoming.length === 0 ? (
          <li className="px-4 py-8 text-sm text-cream-dim">No scheduled items in this range.</li>
        ) : (
          upcoming.map((item) => {
            const facility = facilityMap.get(item.facilityId);
            const dateLabel = parseDateKey(item.date).toLocaleDateString("en-IN", {
              weekday: "short",
              day: "numeric",
              month: "short",
            });
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className={[
                    "flex w-full flex-col gap-1 px-4 py-3 text-left hover:bg-dark2 sm:flex-row sm:items-center sm:justify-between",
                    selectedId === item.id ? "bg-orange-dim" : "",
                  ].join(" ")}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cream">{item.title}</p>
                    <p className="text-[12px] text-cream-dim">
                      {dateLabel} · {item.startTime}–{item.endTime} ·{" "}
                      {facility?.name ?? item.facilityId} · {item.activityType}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded border border-border bg-dark2 px-2 py-0.5 text-[10px] font-semibold text-cream-dim">
                      {item.kind === "booking" ? item.status ?? "Booking" : item.kind}
                    </span>
                    {item.payment ? (
                      <span className="rounded border border-border bg-dark2 px-2 py-0.5 text-[10px] font-semibold text-cream-dim">
                        {item.payment}
                      </span>
                    ) : null}
                  </div>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
