"use client";

import BookingChip from "./BookingChip";
import OpsBlockChip from "./OpsBlockChip";
import {
  CALENDAR_HOURS,
  addDays,
  formatHourLabel,
  parseDateKey,
  startHourFromTime,
  startOfWeekMonday,
  type CalendarItem,
} from "./mockData";

type CalendarWeekGridProps = {
  anchorDate: string;
  items: CalendarItem[];
  selectedId: string | null;
  dragOverKey: string | null;
  draggingId: string | null;
  onSelectItem: (item: CalendarItem) => void;
  onOpenSlot: (dateKey: string, hour: number) => void;
  onDragStart: (item: CalendarItem) => void;
  onDragOverSlot: (dateKey: string, hour: number) => void;
  onDropSlot: (dateKey: string, hour: number) => void;
  onDragLeave: () => void;
};

export default function CalendarWeekGrid({
  anchorDate,
  items,
  selectedId,
  dragOverKey,
  draggingId,
  onSelectItem,
  onOpenSlot,
  onDragStart,
  onDragOverSlot,
  onDropSlot,
  onDragLeave,
}: CalendarWeekGridProps) {
  const weekStart = startOfWeekMonday(anchorDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-dark">
      <div
        className="min-w-[1180px]"
        style={{ display: "grid", gridTemplateColumns: "78px repeat(7, minmax(170px, 1fr))" }}
      >
        <div className="border-b border-r border-border bg-dark2 px-2 py-3 text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
          Time
        </div>
        {days.map((dayKey) => {
          const d = parseDateKey(dayKey);
          const label = d.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
          });
          return (
            <div
              key={dayKey}
              className="border-b border-r border-border bg-dark2 px-3 py-3 last:border-r-0"
            >
              <p className="text-sm font-semibold text-cream">{label}</p>
            </div>
          );
        })}

        {CALENDAR_HOURS.map((hour) => (
          <div key={`wrow-${hour}`} className="contents">
            <div className="border-b border-r border-border px-2 py-2 text-[11px] font-medium text-cream-dim">
              {formatHourLabel(hour)}
            </div>
            {days.map((dayKey) => {
              const slotKey = `${dayKey}:${hour}`;
              const slotItems = items.filter(
                (i) => i.date === dayKey && startHourFromTime(i.startTime) === hour,
              );
              const over = dragOverKey === slotKey;
              return (
                <div
                  key={slotKey}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = draggingId ? "move" : "none";
                    onDragOverSlot(dayKey, hour);
                  }}
                  onDragLeave={onDragLeave}
                  onDrop={(e) => {
                    e.preventDefault();
                    onDropSlot(dayKey, hour);
                  }}
                  onClick={() => {
                    if (slotItems.length === 0) onOpenSlot(dayKey, hour);
                  }}
                  className={[
                    "group relative min-h-[68px] border-b border-r border-border bg-black p-1.5 last:border-r-0",
                    over ? "bg-orange-dim" : "",
                    slotItems.length === 0 ? "cursor-pointer hover:bg-dark2" : "",
                  ].join(" ")}
                >
                  {slotItems.map((item) =>
                    item.kind === "booking" ? (
                      <BookingChip
                        key={item.id}
                        item={item}
                        selected={selectedId === item.id}
                        onSelect={onSelectItem}
                        onDragStart={onDragStart}
                      />
                    ) : (
                      <OpsBlockChip
                        key={item.id}
                        item={item}
                        selected={selectedId === item.id}
                        onSelect={onSelectItem}
                      />
                    ),
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
