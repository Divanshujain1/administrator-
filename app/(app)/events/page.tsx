"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import CreateEventDrawer from "@/components/events/CreateEventDrawer";
import ManageEventDrawer from "@/components/events/ManageEventDrawer";
import {
  getEventsData,
  nextEventId,
  type EventStatus,
  type VenueEvent,
} from "@/components/events/mockData";
import { fetchEvents, createEvent, updateEvent, archiveEvent } from "@/lib/api";

const STATUS_STYLES: Record<string, string> = {
  "Registration open": "bg-orange/15 text-orange border border-orange/30",
  Confirmed: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Upcoming: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  Completed: "bg-border text-cream-dim border border-border",
  Cancelled: "bg-red-500/15 text-red-400 border border-red-500/30",
};

const SPORT_ICON: Record<string, string> = {
  Football: "⚽",
  Badminton: "🏸",
  "Box Cricket": "🏏",
  Padel: "🎾",
  "Multi-sport": "🏅",
  Gym: "💪",
};

function formatEventTime(time: string) {
  if (/^\d{2}:\d{2}$/.test(time)) {
    const [h, m] = time.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  }
  return time;
}

function toUiEvent(db: Record<string, unknown>): VenueEvent {
  const statusMap: Record<string, EventStatus> = {
    registration_open: "Registration open",
    confirmed: "Confirmed",
    upcoming: "Upcoming",
    completed: "Completed",
    cancelled: "Cancelled",
  };
  const rawStatus = String(db.status || "upcoming").toLowerCase();
  const uiStatus = statusMap[rawStatus] || "Upcoming";

  return {
    id: String(db.id),
    name: String(db.name || "Event"),
    sport: String(db.sportName || "Multi-sport"),
    type: String(db.eventType || "Open Match Tournament"),
    venue: "Main Venue Arena",
    date: db.createdAt ? new Date(String(db.createdAt)).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
    time: "18:00",
    teams: `${db.registrationCount ?? 0} registered`,
    capacity: Number(db.capacity) || 20,
    registered: Number(db.registrationCount) || 0,
    revenue: Number(db.revenue) || 0,
    status: uiStatus,
  };
}

