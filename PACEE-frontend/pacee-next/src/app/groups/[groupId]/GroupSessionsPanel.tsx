"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";

type SessionOccurrence = {
  sessionId: string;
  sessionDate: string;
  dayOfWeek: number;
  startsOn: string;
  endsOn: string;
  startTime: string;
  endTime: string;
  locationText: string | null;
  cancelled: boolean;
  rsvpCounts: { yes: number; maybe: number; no: number };
  myRsvp: "yes" | "maybe" | "no" | null;
  historical?: boolean;
};
type GroupSchedule = {
  sessionId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  locationText: string | null;
  startsOn: string;
  endsOn: string;
  isActive: boolean;
};
type SessionsResponse = { canManage: boolean; schedules?: GroupSchedule[]; occurrences: SessionOccurrence[] };
type SessionForm = {
  dayOfWeeks: number[];
  startTime: string;
  endTime: string;
  locationText: string;
  startsOn: string;
  endsOn: string;
};

const emptyForm: SessionForm = { dayOfWeeks: [], startTime: "", endTime: "", locationText: "", startsOn: "", endsOn: "" };
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const panelStyle: React.CSSProperties = { border: "1px solid #e5e5e0", borderRadius: 18, background: "#fff", padding: 20, marginBottom: 26 };
const buttonStyle: React.CSSProperties = { border: "1px solid #d6d6d0", borderRadius: 9, background: "#fff", padding: "8px 11px", cursor: "pointer", fontWeight: 700 };
const fieldStyle: React.CSSProperties = { display: "grid", gap: 6 };
const displayDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" });

