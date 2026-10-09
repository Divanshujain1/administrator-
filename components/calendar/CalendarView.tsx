"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { downloadCsv } from "@/components/shell/exportCsv";
import CalendarHeader from "./CalendarHeader";
import CalendarToolbar, { type CalendarMode } from "./CalendarToolbar";
import CalendarFilters from "./CalendarFilters";
import CalendarLegend from "./CalendarLegend";
import CalendarDayGrid from "./CalendarDayGrid";
import CalendarWeekGrid from "./CalendarWeekGrid";
import CalendarAgenda from "./CalendarAgenda";
import SlotActionMenu, { type SlotAction, type SlotFormState } from "./SlotActionMenu";
import BookingDetailPopover from "./BookingDetailPopover";
import CalendarEditDrawer from "./CalendarEditDrawer";
import CalendarRescheduleDrawer from "./CalendarRescheduleDrawer";
import CalendarPaymentDrawer from "./CalendarPaymentDrawer";
import {
  EMPTY_FILTERS,
  addDays,
  filterCalendarItems,
  formatDateKey,
  formatHourLabel,
  getCalendarData,
  hasSlotConflict,
  nextCalendarId,
  parseDateKey,
  startOfWeekMonday,
  type ActivityType,
  type CalendarFiltersState,
  type CalendarItem,
  type CalendarItemKind,
  type PaymentStatus,
} from "./mockData";
import { fetchBookings, createBooking, cancelBooking } from "@/lib/api";

type SlotTarget = {
  dateKey: string;
  facilityId: string;
  hour: number;
} | null;

type ScheduleMode = "move" | "duplicate" | null;
type CalendarPanel = "edit" | "payment" | null;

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

