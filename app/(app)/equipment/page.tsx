"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import AddEquipmentDrawer from "@/components/equipment/AddEquipmentDrawer";
import IssueEquipmentDrawer from "@/components/equipment/IssueEquipmentDrawer";
import {
  getEquipmentData,
  nextEquipmentId,
  type EquipmentItem,
} from "@/components/equipment/mockData";
import {
  fetchEquipment,
  createEquipment,
  archiveEquipment,
} from "@/lib/api";

const CONDITION_STYLES: Record<string, string> = {
  Good: "text-emerald-400",
  "Inspection due": "text-amber-400",
  Damaged: "text-red-400",
};

export default function EquipmentPage() {
  const { selectedVenueId, selectedVenue } = useVenue();
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [issueId, setIssueId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchEquipment()
      .then((res) => {
        if (!active) return;
        if (res?.equipment && Array.isArray(res.equipment)) {
          const dbItems: EquipmentItem[] = res.equipment.map((e: any) => ({
            id: String(e.id),
            name: e.assetName || "Equipment",
            category: e.category || "General",
            inventory: e.quantity ?? 10,
            available: e.quantity ?? 10,
            issued: 0,
            rental: e.rentalPrice ?? 100,
            deposit: e.deposit ?? 500,
            condition: (e.condition as any) || "Good",
            lastService: e.lastServiceDate ? String(e.lastServiceDate).split("T")[0] : "2026-03-01",
          }));
          setItems(dbItems);
        } else {
          setItems([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load equipment from Neon DB:", err);
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    setSearch("");
    setAddOpen(false);
    setIssueId(null);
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
      items.filter(
        (e) =>
          e.name.toLowerCase().includes(search.toLowerCase()) ||
          e.category.toLowerCase().includes(search.toLowerCase()),
      ),
    [items, search],
  );

  const issueItem = issueId ? items.find((e) => e.id === issueId) ?? null : null;
  const totalUnits = items.reduce((sum, e) => sum + e.inventory, 0);
  const totalIssued = items.reduce((sum, e) => sum + e.issued, 0);
  const needsInspection = items.filter((e) => e.condition !== "Good");

  const stats = [
    {
      label: "Total Assets",
      value: `${totalUnits} units`,
      sub: `${items.length} types at ${selectedVenue.name}`,
      color: "text-cream",
    },
    {
      label: "Currently Issued",
      value: `${totalIssued} items`,
      sub: "Out with players",
      color: "text-orange",
    },
    {
      label: "Needs Inspection",
      value: `${needsInspection.length} items`,
      sub: needsInspection.map((e) => e.name).join(", ") || "None",
      color: "text-amber-400",
    },
    {
      label: "Rental Revenue",
      value: "₹3,840",
      sub: "Today (est.)",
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
            Equipment Rental
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Reserve, issue, return and reconcile venue equipment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
        >
          + Add Equipment
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
              {s.label}
            </p>
            <p
              className={`mt-2 text-xl font-extrabold ${s.color}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {s.value}
            </p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Asset Inventory</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search equipment…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
                🔍
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  "ASSET",
                  "CATEGORY",
                  "INVENTORY",
                  "AVAILABLE",
                  "ISSUED",
                  "RENTAL",
                  "DEPOSIT",
                  "CONDITION",
                  "LAST SERVICE",
                  "",
                ].map((h) => (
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
                  <td colSpan={10} className="px-5 py-8 text-center text-sm text-cream-dim">
                    Loading equipment from Neon DB...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-5 py-8 text-center text-sm text-cream-dim">
                    No equipment found in Neon DB. Click <span className="text-orange font-semibold">+ Add Equipment</span> to add one.
                  </td>
                </tr>
              ) : (
                filtered.map((e) => {
                  const availPct = Math.round((e.available / e.inventory) * 100);
                  return (
                    <tr
                      key={e.id}
                      className="border-b border-border transition-colors hover:bg-dark2"
                    >
                      <td className="px-5 py-4 font-bold text-cream">{e.name}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center rounded-full border border-border bg-dark2 px-2.5 py-0.5 text-[11px] font-semibold text-cream-dim">
                          {e.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-cream">{e.inventory}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-bold ${availPct < 40 ? "text-red-400" : availPct < 70 ? "text-amber-400" : "text-emerald-400"}`}
                          >
                            {e.available}
                          </span>
                          <div className="h-1.5 w-12 rounded-full bg-border">
                            <div
                              className={`h-full rounded-full ${availPct < 40 ? "bg-red-500" : availPct < 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                              style={{ width: `${availPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-orange font-semibold">{e.issued}</td>
                      <td className="px-5 py-4 text-cream-dim">₹{e.rental}/hr</td>
                      <td className="px-5 py-4 text-cream-dim">₹{e.deposit}</td>
                      <td className={`px-5 py-4 font-semibold ${CONDITION_STYLES[e.condition]}`}>
                        {e.condition}
                      </td>
                      <td className="px-5 py-4 text-cream-dim text-xs">{e.lastService}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={e.available < 1}
                            onClick={() => setIssueId(e.id)}
                            className="rounded bg-orange px-3 py-1.5 text-[11px] font-bold text-ink hover-accent-lift disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Issue
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Archive "${e.name}" from Neon DB?`)) return;
                              try {
                                await archiveEquipment(e.id);
                                setItems((prev) => prev.filter((item) => item.id !== e.id));
                                setToast(`${e.name} archived in Neon DB`);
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3 flex justify-between items-center">
          <p className="text-xs text-cream-dim">
            Showing {filtered.length} of {items.length} assets
          </p>
          <p className="text-xs text-cream-dim">
            Total issued: {filtered.reduce((s, e) => s + e.issued, 0)} items
          </p>
        </div>
      </div>

      <AddEquipmentDrawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreate={async (draft) => {
          try {
            const res = await createEquipment({
              assetName: draft.name,
              category: draft.category,
              quantity: draft.inventory,
              rentalPrice: draft.rental,
              deposit: draft.deposit,
              condition: draft.condition,
              lastServiceDate: draft.lastService,
            });
            if (res?.equipment) {
              const eq = res.equipment as any;
              const saved: EquipmentItem = {
                id: String(eq.id),
                name: eq.assetName || draft.name,
                category: eq.category || draft.category,
                inventory: eq.quantity ?? draft.inventory,
                available: eq.quantity ?? draft.inventory,
                issued: 0,
                rental: eq.rentalPrice ?? draft.rental,
                deposit: eq.deposit ?? draft.deposit,
                condition: (eq.condition as any) || draft.condition,
                lastService: eq.lastServiceDate ? String(eq.lastServiceDate).split("T")[0] : draft.lastService,
              };
              setItems((prev) => [saved, ...prev]);
              setToast(`${saved.name} saved to Neon DB`);
            }
          } catch (err: any) {
            console.error("Could not save equipment to Neon DB:", err);
            setToast(`Error saving equipment: ${err?.message || "Failed"}`);
          } finally {
            setAddOpen(false);
          }
        }}
      />

      <IssueEquipmentDrawer
        item={issueItem}
        onClose={() => setIssueId(null)}
        onIssue={(id, quantity, issuedTo) => {
          setItems((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    available: item.available - quantity,
                    issued: item.issued + quantity,
                  }
                : item,
            ),
          );
          setIssueId(null);
          setToast(`Issued ${quantity} to ${issuedTo}`);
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
