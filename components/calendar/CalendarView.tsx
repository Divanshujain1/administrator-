"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import CalendarHeader from "./CalendarHeader";
import CalendarToolbar, { type CalendarMode } from "./CalendarToolbar";
import CalendarFilters from "./CalendarFilters";
import CalendarLegend from "./CalendarLegend";
import CalendarDayGrid from "./CalendarDayGrid";
import CalendarWeekGrid from "./CalendarWeekGrid";
import CalendarAgenda from "./CalendarAgenda";
import SlotActionMenu, { type SlotAction } from "./SlotActionMenu";
import BookingDetailPopover from "./BookingDetailPopover";
import {
  EMPTY_FILTERS,
  addDays,
  filterCalendarItems,
  formatDateKey,
  formatHourLabel,
  getCalendarData,
  hasSlotConflict,
  parseDateKey,
  startOfWeekMonday,
  type CalendarFiltersState,
  type CalendarItem,
} from "./mockData";

type SlotTarget = {
  dateKey: string;
  facilityId: string;
  hour: number;
} | null;

function weekRangeLabel(dateKey: string): string {
  const start = parseDateKey(startOfWeekMonday(dateKey));
  const end = parseDateKey(addDays(startOfWeekMonday(dateKey), 6));
  const a = start.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const b = end.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${a} – ${b}`;
}

export default function CalendarView() {
  const { selectedVenueId, selectedVenue } = useVenue();
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(new Date()));
  const [mode, setMode] = useState<CalendarMode>("day");
  const [filters, setFilters] = useState<CalendarFiltersState>(EMPTY_FILTERS);
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [slotMenu, setSlotMenu] = useState<SlotTarget>(null);
  const [globalSlotMenu, setGlobalSlotMenu] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const seed = useMemo(
    () => getCalendarData(selectedVenueId, new Date()),
    [selectedVenueId],
  );

  useEffect(() => {
    setItems(seed.items.map((i) => ({ ...i })));
    setFilters(EMPTY_FILTERS);
    setSelectedItemId(null);
    setSlotMenu(null);
    setDraggingId(null);
    setDragOverKey(null);
  }, [seed]);

  const facilities = seed.facilities;
  const filteredItems = useMemo(
    () => filterCalendarItems(items, facilities, filters),
    [items, facilities, filters],
  );

  const selectedItem = selectedItemId
    ? items.find((i) => i.id === selectedItemId) ?? null
    : null;

  const dateLabel = useMemo(() => {
    if (mode === "agenda") return "Upcoming agenda";
    if (mode === "week") return weekRangeLabel(selectedDate);
    return parseDateKey(selectedDate).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [mode, selectedDate]);

  const facilityName = useCallback(
    (id: string) => facilities.find((f) => f.id === id)?.name ?? id,
    [facilities],
  );

  const placeholder = useCallback((label: string) => {
    window.alert(`${label} — coming soon (frontend placeholder).`);
  }, []);

  const isConflict = useCallback(
    (facilityId: string, hour: number, excludeId?: string) =>
      hasSlotConflict(items, facilityId, selectedDate, hour, excludeId),
    [items, selectedDate],
  );

  const moveDelta = mode === "week" ? 7 : 1;

  function openSlot(facilityId: string, hour: number, dateKey = selectedDate) {
    setSelectedItemId(null);
    setSlotMenu({ dateKey, facilityId, hour });
  }

  function onDropSlot(facilityId: string, hour: number) {
    if (!draggingId) return;
    if (hasSlotConflict(items, facilityId, selectedDate, hour, draggingId)) {
      setDragOverKey(null);
      setDraggingId(null);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== draggingId) return item;
        const duration =
          parseInt(item.endTime.slice(0, 2), 10) - parseInt(item.startTime.slice(0, 2), 10) ||
          1;
        const start = `${String(hour).padStart(2, "0")}:00`;
        const endHour = Math.min(hour + Math.max(duration, 1), 23);
        const end = `${String(endHour).padStart(2, "0")}:00`;
        return {
          ...item,
          facilityId,
          date: selectedDate,
          startTime: start,
          endTime: end,
        };
      }),
    );
    setDragOverKey(null);
    setDraggingId(null);
  }

  function onSlotAction(action: SlotAction) {
    placeholder(action.label);
    setSlotMenu(null);
    setGlobalSlotMenu(false);
  }

  const slotContext =
    slotMenu != null
      ? `${facilityName(slotMenu.facilityId)} · ${slotMenu.dateKey} · ${formatHourLabel(slotMenu.hour)}`
      : undefined;

  return (
    <div>
      <CalendarHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={() => placeholder("Export view")}
        onBlockFacility={() => {
          setGlobalSlotMenu(true);
        }}
        onNewActivity={() => setGlobalSlotMenu(true)}
      />

      <CalendarToolbar
        mode={mode}
        dateLabel={dateLabel}
        dateValue={selectedDate}
        onModeChange={setMode}
        onPrev={() => setSelectedDate((d) => addDays(d, -moveDelta))}
        onNext={() => setSelectedDate((d) => addDays(d, moveDelta))}
        onToday={() => setSelectedDate(formatDateKey(new Date()))}
        onDateChange={setSelectedDate}
        onPrint={() => placeholder("Print")}
      />

      <CalendarFilters facilities={facilities} filters={filters} onChange={setFilters} />
      <CalendarLegend />

      {mode === "day" ? (
        <CalendarDayGrid
          facilities={facilities}
          items={filteredItems}
          dateKey={selectedDate}
          selectedId={selectedItemId}
          dragOverKey={dragOverKey}
          draggingId={draggingId}
          onSelectItem={(item) => {
            setSlotMenu(null);
            setSelectedItemId(item.id);
          }}
          onOpenSlot={(facilityId, hour) => openSlot(facilityId, hour)}
          onDragStart={(item) => setDraggingId(item.id)}
          onDragOverSlot={(facilityId, hour) => setDragOverKey(`${facilityId}:${hour}`)}
          onDropSlot={onDropSlot}
          onDragLeave={() => setDragOverKey(null)}
          isConflict={isConflict}
        />
      ) : null}

      {mode === "week" ? (
        <CalendarWeekGrid
          anchorDate={selectedDate}
          items={filteredItems}
          selectedId={selectedItemId}
          onSelectItem={(item) => setSelectedItemId(item.id)}
          onOpenSlot={(dateKey, hour) =>
            openSlot(facilities[0]?.id ?? "", hour, dateKey)
          }
          onDragStart={(item) => setDraggingId(item.id)}
        />
      ) : null}

      {mode === "agenda" ? (
        <CalendarAgenda
          anchorDate={selectedDate}
          items={filteredItems}
          facilities={facilities}
          selectedId={selectedItemId}
          onSelectItem={(item) => setSelectedItemId(item.id)}
        />
      ) : null}

      <SlotActionMenu
        open={slotMenu != null || globalSlotMenu}
        contextLabel={
          globalSlotMenu && !slotMenu
            ? "Choose an activity type to schedule (placeholder)."
            : slotContext
        }
        onClose={() => {
          setSlotMenu(null);
          setGlobalSlotMenu(false);
        }}
        onSelectAction={onSlotAction}
      />

      <BookingDetailPopover
        item={selectedItem}
        facility={
          selectedItem
            ? facilities.find((f) => f.id === selectedItem.facilityId)
            : undefined
        }
        onClose={() => setSelectedItemId(null)}
        onAction={placeholder}
      />
    </div>
  );
}
