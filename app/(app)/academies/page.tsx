"use client";

import { useEffect, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import CreateBatchDrawer from "@/components/academies/CreateBatchDrawer";
import ManageRosterDrawer from "@/components/academies/ManageRosterDrawer";
import {
  getBatchesData,
  nextBatchId,
  type AcademyBatch,
} from "@/components/academies/mockData";
import { customerNameOptions, getCustomersData } from "@/components/customers/mockData";
import {
  fetchAcademies,
  createAcademy,
  createAcademyBatch,
  archiveAcademy,
} from "@/lib/api";

export default function AcademiesPage() {
  const { selectedVenueId } = useVenue();
  const [batches, setBatches] = useState<AcademyBatch[]>([]);
  const [customers] = useState(() => customerNameOptions(getCustomersData()));
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [rosterId, setRosterId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAcademies()
      .then((res) => {
        if (!active) return;
        if (res?.academies && Array.isArray(res.academies)) {
          const dbBatches: AcademyBatch[] = res.academies.map((a: any, i: number) => ({
            id: String(a.id),
            sport: a.sportName || "Cricket",
            group: a.name || `Batch ${i + 1}`,
            timing: a.timing || "Mon/Wed/Fri 16:00–18:00",
            coach: a.coach || "Lead Coach",
            students: Number(a.studentCount) || 0,
            max: Number(a.capacity) || 20,
            fee: Number(a.fee) || 3500,
            days: a.days || "Mon/Wed/Fri",
            startTime: a.startTime || "16:00",
            endTime: a.endTime || "18:00",
            roster: [],
          }));
          setBatches(dbBatches);
        } else {
          setBatches([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load academies from Neon DB:", err);
        if (active) setBatches([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    setSearch("");
    setCreateOpen(false);
    setRosterId(null);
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

  const filtered = batches.filter(
    (b) =>
      b.sport.toLowerCase().includes(search.toLowerCase()) ||
      b.group.toLowerCase().includes(search.toLowerCase()),
  );
  const selected = rosterId ? batches.find((b) => b.id === rosterId) ?? null : null;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Academies & Coaching
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Manage batches, attendance, coaches, and recurring fees.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start"
        >
          + Create Batch
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: "Active Batches", v: "8" },
          { l: "Total Students", v: "142" },
          { l: "Expected Monthly Revenue", v: "₹3,45,000", c: "text-emerald-400" },
          { l: "Fee Defaulters", v: "12", c: "text-red-400" },
        ].map((s) => (
          <div key={s.l} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
              {s.l}
            </p>
            <p
              className={`mt-2 text-2xl font-extrabold ${s.c || "text-cream"}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {s.v}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Coaching Batches</p>
          <input
            type="text"
            placeholder="Search batches…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["BATCH", "SPORT", "COACH", "TIMINGS", "CAPACITY", "FEE/MO", ""].map((h) => (
                  <th
                    key={h}
                    className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-cream-dim">
                    Loading academies from Neon DB...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-cream-dim">
                    No academies found in Neon DB. Click <span className="text-orange font-semibold">+ Create Batch</span> to add one.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="border-b border-border transition-colors hover:bg-dark2">
                    <td className="px-5 py-4 font-bold text-cream">
                      {b.group}{" "}
                      <span className="block text-[11px] font-mono text-cream-dim font-normal">
                        {b.id.length > 8 ? `#${b.id.slice(0, 8)}` : b.id}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-cream-dim">{b.sport}</td>
                    <td className="px-5 py-4 text-cream-dim">{b.coach}</td>
                    <td className="px-5 py-4 text-cream-dim">{b.timing}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`font-bold ${b.students >= b.max ? "text-orange" : "text-cream"}`}
                      >
                        {b.students} / {b.max}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-cream-dim">₹{b.fee}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRosterId(b.id)}
                          className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim hover:border-orange/40 hover:text-cream"
                        >
                          Manage Roster
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Archive "${b.group}" from Neon DB?`)) return;
                            try {
                              await archiveAcademy(b.id);
                              setBatches((prev) => prev.filter((item) => item.id !== b.id));
                              setToast(`${b.group} archived in Neon DB`);
                            } catch (err: any) {
                              setToast(`Failed to archive: ${err?.message || "Error"}`);
                            }
                          }}
                          className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-[11px] font-semibold text-cream-dim hover:text-red-400 hover:border-red-500/40"
                        >
                          Archive
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateBatchDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={async (draft) => {
          try {
            const res = await createAcademy({
              name: draft.group,
              description: `${draft.sport} - ${draft.timing}`,
            });
            if (res?.academy) {
              const acad = res.academy as any;
              const newBatch: AcademyBatch = {
                id: String(acad.id),
                ...draft,
              };
              setBatches((prev) => [newBatch, ...prev]);
              setToast(`${draft.group} saved to Neon DB`);
            }
          } catch (err: any) {
            console.error("Could not save academy to Neon DB:", err);
            setToast(`Error saving academy: ${err?.message || "Failed"}`);
          } finally {
            setCreateOpen(false);
          }
        }}
      />

      <ManageRosterDrawer
        batch={selected}
        customers={customers}
        onClose={() => setRosterId(null)}
        onChangeRoster={(id, roster) => {
          setBatches((prev) =>
            prev.map((b) => (b.id === id ? { ...b, roster, students: roster.length } : b)),
          );
          setToast("Roster updated");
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