function itemFromSlotForm(
  action: SlotAction,
  form: SlotFormState,
  target: { dateKey: string; facilityId: string; hour: number },
  id: string,
): CalendarItem {
  const startTime = formatHourLabel(target.hour);
  const endTime = formatHourLabel(Math.min(target.hour + 1, 23));
  const base = {
    id,
    facilityId: target.facilityId,
    date: target.dateKey,
    startTime,
    endTime,
  };

  switch (action.id) {
    case "booking":
      return {
        ...base,
        kind: "booking",
        title: form.customer.trim(),
        customer: form.customer.trim(),
        activityType: form.recurring ? "Recurring" : "Standard",
        status: "Confirmed",
        payment: "Pending",
        players: form.players ? Number(form.players) : undefined,
        source: "Venue staff",
        note: form.notes.trim() || undefined,
      };
    case "block":
      return {
        ...base,
        kind: form.blockKind === "Maintenance" ? "maintenance" : "block",
        title: form.blockReason.trim(),
        activityType: form.blockKind,
        note: form.notes.trim() || undefined,
      };
    case "open-match":
      return {
        ...base,
        kind: "booking",
        title: `Open match · ${form.skillLevel}`,
        activityType: "Open match",
        status: "Confirmed",
        payment: "Pending",
        players: form.spots ? Number(form.spots) : 8,
        source: "Venue staff",
        note: form.notes.trim() || undefined,
      };
    case "event":
      return {
        ...base,
        kind: "event",
        title: form.eventName.trim(),
        activityType: "Tournament",
        players: form.capacity ? Number(form.capacity) : undefined,
        note: form.notes.trim() || undefined,
      };
    case "class":
      return {
        ...base,
        kind: "event",
        title: form.className.trim(),
        customer: form.coach.trim() || undefined,
        activityType: "Class",
        players: form.capacity ? Number(form.capacity) : undefined,
        note: form.notes.trim() || undefined,
      };
    default:
      return {
        ...base,
        kind: "block" as CalendarItemKind,
        title: form.holidayTitle.trim() || "Venue closed",
        activityType: "Blocking" as ActivityType,
        note: form.notes.trim() || undefined,
      };
  }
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
  const [panel, setPanel] = useState<CalendarPanel>(null);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>(null);
  const [toast, setToast] = useState<string | null>(null);

  const seed = useMemo(
    () => getCalendarData(selectedVenueId, new Date()),
    [selectedVenueId],
  );

  useEffect(() => {
    setItems(seed.items.map((i) => ({ ...i })));
    setFilters(EMPTY_FILTERS);
    setSelectedItemId(null);
    setSlotMenu(null);
    setGlobalSlotMenu(false);
    setDraggingId(null);
    setDragOverKey(null);
    setPanel(null);
    setScheduleMode(null);
    setToast(null);

    let cancelled = false;
    async function loadDbBookings() {
      try {
        const res = await fetchBookings();
        if (cancelled || !res || !Array.isArray(res.bookings) || res.bookings.length === 0) return;
        const fallbackFacId = seed.facilities[0]?.id || "f-1";
        const dbItems: CalendarItem[] = res.bookings.map((b: any) => ({
          id: String(b.id),
          facilityId: fallbackFacId,
          title: b.customer_name || "Customer Booking",
          customer: b.customer_name || "Customer",
          phone: b.customer_phone || undefined,
          kind: "booking",
          date: b.booking_date ? String(b.booking_date).slice(0, 10) : formatDateKey(new Date()),
          startTime: (b.start_time || "09:00").slice(0, 5),
          endTime: (b.end_time || "10:00").slice(0, 5),
          activityType: "Standard",
          status: b.status === "cancelled" ? "Cancelled" : "Confirmed",
          payment: "Paid",
          source: "Venue staff",
        }));
        setItems((prev) => {
          const merged = [...dbItems];
          for (const item of prev) {
            if (!merged.some((m) => m.id === item.id)) merged.push(item);
          }
          return merged;
        });
      } catch {
        // fallback
      }
    }
    loadDbBookings();
    return () => {
      cancelled = true;
    };
  }, [seed]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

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

  function showToast(message: string) {
    setToast(message);
  }

  const isConflict = useCallback(
    (facilityId: string, hour: number, excludeId?: string) =>
      hasSlotConflict(items, facilityId, selectedDate, hour, excludeId),
    [items, selectedDate],
  );

  const moveDelta = mode === "week" ? 7 : 1;

  function openSlot(facilityId: string, hour: number, dateKey = selectedDate) {
    setSelectedItemId(null);
    setPanel(null);
    setScheduleMode(null);
    setSlotMenu({ dateKey, facilityId, hour });
  }

  function applyItemMove(
    itemId: string,
    facilityId: string,
    dateKey: string,
    hour: number,
  ) {
    if (hasSlotConflict(items, facilityId, dateKey, hour, itemId)) {
      setDragOverKey(null);
      setDraggingId(null);
      return false;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const duration =
          parseInt(item.endTime.slice(0, 2), 10) - parseInt(item.startTime.slice(0, 2), 10) ||
          1;
        const start = `${String(hour).padStart(2, "0")}:00`;
        const endHour = Math.min(hour + Math.max(duration, 1), 23);
        const end = `${String(endHour).padStart(2, "0")}:00`;
        return {
          ...item,
          facilityId,
          date: dateKey,
          startTime: start,
          endTime: end,
        };
      }),
    );
    setDragOverKey(null);
    setDraggingId(null);
    return true;
  }

  function onDropDaySlot(facilityId: string, hour: number) {
    if (!draggingId) return;
    if (applyItemMove(draggingId, facilityId, selectedDate, hour)) {
      showToast("Booking moved");
    }
  }

  function onDropWeekSlot(dateKey: string, hour: number) {
    if (!draggingId) return;
    const current = items.find((i) => i.id === draggingId);
    if (!current) return;
    if (applyItemMove(draggingId, current.facilityId, dateKey, hour)) {
      setSelectedDate(dateKey);
      showToast("Booking moved");
    }
  }

  function onSlotAction(action: SlotAction, form: SlotFormState) {
    const target =
      slotMenu ??
      ({
        dateKey: selectedDate,
        facilityId: facilities[0]?.id ?? "",
        hour: 18,
      } as const);
    if (!target.facilityId) {
      showToast("No facility available");
      return;
    }
    const created = itemFromSlotForm(action, form, target, nextCalendarId(items));
    setItems((prev) => [created, ...prev]);
    setSlotMenu(null);
    setGlobalSlotMenu(false);
    setSelectedDate(created.date);
    showToast(`${created.title} added`);

    if (action.id === "booking") {
      createBooking({
        bookingDate: created.date,
        startTime: created.startTime,
        endTime: created.endTime,
        facilityId: target.facilityId.startsWith("f-") ? null : target.facilityId,
        internalNotes: form.notes || null,
        playerCount: form.players ? Number(form.players) : null,
      }).catch((err) => {
        console.warn("Failed to save booking to Neon DB:", err);
      });
    }
  }

  function patchItem(id: string, patch: Partial<CalendarItem>) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function onDetailAction(label: string) {
    if (!selectedItem) return;
    switch (label) {
      case "Edit":
      case "Add note":
        setPanel("edit");
        break;
      case "Move":
      case "Reschedule":
        setScheduleMode("move");
        break;
      case "Duplicate":
        setScheduleMode("duplicate");
        break;
      case "Collect / record payment":
        setPanel("payment");
        break;
      case "Check in":
        patchItem(selectedItem.id, { status: "Checked in" });
        showToast("Player checked in");
        break;
      case "Cancel":
        patchItem(selectedItem.id, { status: "Cancelled" });
        cancelBooking(selectedItem.id).catch((err) => {
          console.warn("Failed to cancel booking in Neon DB:", err);
        });
        showToast("Booking cancelled");
        break;
      default:
        break;
    }
  }

  function exportVisible() {
    downloadCsv(
      `calendar-${selectedDate}.csv`,
      [
        "Title",
        "Kind",
        "Date",
        "Start",
        "End",
        "Facility",
        "Activity",
        "Status",
        "Payment",
        "Players",
      ],
      filteredItems.map((item) => [
        item.title,
        item.kind,
        item.date,
        item.startTime,
        item.endTime,
        facilityName(item.facilityId),
        item.activityType,
        item.status ?? "",
        item.payment ?? "",
        item.players ?? "",
      ]),
    );
    showToast("Calendar exported");
  }

  const slotContext =
    slotMenu != null
      ? `${facilityName(slotMenu.facilityId)} · ${slotMenu.dateKey} · ${formatHourLabel(slotMenu.hour)}`
      : undefined;

  const detailsOpen = selectedItem != null && panel == null && scheduleMode == null;

  return (
    <div>
      <CalendarHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={exportVisible}
        onBlockFacility={() => {
          setSelectedItemId(null);
          setGlobalSlotMenu(true);
        }}
        onNewActivity={() => {
          setSelectedItemId(null);
          setGlobalSlotMenu(true);
        }}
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
        onPrint={() => window.print()}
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
            setPanel(null);
            setScheduleMode(null);
            setSelectedItemId(item.id);
          }}
          onOpenSlot={(facilityId, hour) => openSlot(facilityId, hour)}
          onDragStart={(item) => setDraggingId(item.id)}
          onDragOverSlot={(facilityId, hour) => setDragOverKey(`${facilityId}:${hour}`)}
          onDropSlot={onDropDaySlot}
          onDragLeave={() => setDragOverKey(null)}
          isConflict={isConflict}
        />
      ) : null}

      {mode === "week" ? (
        <CalendarWeekGrid
          anchorDate={selectedDate}
          items={filteredItems}
          selectedId={selectedItemId}
          dragOverKey={dragOverKey}
          draggingId={draggingId}
          onSelectItem={(item) => {
            setPanel(null);
            setScheduleMode(null);
            setSelectedItemId(item.id);
          }}
          onOpenSlot={(dateKey, hour) =>
            openSlot(facilities[0]?.id ?? "", hour, dateKey)
          }
          onDragStart={(item) => setDraggingId(item.id)}
          onDragOverSlot={(dateKey, hour) => setDragOverKey(`${dateKey}:${hour}`)}
          onDropSlot={onDropWeekSlot}
          onDragLeave={() => setDragOverKey(null)}
        />
      ) : null}

      {mode === "agenda" ? (
        <CalendarAgenda
          anchorDate={selectedDate}
          items={filteredItems}
          facilities={facilities}
          selectedId={selectedItemId}
          onSelectItem={(item) => {
            setPanel(null);
            setScheduleMode(null);
            setSelectedItemId(item.id);
          }}
        />
      ) : null}

      <SlotActionMenu
        open={slotMenu != null || globalSlotMenu}
        contextLabel={
          globalSlotMenu && !slotMenu
            ? "Choose an activity type to schedule."
            : slotContext
        }
        onClose={() => {
          setSlotMenu(null);
          setGlobalSlotMenu(false);
        }}
        onSelectAction={onSlotAction}
      />

      <BookingDetailPopover
        item={detailsOpen ? selectedItem : null}
        facility={
          selectedItem
            ? facilities.find((f) => f.id === selectedItem.facilityId)
            : undefined
        }
        onClose={() => setSelectedItemId(null)}
        onAction={onDetailAction}
      />

      <CalendarEditDrawer
        item={panel === "edit" ? selectedItem : null}
        onClose={() => setPanel(null)}
        onSave={(patch) => {
          if (!selectedItem) return;
          patchItem(selectedItem.id, patch);
          setPanel(null);
          showToast("Booking updated");
        }}
      />

      <CalendarRescheduleDrawer
        item={scheduleMode ? selectedItem : null}
        facilities={facilities}
        mode={scheduleMode ?? "move"}
        onClose={() => setScheduleMode(null)}
        onSave={(next) => {
          if (!selectedItem || !scheduleMode) return;
          if (scheduleMode === "duplicate") {
            const copy: CalendarItem = {
              ...selectedItem,
              ...next,
              id: nextCalendarId(items),
              title: `${selectedItem.title} (copy)`,
              status: selectedItem.status === "Cancelled" ? "Confirmed" : selectedItem.status,
            };
            setItems((prev) => [copy, ...prev]);
            setSelectedDate(copy.date);
            setSelectedItemId(copy.id);
            showToast("Booking duplicated");
          } else {
            patchItem(selectedItem.id, next);
            setSelectedDate(next.date);
            showToast("Booking rescheduled");
          }
          setScheduleMode(null);
        }}
      />

      <CalendarPaymentDrawer
        item={panel === "payment" ? selectedItem : null}
        onClose={() => setPanel(null)}
        onSave={(payment: PaymentStatus) => {
          if (!selectedItem) return;
          patchItem(selectedItem.id, { payment });
          setPanel(null);
          showToast("Payment status updated");
        }}
      />

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[100] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
