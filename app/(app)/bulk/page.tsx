"use client";

import { useEffect, useState, useCallback } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import AgreementDetailsDrawer from "@/components/bulk/AgreementDetailsDrawer";
import NewAgreementDrawer from "@/components/bulk/NewAgreementDrawer";
import {
  formatAgreementDates,
  type BulkAgreement,
} from "@/components/bulk/mockData";
import {
  fetchBulkAgreements,
  createBulkAgreement,
  updateBulkAgreement,
  deleteBulkAgreement,
} from "@/lib/api";

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Confirmed: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  Draft: "bg-border text-cream-dim border border-border",
};

function toUiAgreement(db: Record<string, unknown>): BulkAgreement {
  const sDate = db.startDate ? String(db.startDate).slice(0, 10) : "";
  const eDate = db.endDate ? String(db.endDate).slice(0, 10) : "";
  const time = db.startTime ? String(db.startTime).slice(0, 5) : "18:00";
  const dates = formatAgreementDates(sDate, eDate, time);

  return {
    id: String(db.id),
    client: String(db.clientName || "Client"),
    type: (db.agreementType as any) || "Recurring",
    dates,
    courts: String(db.facilityName || "Turf A"),
    amount: Number(db.amount) || 0,
    status: (db.status as any) || "Draft",
    startDate: sDate,
    endDate: eDate,
    time,
  };
}

export default function BulkPage() {
  const { selectedVenueId } = useVenue();
  const [agreements, setAgreements] = useState<BulkAgreement[]>([]);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAgreements = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchBulkAgreements();
      if (res?.agreements && Array.isArray(res.agreements)) {
        const liveItems = res.agreements.map((a) => toUiAgreement(a as Record<string, unknown>));
        setAgreements(liveItems);
      } else {
        setAgreements([]);
      }
    } catch (err) {
      console.warn("Failed to fetch agreements from Neon DB:", err);
      setAgreements([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgreements();
    setSearch("");
    setCreateOpen(false);
    setDetailsId(null);
    setToast(null);
  }, [selectedVenueId, loadAgreements]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filtered = agreements.filter((b) =>
    b.client.toLowerCase().includes(search.toLowerCase()),
  );
  const selected = detailsId ? agreements.find((b) => b.id === detailsId) ?? null : null;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Bulk Bookings
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Commercial agreements, recurring slots, and full-venue lockouts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start"
        >
          + New Agreement
        </button>
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Commercial Agreements</p>
          <input
            type="text"
            placeholder="Search clients…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  "ID",
                  "CLIENT",
                  "TYPE",
                  "SCHEDULE",
                  "COURTS LOCKED",
                  "CONTRACT VALUE",
                  "STATUS",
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
                  <td colSpan={8} className="px-5 py-8 text-center text-sm text-cream-dim">
                    Loading agreements from Neon DB...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-sm text-cream-dim">
                    No agreements found in Neon DB. Click <span className="text-orange font-semibold">+ New Agreement</span> to create one.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="border-b border-border transition-colors hover:bg-dark2">
                    <td className="px-5 py-4 font-mono text-xs text-orange">
                      {b.id.length > 10 ? `#${b.id.slice(0, 8)}` : b.id}
                    </td>
                    <td className="px-5 py-4 font-bold text-cream">{b.client}</td>
                    <td className="px-5 py-4 text-cream-dim">{b.type}</td>
                    <td className="px-5 py-4 text-cream-dim text-xs">{b.dates}</td>
                    <td className="px-5 py-4 text-cream-dim">{b.courts}</td>
                    <td className="px-5 py-4 font-bold text-cream">
                      ₹{b.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[b.status] || "bg-border text-cream-dim"}`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setDetailsId(b.id)}
                        className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim hover:border-orange/40 hover:text-cream"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <NewAgreementDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={async (draft) => {
          try {
            const res = await createBulkAgreement({
              clientName: draft.client,
              agreementType: draft.type,
              startDate: draft.startDate,
              endDate: draft.endDate,
              startTime: draft.time,
              amount: draft.amount,
              status: draft.status,
            });
            if (res?.agreement) {
              const newUi = toUiAgreement(res.agreement as Record<string, unknown>);
              setAgreements((prev) => [newUi, ...prev]);
              setToast(`Agreement "${draft.client}" saved to Neon DB`);
            } else {
              await loadAgreements();
              setToast(`Agreement "${draft.client}" saved to Neon DB`);
            }
          } catch (err: any) {
            console.error("Failed to persist bulk agreement:", err);
            setToast(`Error saving agreement: ${err?.message || "Failed"}`);
          } finally {
            setCreateOpen(false);
          }
        }}
      />

      <AgreementDetailsDrawer
        agreement={selected}
        onClose={() => setDetailsId(null)}
        onDelete={async (id) => {
          try {
            await deleteBulkAgreement(id);
            setAgreements((prev) => prev.filter((a) => a.id !== id));
            setToast("Agreement deleted from Neon DB");
            setDetailsId(null);
          } catch (err: any) {
            setToast(`Failed to delete agreement: ${err?.message || "Error"}`);
          }
        }}
        onStatusChange={async (id, nextStatus) => {
          try {
            await updateBulkAgreement(id, { status: nextStatus });
            setAgreements((prev) =>
              prev.map((a) => (a.id === id ? { ...a, status: nextStatus as any } : a))
            );
            setToast(`Agreement status updated to ${nextStatus} in Neon DB`);
          } catch (err: any) {
            setToast(`Failed to update status: ${err?.message || "Error"}`);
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
