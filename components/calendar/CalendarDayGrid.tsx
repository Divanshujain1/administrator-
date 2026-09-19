"use client";

import BookingChip from "./BookingChip";
import OpsBlockChip from "./OpsBlockChip";
import {
  CALENDAR_HOURS,
  formatHourLabel,
  startHourFromTime,
  type CalendarFacility,
  type CalendarItem,
} from "./mockData";

type CalendarDayGridProps = {
  facilities: CalendarFacility[];
  items: CalendarItem[];
  dateKey: string;
  selectedId: string | null;
  dragOverKey: string | null;
  onSelectItem: (item: CalendarItem) => void;
  onOpenSlot: (facilityId: string, hour: number) => void;
  onDragStart: (item: CalendarItem) => void;
  onDragOverSlot: (facilityId: string, hour: number, valid: boolean) => void;
  onDropSlot: (facilityId: string, hour: number) => void;
  onDragLeave: () => void;
  isConflict: (facilityId: string, hour: number, excludeId?: string) => boolean;
  draggingId: string | null;
};

export default function CalendarDayGrid({
  facilities,
  items,
  dateKey,
  selectedId,
  dragOverKey,
  onSelectItem,
  onOpenSlot,
  onDragStart,
  onDragOverSlot,
  onDropSlot,
  onDragLeave,
  isConflict,
  draggingId,
}: CalendarDayGridProps) {
  const dayItems = items.filter((i) => i.date === dateKey);
  const colTemplate = `78px repeat(${Math.max(facilities.length, 1)}, minmax(190px, 1fr))`;

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-dark">
      <div
        className="resource-calendar min-w-[980px]"
        style={{ display: "grid", gridTemplateColumns: colTemplate }}
      >
        <div className="border-b border-r border-border bg-dark2 px-2 py-3 text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
          Time
        </div>
        {facilities.map((facility) => (
          <div
            key={facility.id}
            className="border-b border-r border-border bg-dark2 px-3 py-3 last:border-r-0"
          >
            <p className="text-sm font-semibold text-cream">{facility.name}</p>
            <p className="mt-0.5 text-[11px] text-cream-dim">
              {facility.sport} · {facility.status}
            </p>
          </div>
        ))}

        {CALENDAR_HOURS.map((hour) => (
          <div key={`row-${hour}`} className="contents">
            <div className="border-b border-r border-border px-2 py-2 text-[11px] font-medium text-cream-dim">
              {formatHourLabel(hour)}
            </div>
            {facilities.map((facility) => {
              const slotKey = `${facility.id}:${hour}`;
              const slotItems = dayItems.filter(
                (i) =>
                  i.facilityId === facility.id && startHourFromTime(i.startTime) === hour,
              );
              const over = dragOverKey === slotKey;
              const conflicting =
                over && draggingId && isConflict(facility.id, hour, draggingId);

              return (
                <div
                  key={slotKey}
                  data-cal-slot
                  data-cal-drop
                  onDragOver={(e) => {
                    e.preventDefault();
                    const valid = !isConflict(facility.id, hour, draggingId ?? undefined);
                    e.dataTransfer.dropEffect = valid ? "move" : "none";
                    onDragOverSlot(facility.id, hour, valid);
                  }}
                  onDragLeave={onDragLeave}
                  onDrop={(e) => {
                    e.preventDefault();
                    onDropSlot(facility.id, hour);
                  }}
                  onClick={() => {
                    if (slotItems.length === 0) onOpenSlot(facility.id, hour);
                  }}
                  className={[
                    "group relative min-h-[68px] border-b border-r border-border bg-black p-1.5 last:border-r-0",
                    over && !conflicting ? "bg-orange-dim" : "",
                    over && conflicting ? "bg-red-500/20" : "",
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
                  {slotItems.length === 0 ? (
                    <span
                      className="pointer-events-none absolute top-1 right-1 hidden h-6 w-6 place-items-center rounded bg-orange text-xs font-bold text-black group-hover:grid"
                      aria-hidden
                    >
                      ＋
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