const errorMessage = (error: unknown, fallback: string) => {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your sign-in has expired. Sign in again to continue.";
    if (error.status === 403) return "Only a current group admin can manage weekly schedules.";
    if (error.status === 404) return "This group or schedule could not be found. Refresh the page and try again.";
    if (error.status === 409) return "An identical active weekly schedule already exists. Check the selected days and try again.";
    return error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export default function GroupSessionsPanel({ groupId }: { groupId: string }) {
  const [data, setData] = useState<SessionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [form, setForm] = useState<SessionForm>(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Sign in to view group sessions.");
      const result = await api<SessionsResponse>(`/api/v1/groups/${encodeURIComponent(groupId)}/sessions`, { token });
      setData(result);
      return true;
    } catch (error) {
      setLoadError(errorMessage(error, "Unable to load group sessions."));
      return false;
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) void load(); });
    return () => { cancelled = true; };
  }, [load]);

  const upcomingOccurrences = useMemo(
    () => (data?.occurrences || []).filter((item) => !item.historical),
    [data],
  );
  const historicalOccurrences = useMemo(
    () => (data?.occurrences || []).filter((item) => item.historical),
    [data],
  );
  const scheduleInventory = useMemo<GroupSchedule[]>(() => {
    if (Array.isArray(data?.schedules)) return data.schedules;
    const schedules = new Map<string, GroupSchedule>();
    for (const occurrence of data?.occurrences || []) {
      if (!schedules.has(occurrence.sessionId)) {
        schedules.set(occurrence.sessionId, {
          sessionId: occurrence.sessionId,
          dayOfWeek: occurrence.dayOfWeek,
          startTime: occurrence.startTime,
          endTime: occurrence.endTime,
          locationText: occurrence.locationText,
          startsOn: occurrence.startsOn,
          endsOn: occurrence.endsOn,
          isActive: !occurrence.historical,
        });
      }
    }
    return [...schedules.values()];
  }, [data]);
  const activeSchedules = useMemo(
    () => scheduleInventory.filter((schedule) => schedule.isActive)
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)),
    [scheduleInventory],
  );
  const historicalSchedules = useMemo(
    () => scheduleInventory.filter((schedule) => !schedule.isActive)
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)),
    [scheduleInventory],
  );

  const clearForm = () => {
    setForm(emptyForm);
    setEditingSessionId(null);
    setFormOpen(false);
  };

  const beginCreate = () => {
    setForm(emptyForm);
    setEditingSessionId(null);
    setActionError("");
    setMessage("");
    setFormOpen(true);
  };

  const editSession = (session: GroupSchedule) => {
    if (!session.isActive) return;
    setEditingSessionId(session.sessionId);
    setForm({
      dayOfWeeks: [session.dayOfWeek],
      startTime: session.startTime.slice(0, 5),
      endTime: session.endTime.slice(0, 5),
      locationText: session.locationText || "",
      startsOn: session.startsOn,
      endsOn: session.endsOn,
    });
    setActionError("");
    setMessage("");
    setFormOpen(true);
  };

  const submitSession = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || form.dayOfWeeks.length === 0) return;
    if (form.startTime >= form.endTime) {
      setActionError("The end time must be later than the start time.");
      return;
    }
    if (form.endsOn && form.endsOn < form.startsOn) {
      setActionError("The end date must be on or after the effective start date.");
      return;
    }
    setSaving(true);
    setActionError("");
    setMessage("");
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Your sign-in has expired. Sign in again to manage schedules.");
      const bodyForDay = (dayOfWeek: number) => ({
        dayOfWeek,
        startTime: form.startTime,
        endTime: form.endTime,
        locationText: form.locationText.trim() || null,
        startsOn: form.startsOn,
        endsOn: form.endsOn || null,
      });

      if (editingSessionId) {
        await api(`/api/v1/groups/${encodeURIComponent(groupId)}/sessions/${encodeURIComponent(editingSessionId)}`, {
          method: "PUT", token, body: bodyForDay(form.dayOfWeeks[0]),
        });
        setMessage("Weekly schedule updated. Its previous RSVP and cancellation history has been retained.");
        clearForm();
      } else {
        const created: number[] = [];
        const failures: { day: number; message: string; status?: number }[] = [];
        const selectedDays = [...form.dayOfWeeks].sort((a, b) => a - b);
        for (let index = 0; index < selectedDays.length; index += 1) {
          const dayOfWeek = selectedDays[index];
          try {
            await api(`/api/v1/groups/${encodeURIComponent(groupId)}/sessions`, {
              method: "POST", token, body: bodyForDay(dayOfWeek),
            });
            created.push(dayOfWeek);
          } catch (error) {
            failures.push({
              day: dayOfWeek,
              message: errorMessage(error, "Unable to create this schedule."),
              status: error instanceof ApiError ? error.status : undefined,
            });
            if (error instanceof ApiError && error.status === 401) {
              for (const unattemptedDay of selectedDays.slice(index + 1)) {
                failures.push({ day: unattemptedDay, message: "Not attempted because sign-in expired.", status: 401 });
              }
              break;
            }
          }
        }
        if (failures.length) {
          const createdText = created.length ? `Created for ${created.map((day) => days[day]).join(", ")}. ` : "";
          const failedText = failures.map(({ day, message: failure }) => `${days[day]}: ${failure}`).join(" ");
          setActionError(`${createdText}Some schedules could not be created. ${failedText}`);
          if (created.length) clearForm();
        } else {
          setMessage(`Weekly schedule created for ${created.map((day) => days[day]).join(", ")}.`);
          clearForm();
        }
      }
      await load();
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save the weekly schedule."));
    } finally {
      setSaving(false);
    }
  };

  const deactivateSchedule = async (session: GroupSchedule) => {
    if (saving || !session.isActive) return;
    setSaving(true);
    setActionError("");
    setMessage("");
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Your sign-in has expired. Sign in again to manage schedules.");
      await api(`/api/v1/groups/${encodeURIComponent(groupId)}/sessions/${encodeURIComponent(session.sessionId)}`, {
        method: "DELETE", token,
      });
      setMessage(`${days[session.dayOfWeek]} schedule deactivated. Its recorded history has been retained.`);
      await load();
    } catch (error) {
      setActionError(errorMessage(error, "Unable to deactivate this schedule."));
    } finally {
      setSaving(false);
    }
  };

  const setRsvp = async (session: SessionOccurrence, status: "yes" | "maybe" | "no") => {
    if (saving || session.historical || session.cancelled) return;
    setSaving(true);
    setActionError("");
    setMessage("");
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Your sign-in has expired. Sign in again to RSVP.");
      await api(`/api/v1/groups/${encodeURIComponent(groupId)}/sessions/${encodeURIComponent(session.sessionId)}/rsvp`, {
        method: "PUT", token, body: { sessionDate: session.sessionDate, status },
      });
      await load();
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save your RSVP."));
    } finally {
      setSaving(false);
    }
  };

  const cancelOccurrence = async (session: SessionOccurrence) => {
    if (saving || session.historical || session.cancelled) return;
    setSaving(true);
    setActionError("");
    setMessage("");
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Your sign-in has expired. Sign in again to manage sessions.");
      await api(`/api/v1/groups/${encodeURIComponent(groupId)}/sessions/${encodeURIComponent(session.sessionId)}/cancellations`, {
        method: "POST", token, body: { sessionDate: session.sessionDate },
      });
      setMessage("This session occurrence was cancelled.");
      await load();
    } catch (error) {
      setActionError(errorMessage(error, "Unable to cancel this occurrence."));
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (day: number) => {
    setForm((current) => ({
      ...current,
      dayOfWeeks: current.dayOfWeeks.includes(day)
        ? current.dayOfWeeks.filter((selected) => selected !== day)
        : [...current.dayOfWeeks, day],
    }));
  };

  return (
    <section style={panelStyle} aria-labelledby="group-sessions-heading">
      <div style={{ display: "flex", alignItems: "start", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
        <div>
          <p className="eyebrow" style={{ marginBottom: 4 }}>Weekly schedule</p>
          <h2 id="group-sessions-heading" style={{ margin: 0, fontSize: 25 }}>Group sessions</h2>
          <p style={{ color: "#696963", margin: "7px 0 0", lineHeight: 1.5 }}>RSVP for upcoming sessions. Your group can see the Yes, Maybe, and No totals.</p>
        </div>
        {data?.canManage && !formOpen && (
          <button type="button" style={{ ...buttonStyle, background: "#171715", color: "#fff" }} disabled={saving || loading || Boolean(loadError)} onClick={beginCreate}>
            Create Weekly Schedule
          </button>
        )}
      </div>

      {loadError && <div role="alert" style={{ color: "#a52218", marginBottom: 12 }}>
        <p style={{ margin: "0 0 8px" }}>{loadError}</p>
        <button type="button" style={buttonStyle} disabled={loading} onClick={() => void load()}>{loading ? "Retrying…" : "Retry"}</button>
      </div>}
      {actionError && <p role="alert" style={{ color: "#a52218" }}>{actionError}</p>}
      {message && <p role="status" style={{ color: "#24633a" }}>{message}</p>}

      {loading && !data ? <p role="status">Loading sessions…</p> : null}

      {!loading && !loadError && data && activeSchedules.length > 0 && (
        <section aria-label="Active weekly schedules" style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Active weekly schedules</h3>
          {activeSchedules.map((schedule) => (
            <article key={schedule.sessionId} style={{ border: "1px solid #ecece7", borderRadius: 12, padding: 13, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <strong>{days[schedule.dayOfWeek]} · {schedule.startTime.slice(0, 5)}–{schedule.endTime.slice(0, 5)}</strong>
                <div style={{ color: "#696963", fontSize: 13, marginTop: 4 }}>
                  Active · {displayDate(schedule.startsOn)}{schedule.endsOn ? ` – ${displayDate(schedule.endsOn)}` : " · no end date"}
                  {schedule.locationText ? ` · ${schedule.locationText}` : ""}
                </div>
              </div>
              {data.canManage && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" style={buttonStyle} disabled={saving} onClick={() => editSession(schedule)}>Edit</button>
                <button type="button" style={{ ...buttonStyle, color: "#a52218" }} disabled={saving} onClick={() => void deactivateSchedule(schedule)}>Deactivate</button>
              </div>}
            </article>
          ))}
        </section>
      )}

      {!loading && !loadError && data && upcomingOccurrences.length === 0 && activeSchedules.length > 0 && (
        <p style={{ color: "#696963" }}>A weekly schedule exists, but it has no upcoming occurrence in the API&apos;s 28-day window.</p>
      )}
      {!loading && !loadError && data && scheduleInventory.length === 0 && (
        <p style={{ color: "#696963" }}>No weekly schedule has been created yet.</p>
      )}
      {!loading && !loadError && data && activeSchedules.length === 0 && scheduleInventory.length > 0 && upcomingOccurrences.length === 0 && (
        <p style={{ color: "#696963" }}>No active weekly schedule. Past schedule records are retained below.</p>
      )}

      {!loading && !loadError && upcomingOccurrences.length > 0 && (
        <section aria-label="Upcoming session occurrences" style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Upcoming sessions</h3>
          {upcomingOccurrences.map((session) => (
            <article key={`${session.sessionId}-${session.sessionDate}`} style={{ border: "1px solid #ecece7", borderRadius: 12, padding: 14, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <strong>{displayDate(session.sessionDate)} · {session.startTime.slice(0, 5)}–{session.endTime.slice(0, 5)}</strong>
                  {session.locationText && <div style={{ color: "#696963", marginTop: 4 }}>{session.locationText}</div>}
                </div>
                {session.cancelled && <strong role="status" style={{ color: "#a52218" }}>Cancelled</strong>}
              </div>
              <div aria-label="RSVP totals" style={{ color: "#50504a", fontSize: 13 }}>
                Yes {session.rsvpCounts.yes} · Maybe {session.rsvpCounts.maybe} · No {session.rsvpCounts.no}
              </div>
              {!session.cancelled && <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {(["yes", "maybe", "no"] as const).map((status) => (
                  <button key={status} type="button" style={{ ...buttonStyle, background: session.myRsvp === status ? "#fff0e9" : "#fff", borderColor: session.myRsvp === status ? "#fa4402" : "#d6d6d0" }} disabled={saving} aria-pressed={session.myRsvp === status} onClick={() => void setRsvp(session, status)}>
                    {status === "yes" ? "Yes" : status === "maybe" ? "Maybe" : "No"}
                  </button>
                ))}
              </div>}
              {data?.canManage && !session.cancelled && <button type="button" style={{ ...buttonStyle, justifySelf: "start" }} disabled={saving} onClick={() => void cancelOccurrence(session)}>Cancel this date</button>}
            </article>
          ))}
        </section>
      )}

      {!loading && !loadError && data && historicalOccurrences.length > 0 && (
        <section aria-label="Session history" style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>History</h3>
          {historicalOccurrences.map((session) => (
            <article key={`${session.sessionId}-${session.sessionDate}`} style={{ border: "1px solid #ecece7", borderRadius: 12, padding: 14, display: "grid", gap: 8, background: "#fafaf8" }}>
              <strong style={{ color: "#696963", fontSize: 12 }}>Previous schedule history</strong>
              <strong>{displayDate(session.sessionDate)} · {session.startTime.slice(0, 5)}–{session.endTime.slice(0, 5)}</strong>
              {session.locationText && <div style={{ color: "#696963" }}>{session.locationText}</div>}
              {session.cancelled && <strong role="status" style={{ color: "#a52218" }}>Cancelled</strong>}
              <div aria-label="Historical RSVP totals" style={{ color: "#50504a", fontSize: 13 }}>
                Yes {session.rsvpCounts.yes} · Maybe {session.rsvpCounts.maybe} · No {session.rsvpCounts.no}
              </div>
            </article>
          ))}
        </section>
      )}

      {!loading && !loadError && data && historicalSchedules.length > 0 && (
        <section aria-label="Historical weekly schedules" style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Past schedules</h3>
          {historicalSchedules.map((schedule) => (
            <article key={schedule.sessionId} style={{ border: "1px solid #ecece7", borderRadius: 12, padding: 13, background: "#fafaf8" }}>
              <strong>{days[schedule.dayOfWeek]} · {schedule.startTime.slice(0, 5)}–{schedule.endTime.slice(0, 5)}</strong>
              <div style={{ color: "#696963", fontSize: 13, marginTop: 4 }}>
                Historical · {displayDate(schedule.startsOn)}{schedule.endsOn ? ` – ${displayDate(schedule.endsOn)}` : " · no end date"}
                {schedule.locationText ? ` · ${schedule.locationText}` : ""}
              </div>
            </article>
          ))}
        </section>
      )}

      {formOpen && data?.canManage && <form onSubmit={(event) => void submitSession(event)} style={{ marginTop: 20, borderTop: "1px solid #e9e9e4", paddingTop: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))", gap: 12 }}>
        <fieldset style={{ ...fieldStyle, border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontWeight: 700, marginBottom: 6 }}>{editingSessionId ? "Weekday" : "Weekdays"}</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px" }}>
            {days.map((day, index) => <label key={day} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <input type="checkbox" checked={form.dayOfWeeks.includes(index)} disabled={saving || Boolean(editingSessionId)} onChange={() => toggleDay(index)} />{day}
            </label>)}
          </div>
        </fieldset>
        <label style={fieldStyle}>Starts at<input required type="time" value={form.startTime} onChange={(event) => setForm((old) => ({ ...old, startTime: event.target.value }))} /></label>
        <label style={fieldStyle}>Ends at<input required type="time" value={form.endTime} onChange={(event) => setForm((old) => ({ ...old, endTime: event.target.value }))} /></label>
        <label style={fieldStyle}>Effective from<input required type="date" value={form.startsOn} onChange={(event) => setForm((old) => ({ ...old, startsOn: event.target.value }))} /></label>
        <label style={fieldStyle}>Ends on (optional)<input type="date" min={form.startsOn || undefined} value={form.endsOn} onChange={(event) => setForm((old) => ({ ...old, endsOn: event.target.value }))} /></label>
        <label style={fieldStyle}>Location (optional)<input maxLength={300} value={form.locationText} onChange={(event) => setForm((old) => ({ ...old, locationText: event.target.value }))} /></label>
        <div style={{ display: "flex", gap: 8, alignItems: "end", flexWrap: "wrap" }}>
          <button type="submit" style={{ ...buttonStyle, background: "#171715", color: "#fff" }} disabled={saving || form.dayOfWeeks.length === 0}>
            {saving ? "Saving…" : editingSessionId ? "Save schedule" : "Create Weekly Schedule"}
          </button>
          <button type="button" style={buttonStyle} disabled={saving} onClick={clearForm}>Cancel</button>
        </div>
      </form>}
    </section>
  );
}
