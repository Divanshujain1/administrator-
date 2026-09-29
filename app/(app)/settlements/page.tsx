"use client";
import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { downloadCsv } from "@/components/shell/exportCsv";
import { printHtml } from "@/components/shell/printHtml";

type SettlementStatus = "Paid" | "Processing" | "Scheduled" | "On hold";

interface Settlement {
  id: string;
  period: string;
  gross: number;
  commission: number;
  gateway: number;
  net: number;
  status: SettlementStatus;
  date: string;
  bank?: string;
  utr?: string;
}

const SEED_SETTLEMENTS: Settlement[] = [
  { id: "ST-809", period: "21–27 Jul", gross: 84500, commission: 6760, gateway: 1482, net: 76258, status: "Paid", date: "2026-08-01", bank: "HDFC ****4321", utr: "UTR240801001" },
  { id: "ST-810", period: "28 Jul–3 Aug", gross: 112300, commission: 8984, gateway: 1961, net: 101355, status: "Processing", date: "2026-08-10", bank: "HDFC ****4321" },
  { id: "ST-811", period: "4–10 Aug", gross: 98750, commission: 7900, gateway: 1728, net: 89122, status: "Paid", date: "2026-08-17", bank: "HDFC ****4321", utr: "UTR240817002" },
  { id: "ST-812", period: "11–17 Aug", gross: 136400, commission: 10912, gateway: 2389, net: 123099, status: "Paid", date: "2026-08-24", bank: "HDFC ****4321", utr: "UTR240824003" },
  { id: "ST-813", period: "18–24 Aug", gross: 91200, commission: 7296, gateway: 1596, net: 82308, status: "Paid", date: "2026-08-31", bank: "HDFC ****4321", utr: "UTR240831004" },
  { id: "ST-814", period: "25–31 Aug", gross: 154700, commission: 12376, gateway: 2708, net: 139616, status: "Processing", date: "2026-09-07", bank: "HDFC ****4321" },
  { id: "ST-815", period: "1–7 Sep", gross: 108900, commission: 8712, gateway: 1906, net: 98282, status: "Scheduled", date: "2026-09-14", bank: "HDFC ****4321" },
];

const STATUS_STYLES: Record<SettlementStatus, string> = {
  Paid: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Processing: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  Scheduled: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "On hold": "bg-red-500/15 text-red-400 border border-red-500/30",
};

function fmt(n: number) { return `₹${n.toLocaleString("en-IN")}`; }

/* ─── Shared UI ──────────────────────────────────────────── */
function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useBodyScrollLock(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button className="absolute inset-0 scrim" onClick={onClose} aria-label="Close" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="settlement-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-[480px] flex-col border-l border-border bg-dark shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <p id="settlement-drawer-title" className="text-base font-bold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{title}</p>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-cream-dim hover:bg-dark2 hover:text-cream text-lg" aria-label="Close">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">{children}</div>
      </aside>
    </div>
  );
}

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <>
      <button className="fixed inset-0 z-[70] scrim" onClick={onClose} aria-label="Close" />
      <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-xl border border-border bg-dark shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-6 py-5">
            <p className="text-base font-bold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{title}</p>
            <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-cream-dim hover:bg-dark2 hover:text-cream text-lg">✕</button>
          </div>
          <div className="px-6 py-6">{children}</div>
        </div>
      </div>
    </>
  );
}

