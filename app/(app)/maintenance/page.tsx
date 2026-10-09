"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import CreateTaskDrawer from "@/components/maintenance/CreateTaskDrawer";
import UpdateTaskDrawer from "@/components/maintenance/UpdateTaskDrawer";
import {
  getMaintenanceData,
  nextTaskId,
  type MaintenanceTask,
} from "@/components/maintenance/mockData";
import {
  fetchMaintenanceTasks,
  createMaintenanceTask,
  updateMaintenanceTask,
} from "@/lib/api";

const PRIORITY_STYLES: Record<string, string> = {
  High: "bg-red-500/20 text-red-400 border border-red-500/40",
  Medium: "bg-amber-500/20 text-amber-400 border border-amber-500/40",
  Low: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
};

const STATUS_STYLES: Record<string, string> = {
  "In progress": "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  Scheduled: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  Open: "bg-border text-cream-dim border border-border",
  Completed: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
};

export default function MaintenancePage() {
  const { selectedVenueId } = useVenue();
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [updateId, setUpdateId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchMaintenanceTasks()
      .then((res) => {
        if (!active) return;
        if (res?.tasks && Array.isArray(res.tasks)) {
          const dbTasks: MaintenanceTask[] = res.tasks.map((t: any) => ({
            id: String(t.id),
            asset: t.title || "Facility",
            priority: t.priority === "high" ? "High" : t.priority === "medium" ? "Medium" : "Low",
            status: t.status === "in_progress" ? "In progress" : t.status === "completed" ? "Completed" : t.status === "scheduled" ? "Scheduled" : "Open",
            assignee: t.assignedToStaffName || "Duty Staff",
            due: t.dueDate ? String(t.dueDate).split("T")[0] : new Date().toISOString().slice(0, 10),
            notes: t.description || "",
          }));
          setTasks(dbTasks);
        } else {
          setTasks([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load maintenance tasks from Neon DB:", err);
        if (active) setTasks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    setSearch("");
    setPriorityFilter("All");
    setCreateOpen(false);
    setUpdateId(null);
    setToast(null);

    return () => {
      active = false;
    };
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (priorityFilter === "All" || t.priority === priorityFilter) &&
          (t.asset.toLowerCase().includes(search.toLowerCase()) ||
            t.assignee.toLowerCase().includes(search.toLowerCase()) ||
            t.id.toLowerCase().includes(search.toLowerCase())),
      ),
    [priorityFilter, search, tasks],
  );

  const updateTask = updateId ? tasks.find((t) => t.id === updateId) ?? null : null;
  const openTasks = tasks.filter((t) => t.status === "Open");
  const inProgress = tasks.filter((t) => t.status === "In progress");
  const highPriority = tasks.filter((t) => t.priority === "High" && t.status !== "Completed");
  const completed = tasks.filter((t) => t.status === "Completed");

  const stats = [
    {
      label: "Open Tasks",
      value: String(openTasks.length),
      sub: "Needs assignment",
      color: "text-cream-dim",
    },
    {
      label: "In Progress",
      value: String(inProgress.length),
      sub: inProgress[0] ? inProgress[0].assignee : "None active",
      color: "text-blue-400",
    },
    {
      label: "High Priority",
      value: String(highPriority.length),
      sub: "Safety critical",
      color: "text-red-400",
    },
    {
      label: "Completed",
      value: String(completed.length),
      sub: completed.map((t) => t.id).slice(0, 3).join(", ") || "None",
      color: "text-emerald-400",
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
            Maintenance &amp; Assets
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Schedule preventive work, block affected inventory and record
            evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
        >
          + Create Task
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
              {s.label}
            </p>
            <p
              className={`mt-2 text-3xl font-extrabold ${s.color}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {s.value}
            </p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      {highPriority.length > 0 && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 flex items-start gap-3">
          <span className="text-lg">🚨</span>
          <div>
            <p className="text-sm font-bold text-red-400">
              {highPriority.length} High-Priority Task{highPriority.length === 1 ? "" : "s"} Pending
            </p>
            <p className="text-xs text-cream-dim mt-0.5">
              {highPriority.map((t) => `${t.id} (${t.asset})`).join(" and ")} require immediate
              attention. Player safety may be affected.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Maintenance Log</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search tasks…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-48 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
                🔍
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-dark2 p-1">
              {["All", "High", "Medium", "Low"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={`rounded px-3 py-1.5 text-xs font-bold transition-all ${priorityFilter === p ? "bg-orange text-ink" : "text-cream-dim hover:text-cream"}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["TASK", "ASSET", "NOTES", "PRIORITY", "DUE DATE", "ASSIGNEE", "STATUS", ""].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-sm text-cream-dim">
                    Loading maintenance tasks from Neon DB...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-sm text-cream-dim">
                    No maintenance tasks found in Neon DB. Click <span className="text-orange font-semibold">+ Log Task</span> to create one.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.id} className="border-b border-border transition-colors hover:bg-dark2">
                    <td className="px-5 py-4 font-bold font-mono text-orange">
                      {t.id.length > 8 ? `#${t.id.slice(0, 8)}` : t.id}
                    </td>
                    <td className="px-5 py-4 font-semibold text-cream max-w-[160px]">{t.asset}</td>
                    <td
                      className="px-5 py-4 text-cream-dim text-xs max-w-[200px] truncate"
                      title={t.notes}
                    >
                      {t.notes}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${PRIORITY_STYLES[t.priority] || "bg-border text-cream-dim"}`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td
                      className={`px-5 py-4 font-semibold ${
                        new Date(t.due) <= new Date(new Date().getTime() + 86400000) &&
                        t.status !== "Completed"
                          ? "text-red-400"
                          : "text-cream-dim"
                      }`}
                    >
                      {t.due}
                    </td>
                    <td className="px-5 py-4 text-cream-dim">{t.assignee}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[t.status] || "bg-border text-cream-dim"}`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setUpdateId(t.id)}
                        className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3">
          <p className="text-xs text-cream-dim">
            Showing {filtered.length} of {tasks.length} tasks
          </p>
        </div>
      </div>

      <CreateTaskDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={async (draft) => {
          try {
            const res = await createMaintenanceTask({
              title: draft.asset,
              priority: draft.priority.toLowerCase(),
              description: draft.notes || `${draft.asset} maintenance`,
              dueDate: draft.due,
            });
            if (res?.task) {
              const dbT = res.task as any;
              const newTask: MaintenanceTask = {
                id: String(dbT.id),
                ...draft,
                assignee: dbT.assignedToStaffName || draft.assignee,
              };
              setTasks((prev) => [newTask, ...prev]);
              setToast(`Task #${String(dbT.id).slice(0, 8)} saved to Neon DB`);
            }
          } catch (err: any) {
            console.error("Could not save task to Neon DB:", err);
            setToast(`Error saving task: ${err?.message || "Failed"}`);
          } finally {
            setCreateOpen(false);
          }
        }}
      />

      <UpdateTaskDrawer
        task={updateTask}
        onClose={() => setUpdateId(null)}
        onSave={async (id, patch) => {
          setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
          setUpdateId(null);
          setToast(`${id} updated`);

          try {
            const statusMap: Record<string, string> = {
              "In progress": "in_progress",
              Scheduled: "scheduled",
              Open: "open",
              Completed: "completed",
            };
            await updateMaintenanceTask(id, {
              status: patch.status ? statusMap[patch.status] || patch.status.toLowerCase() : undefined,
              description: patch.notes,
            });
          } catch (err) {
            console.warn("Could not update task on Neon DB:", err);
          }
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