export default function EventsPage() {
  const { selectedVenueId } = useVenue();
  const [events, setEvents] = useState<VenueEvent[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [manageId, setManageId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchEvents();
      if (res && Array.isArray(res.events)) {
        setEvents(res.events.map((e) => toUiEvent(e as Record<string, unknown>)));
      } else {
        setEvents([]);
      }
    } catch (err) {
      console.warn("Failed to load events from Neon DB:", err);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
    setSearch("");
    setFilter("All");
    setCreateOpen(false);
    setManageId(null);
    setToast(null);
  }, [selectedVenueId, loadEvents]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(
    () =>
      events.filter(
        (e) =>
          (filter === "All" || e.status === filter || e.type === filter) &&
          (e.name.toLowerCase().includes(search.toLowerCase()) ||
            e.sport.toLowerCase().includes(search.toLowerCase())),
      ),
    [events, filter, search],
  );

  const manageEvent = manageId ? events.find((e) => e.id === manageId) ?? null : null;
  const totalRevenue = events.reduce((s, e) => s + e.revenue, 0);
  const totalRegistered = events.reduce((s, e) => s + e.registered, 0);
  const confirmed = events.filter((e) => e.status === "Confirmed").length;
  const openReg = events.filter((e) => e.status === "Registration open").length;
  const fillRates = events.filter((e) => e.capacity > 0);
  const avgFill = fillRates.length
    ? Math.round(
        fillRates.reduce((s, e) => s + e.registered / e.capacity, 0) / fillRates.length * 100,
      )
    : 0;

  const stats = [
    {
      label: "Events This Month",
      value: String(events.length),
      sub: `${confirmed} confirmed, ${openReg} open`,
      color: "text-cream",
    },
    {
      label: "Total Registered",
      value: `${totalRegistered}`,
      sub: "Players & participants",
      color: "text-orange",
    },
    {
      label: "Projected Revenue",
      value: `₹${totalRevenue.toLocaleString("en-IN")}`,
      sub: "Across all events",
      color: "text-emerald-400",
    },
    {
      label: "Avg. Fill Rate",
      value: `${avgFill}%`,
      sub: "Across open events",
      color: "text-amber-400",
    },
  ];

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Events &amp; Tournaments
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Tournaments, corporate days, open events and player registrations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
        >
          + Create Event
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
              {s.label}
            </p>
            <p
              className={`mt-2 text-2xl font-extrabold ${s.color}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {s.value}
            </p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <p className="text-sm font-bold text-cream">All Events</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search events…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-48 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
                🔍
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-dark p-1">
              {["All", "Confirmed", "Registration open", "Upcoming"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded px-3 py-1.5 text-[11px] font-bold transition-all whitespace-nowrap ${filter === f ? "bg-orange text-ink" : "text-cream-dim hover:text-cream"}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((e) => {
            const fillPct = Math.round((e.registered / e.capacity) * 100);
            return (
              <article
                key={e.id}
                className="flex flex-col rounded-lg border border-border bg-dark p-5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{SPORT_ICON[e.sport] ?? "🏟️"}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cream-dim">
                      {e.type}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[e.status]}`}
                  >
                    {e.status}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-cream leading-snug">{e.name}</h3>

                <div className="mt-3 flex flex-col gap-1 text-xs text-cream-dim">
                  <span>
                    📅 {e.date} · {formatEventTime(e.time)}
                  </span>
                  <span>📍 {e.venue}</span>
                  <span>👥 {e.teams}</span>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-[10px] text-cream-dim mb-1">
                    <span>Registrations</span>
                    <span
                      className={`font-bold ${fillPct >= 90 ? "text-red-400" : fillPct >= 60 ? "text-amber-400" : "text-emerald-400"}`}
                    >
                      {e.registered}/{e.capacity} ({fillPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-border">
                    <div
                      className={`h-full rounded-full ${fillPct >= 90 ? "bg-red-500" : fillPct >= 60 ? "bg-amber-500" : "bg-orange"}`}
                      style={{ width: `${Math.min(fillPct, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm font-bold text-emerald-400">
                    {e.revenue > 0 ? `₹${e.revenue.toLocaleString("en-IN")}` : "Free event"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setManageId(e.id)}
                    className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream"
                  >
                    Manage
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="rounded-lg border border-border bg-dark p-12 text-center">
            <p className="text-cream-dim">No events match your search.</p>
          </div>
        )}
      </div>

      <CreateEventDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={async (draft) => {
          try {
            const rawStatus = draft.status === "Registration open" ? "registration_open" : draft.status.toLowerCase();
            const res = await createEvent({
              name: draft.name,
              eventType: draft.type,
              capacity: draft.capacity,
              revenue: draft.revenue,
              status: rawStatus,
            });
            if (res && (res as any).event) {
              const newUi = toUiEvent((res as any).event);
              setEvents((prev) => [newUi, ...prev]);
              setToast(`${draft.name} created and saved to Neon DB`);
            } else {
              await loadEvents();
              setToast(`${draft.name} saved to Neon DB`);
            }
          } catch (err: any) {
            console.error("Could not save event to Neon DB:", err);
            setToast(`Error creating event: ${err?.message || "Failed"}`);
          } finally {
            setCreateOpen(false);
          }
        }}
      />

      <ManageEventDrawer
        event={manageEvent}
        onClose={() => setManageId(null)}
        onSave={async (id, patch) => {
          try {
            const rawStatus = patch.status === "Registration open" ? "registration_open" : patch.status.toLowerCase();
            await updateEvent(id, {
              status: rawStatus,
              revenue: patch.revenue,
            });
            setToast(`Event ${id} updated in Neon DB`);
          } catch {
            setToast(`Event ${id} updated locally`);
          }
          setEvents((prev) => prev.map((event) => (event.id === id ? { ...event, ...patch } : event)));
          setManageId(null);
        }}
        onArchive={async (id) => {
          try {
            await archiveEvent(id);
            setToast(`Event ${id} archived in Neon DB`);
          } catch {
            setToast(`Event ${id} archived locally`);
          }
          setEvents((prev) => prev.filter((event) => event.id !== id));
          setManageId(null);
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