/* ─── Run Settlement Modal ───────────────────────────────── */
function RunSettlementModal({ open, onClose, onConfirm, nextId }: { open: boolean; onClose: () => void; onConfirm: (s: Settlement) => void; nextId: string }) {
  const periodStart = "8–14 Sep 2026";
  const gross = 127400;
  const commissionRate = 0.08;
  const commission = Math.round(gross * commissionRate);
  const gatewayFee = Math.round(gross * 0.0175);
  const net = gross - commission - gatewayFee;

  return (
    <Modal open={open} onClose={onClose} title="Run Settlement Preview">
      <div className="space-y-5">
        <div className="rounded-xl border border-orange/20 bg-orange/5 p-4">
          <p className="text-sm font-bold text-orange mb-1">Settlement Calculation — {periodStart}</p>
          <p className="text-xs text-cream-dim">This will trigger a payout for the selected period. Review the breakdown below before confirming.</p>
        </div>

        <div className="rounded-xl border border-border bg-dark2 p-5 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-cream-dim">Period</span>
            <span className="font-semibold text-cream">{periodStart}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-cream-dim">Gross Bookings</span>
            <span className="font-bold text-cream">{fmt(gross)}</span>
          </div>
          <div className="flex justify-between text-sm text-orange">
            <span>Platform Commission (8%)</span>
            <span className="font-semibold">–{fmt(commission)}</span>
          </div>
          <div className="flex justify-between text-sm text-cream-dim">
            <span>Payment Gateway Fee (1.75%)</span>
            <span>–{fmt(gatewayFee)}</span>
          </div>
          <div className="border-t border-border pt-3 flex justify-between items-center">
            <span className="font-bold text-cream">Net Owner Payout</span>
            <span className="text-2xl font-extrabold text-emerald-400" style={{ fontFamily: "var(--font-syne)" }}>{fmt(net)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-dark2 p-4 flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-orange/20 flex items-center justify-center text-sm">🏦</div>
          <div>
            <p className="text-xs text-cream-dim">Payout to</p>
            <p className="text-sm font-bold text-cream">HDFC Bank ****4321</p>
            <p className="text-xs text-cream-dim">IFSC: HDFC0001234 · ETA: 1–2 business days</p>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
          <button onClick={() => {
            onConfirm({ id: nextId, period: periodStart, gross, commission, gateway: gatewayFee, net, status: "Processing", date: new Date().toISOString().slice(0, 10), bank: "HDFC ****4321" });
            onClose();
          }} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift">
            Confirm & Run Settlement
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ─── Settlement Detail Drawer ───────────────────────────── */
function SettlementDetailDrawer({
  settlement,
  onClose,
  onDownload,
}: {
  settlement: Settlement | null;
  onClose: () => void;
  onDownload: (settlement: Settlement) => void;
}) {
  if (!settlement) return null;
  const commissionPct = Math.round((settlement.commission / settlement.gross) * 100);
  return (
    <Drawer open={!!settlement} onClose={onClose} title={`Settlement ${settlement.id}`}>
      <div className="rounded-xl border border-border bg-dark2 p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-cream-dim uppercase tracking-wider font-bold">Period</p>
            <p className="mt-1 text-xl font-extrabold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{settlement.period}</p>
          </div>
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLES[settlement.status]}`}>{settlement.status}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm border-t border-border pt-4">
          {[
            ["Settlement ID", settlement.id],
            ["Settled On", settlement.date],
            ["Bank Account", settlement.bank ?? "N/A"],
            ...(settlement.utr ? [["UTR Number", settlement.utr]] : []),
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-cream-dim">{k}</p>
              <p className="mt-0.5 font-mono text-xs font-medium text-cream">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Breakdown */}
      <div className="rounded-xl border border-border bg-dark2 p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim">Payout Breakdown</p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-cream-dim">Gross Bookings</span>
            <span className="font-semibold text-cream">{fmt(settlement.gross)}</span>
          </div>
          <div className="flex justify-between text-orange">
            <span>Platform Commission ({commissionPct}%)</span>
            <span>–{fmt(settlement.commission)}</span>
          </div>
          <div className="flex justify-between text-cream-dim">
            <span>Gateway Fees</span>
            <span>–{fmt(settlement.gateway)}</span>
          </div>
          <div className="flex justify-between font-extrabold text-base text-emerald-400 border-t border-border pt-2">
            <span>Net Payout</span>
            <span>{fmt(settlement.net)}</span>
          </div>
        </div>
      </div>

      {/* Bar visualization */}
      <div className="rounded-xl border border-border bg-dark2 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">Revenue Split</p>
        <div className="flex rounded-full overflow-hidden h-3">
          <div className="bg-emerald-500" style={{ width: `${(settlement.net / settlement.gross) * 100}%` }} title="Net Payout" />
          <div className="bg-orange" style={{ width: `${(settlement.commission / settlement.gross) * 100}%` }} title="Commission" />
          <div className="bg-border" style={{ width: `${(settlement.gateway / settlement.gross) * 100}%` }} title="Gateway" />
        </div>
        <div className="mt-2 flex gap-4 text-[11px] text-cream-dim">
          <span><span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1" />Net Payout</span>
          <span><span className="inline-block w-2 h-2 rounded-full bg-orange mr-1" />Commission</span>
          <span><span className="inline-block w-2 h-2 rounded-full bg-border mr-1" />Gateway</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDownload(settlement)}
        className="w-full rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream"
      >
        ⬇ Download Statement PDF
      </button>
    </Drawer>
  );
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function SettlementsPage() {
  const { selectedVenueId } = useVenue();
  const [settlements, setSettlements] = useState<Settlement[]>(SEED_SETTLEMENTS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [runOpen, setRunOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setSettlements(SEED_SETTLEMENTS.map((s) => ({ ...s })));
    setSearch("");
    setStatusFilter("All statuses");
    setRunOpen(false);
    setSelectedId(null);
    setToast(null);
  }, [selectedVenueId]);

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 2800); }

  function addSettlement(s: Settlement) {
    setSettlements(prev => [s, ...prev]);
    showToast(`${s.id} settlement initiated — processing`);
  }

  const nextStId = useMemo(() => {
    const nums = settlements.map(s => parseInt(s.id.replace("ST-", ""))).filter(Boolean);
    return `ST-${Math.max(...nums, 815) + 1}`;
  }, [settlements]);

  const filtered = useMemo(() => settlements.filter(s => {
    const matchSearch = s.id.toLowerCase().includes(search.toLowerCase()) || s.period.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "All statuses" || s.status === statusFilter;
    return matchSearch && matchStatus;
  }), [settlements, search, statusFilter]);

  const totalGross = settlements.reduce((s, x) => s + x.gross, 0);
  const totalNet = settlements.reduce((s, x) => s + x.net, 0);
  const totalCommission = settlements.reduce((s, x) => s + x.commission, 0);
  const selected = selectedId ? settlements.find(s => s.id === selectedId) ?? null : null;

  const STATS = [
    { label: "Total Gross Bookings", value: fmt(totalGross), sub: "All settlements", color: "text-cream" },
    { label: "Platform Commission", value: fmt(totalCommission), sub: "8% average rate", color: "text-orange" },
    { label: "Net Owner Payout", value: fmt(totalNet), sub: "After gateway + fees", color: "text-emerald-400" },
    { label: "Avg Weekly Settlement", value: fmt(Math.round(totalNet / settlements.length)), sub: `Across ${settlements.length} settlements`, color: "text-cream" },
  ];

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Settlements</h1>
          <p className="mt-1 text-sm text-cream-dim">Reconcile platform commissions, gateway fees and owner payouts.</p>
        </div>
        <button onClick={() => setRunOpen(true)} className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift">
          Run Settlement
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map(s => (
          <div key={s.label} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">{s.label}</p>
            <p className={`mt-2 text-xl font-extrabold ${s.color}`} style={{ fontFamily: "var(--font-syne)" }}>{s.value}</p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Timeline bar visual */}
      <div className="rounded-lg border border-border bg-dark p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">Settlement Cycle Timeline</p>
        <div className="flex items-end gap-1.5 h-20">
          {settlements.map(s => {
            const maxGross = Math.max(...settlements.map(x => x.gross));
            const height = Math.round((s.gross / maxGross) * 100);
            const isSelected = selectedId === s.id;
            return (
              <div key={s.id} className="flex flex-1 flex-col items-center gap-1 cursor-pointer" onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}>
                <div className={`w-full rounded-t-[4px] transition-all ${isSelected ? "bg-orange" : "bg-gradient-to-t from-orange/40 to-orange/80 hover:from-orange/60 hover:to-orange"}`}
                  style={{ height: `${height}%` }} title={`${s.id}: ${fmt(s.gross)}`} />
                <span className="text-[9px] text-cream-dim truncate w-full text-center">{s.id}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Settlement Ledger</p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input type="text" placeholder="Search settlements…" value={search} onChange={e => setSearch(e.target.value)}
                className="w-44 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none focus:border-orange/50">
              <option>All statuses</option>
              <option>Paid</option>
              <option>Processing</option>
              <option>Scheduled</option>
              <option>On hold</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["SETTLEMENT", "PERIOD", "SETTLED ON", "GROSS BOOKINGS", "COMMISSION", "GATEWAY FEE", "NET PAYOUT", "STATUS", ""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id} className={`border-b border-border transition-colors hover:bg-dark2 cursor-pointer ${selectedId === s.id ? "bg-dark2" : ""}`}
                  onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}>
                  <td className="px-5 py-4 font-bold font-mono text-orange">{s.id}</td>
                  <td className="px-5 py-4 text-cream">{s.period}</td>
                  <td className="px-5 py-4 text-cream-dim">{s.date}</td>
                  <td className="px-5 py-4 font-semibold text-cream">{fmt(s.gross)}</td>
                  <td className="px-5 py-4 text-orange">{fmt(s.commission)}</td>
                  <td className="px-5 py-4 text-cream-dim">{fmt(s.gateway)}</td>
                  <td className="px-5 py-4 font-bold text-emerald-400">{fmt(s.net)}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[s.status]}`}>{s.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={e => { e.stopPropagation(); setSelectedId(s.id); }}
                      className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim hover:border-orange/40 hover:text-cream">
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="px-5 py-10 text-center text-sm text-cream-dim">No settlements match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3 flex items-center justify-between">
          <p className="text-xs text-cream-dim">Showing {filtered.length} of {settlements.length} settlement cycles</p>
          <p className="text-xs font-bold text-emerald-400">Net payout: {fmt(filtered.reduce((s, x) => s + x.net, 0))}</p>
        </div>
      </div>

      <RunSettlementModal open={runOpen} onClose={() => setRunOpen(false)} onConfirm={addSettlement} nextId={nextStId} />
      <SettlementDetailDrawer
        settlement={selected}
        onClose={() => setSelectedId(null)}
        onDownload={(s) => {
          downloadCsv(
            `${s.id}-statement.csv`,
            ["ID", "Period", "Date", "Gross", "Commission", "Gateway", "Net", "Status", "Bank", "UTR"],
            [[s.id, s.period, s.date, s.gross, s.commission, s.gateway, s.net, s.status, s.bank ?? "", s.utr ?? ""]],
          );
          printHtml(
            `${s.id} statement`,
            `<h1>Settlement ${s.id}</h1>
             <p class="muted">${s.period} · ${s.date} · ${s.status}</p>
             <table>
               <tr><th>Gross</th><td>${fmt(s.gross)}</td></tr>
               <tr><th>Commission</th><td>${fmt(s.commission)}</td></tr>
               <tr><th>Gateway</th><td>${fmt(s.gateway)}</td></tr>
               <tr><th>Net payout</th><td class="total">${fmt(s.net)}</td></tr>
             </table>
             <p class="muted">${s.bank ?? ""} ${s.utr ?? ""}</p>
             <p class="muted">Exported locally from VenueOS. No payment provider was contacted.</p>`,
          );
          showToast("Statement exported");
        }}
      />

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
