"use client";
import { useState, useMemo } from "react";

type PricingStatus = "Active" | "Inactive" | "Draft";

interface PricingRule {
  id: string;
  name: string;
  facility: string;
  sport: string;
  peak: number;
  offpeak: number;
  weekend: number;
  unit: string;
  gst: number;
  status: PricingStatus;
}

const SEED_RULES: PricingRule[] = [
  { id: "PR-01", name: "Badminton — Standard", facility: "Badminton Court 1 & 2", sport: "Badminton", peak: 1200, offpeak: 700, weekend: 1400, unit: "per hour", gst: 18, status: "Active" },
  { id: "PR-02", name: "Football Turf — 7v7", facility: "Football Turf A", sport: "Football", peak: 4800, offpeak: 3200, weekend: 5500, unit: "per hour", gst: 18, status: "Active" },
  { id: "PR-03", name: "Box Cricket — Day Rate", facility: "Box Cricket Arena", sport: "Box Cricket", peak: 2400, offpeak: 1800, weekend: 2800, unit: "per hour", gst: 18, status: "Active" },
  { id: "PR-04", name: "Padel Court — Premium", facility: "Padel Court 1", sport: "Padel", peak: 1800, offpeak: 1200, weekend: 2200, unit: "per hour", gst: 18, status: "Active" },
  { id: "PR-05", name: "Swimming Lane — Lap Swim", facility: "50m Swimming Pool", sport: "Swimming", peak: 400, offpeak: 250, weekend: 500, unit: "per session", gst: 18, status: "Active" },
  { id: "PR-06", name: "Gym Access — Monthly", facility: "Fitness Centre", sport: "Gym", peak: 2500, offpeak: 2500, weekend: 2500, unit: "per month", gst: 18, status: "Active" },
  { id: "PR-07", name: "Basketball — Half Court", facility: "Basketball Court", sport: "Basketball", peak: 900, offpeak: 600, weekend: 1000, unit: "per hour", gst: 18, status: "Inactive" },
];

const STATUS_STYLES: Record<PricingStatus, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Inactive: "bg-border text-cream-dim border border-border",
  Draft: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
};

const SPORT_ICON: Record<string, string> = {
  Badminton: "🏸", Football: "⚽", "Box Cricket": "🏏", Padel: "🎾",
  Swimming: "🏊", Gym: "💪", Basketball: "🏀", Tennis: "🎾", Squash: "🏓", Other: "🏅",
};

const SPORTS = ["Badminton", "Football", "Box Cricket", "Padel", "Swimming", "Gym", "Basketball", "Tennis", "Squash", "Other"];

function fmt(n: number) { return `₹${n.toLocaleString("en-IN")}`; }
function nextId(rules: PricingRule[]) {
  const nums = rules.map(r => parseInt(r.id.replace("PR-", ""))).filter(Boolean);
  return `PR-${String(Math.max(...nums, 7) + 1).padStart(2, "0")}`;
}

/* ─── Shared UI ──────────────────────────────────────────── */
function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <>
      <button className="fixed inset-0 z-[70] scrim" onClick={onClose} aria-label="Close" />
      <div className="fixed inset-y-0 right-0 z-[80] flex w-full max-w-[500px] flex-col border-l border-border bg-dark shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <p className="text-base font-bold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{title}</p>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-cream-dim hover:bg-dark2 hover:text-cream text-lg">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">{children}</div>
      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">{label}</label>
      {children}
    </div>
  );
}
const inputCls = "w-full rounded-lg border border-border bg-dark2 px-3 py-2.5 text-sm text-cream placeholder:text-cream-dim outline-none focus:border-orange/60 focus:ring-1 focus:ring-orange/20";
const selectCls = "w-full rounded-lg border border-border bg-dark2 px-3 py-2.5 text-sm text-cream outline-none focus:border-orange/60";

/* ─── Rule Drawer (Add / Edit) ───────────────────────────── */
interface RuleDrawerProps {
  open: boolean;
  onClose: () => void;
  initial?: PricingRule | null;
  onSave: (r: Omit<PricingRule, "id"> & { id?: string }) => void;
}

function RuleDrawer({ open, onClose, initial, onSave }: RuleDrawerProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [facility, setFacility] = useState(initial?.facility ?? "");
  const [sport, setSport] = useState(initial?.sport ?? "Badminton");
  const [peak, setPeak] = useState(String(initial?.peak ?? ""));
  const [offpeak, setOffpeak] = useState(String(initial?.offpeak ?? ""));
  const [weekend, setWeekend] = useState(String(initial?.weekend ?? ""));
  const [unit, setUnit] = useState(initial?.unit ?? "per hour");
  const [gst, setGst] = useState(String(initial?.gst ?? "18"));
  const [status, setStatus] = useState<PricingStatus>(initial?.status ?? "Active");

  // sync when initial changes
  useMemo(() => {
    if (!open) return;
    setName(initial?.name ?? ""); setFacility(initial?.facility ?? "");
    setSport(initial?.sport ?? "Badminton"); setPeak(String(initial?.peak ?? ""));
    setOffpeak(String(initial?.offpeak ?? "")); setWeekend(String(initial?.weekend ?? ""));
    setUnit(initial?.unit ?? "per hour"); setGst(String(initial?.gst ?? "18"));
    setStatus(initial?.status ?? "Active");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial?.id]);

  function handleSave() {
    if (!name.trim() || !facility.trim() || !peak || !offpeak || !weekend) return;
    onSave({ id: initial?.id, name: name.trim(), facility: facility.trim(), sport, peak: parseFloat(peak), offpeak: parseFloat(offpeak), weekend: parseFloat(weekend), unit, gst: parseFloat(gst), status });
    onClose();
  }

  return (
    <Drawer open={open} onClose={onClose} title={initial ? `Edit ${initial.id}` : "Add Pricing Rule"}>
      <Field label="Rule Name">
        <input className={inputCls} placeholder="e.g. Football Turf — Peak Hours" value={name} onChange={e => setName(e.target.value)} />
      </Field>
      <Field label="Facility / Court">
        <input className={inputCls} placeholder="e.g. Football Turf A" value={facility} onChange={e => setFacility(e.target.value)} />
      </Field>
      <Field label="Sport">
        <select className={selectCls} value={sport} onChange={e => setSport(e.target.value)}>
          {SPORTS.map(s => <option key={s}>{s}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Peak Rate (₹)">
          <input type="number" className={inputCls} placeholder="0" min="0" value={peak} onChange={e => setPeak(e.target.value)} />
        </Field>
        <Field label="Off-Peak (₹)">
          <input type="number" className={inputCls} placeholder="0" min="0" value={offpeak} onChange={e => setOffpeak(e.target.value)} />
        </Field>
        <Field label="Weekend (₹)">
          <input type="number" className={inputCls} placeholder="0" min="0" value={weekend} onChange={e => setWeekend(e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Billing Unit">
          <select className={selectCls} value={unit} onChange={e => setUnit(e.target.value)}>
            <option>per hour</option>
            <option>per session</option>
            <option>per day</option>
            <option>per month</option>
            <option>per slot</option>
          </select>
        </Field>
        <Field label="GST Rate (%)">
          <select className={selectCls} value={gst} onChange={e => setGst(e.target.value)}>
            <option value="0">0%</option>
            <option value="5">5%</option>
            <option value="12">12%</option>
            <option value="18">18%</option>
            <option value="28">28%</option>
          </select>
        </Field>
      </div>
      {peak && offpeak && (
        <div className="rounded-xl border border-border bg-dark2 p-4 text-sm space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-2">GST Breakdown (included)</p>
          {[["Peak", parseFloat(peak)], ["Off-Peak", parseFloat(offpeak)], ["Weekend", parseFloat(weekend)]]
            .filter(([, v]) => v > 0)
            .map(([label, rate]) => {
              const gstAmt = Math.round((Number(rate) * parseFloat(gst)) / (100 + parseFloat(gst)));
              return (
                <div key={String(label)} className="flex justify-between">
                  <span className="text-cream-dim">{label} ({fmt(Number(rate))} incl.)</span>
                  <span className="text-orange">GST {fmt(gstAmt)}</span>
                </div>
              );
            })}
        </div>
      )}
      <Field label="Status">
        <div className="flex gap-2">
          {(["Active", "Inactive", "Draft"] as PricingStatus[]).map(s => (
            <button key={s} onClick={() => setStatus(s)}
              className={`flex-1 rounded-lg border py-2 text-xs font-bold transition-all ${status === s ? "border-orange bg-orange/10 text-orange" : "border-border bg-dark2 text-cream-dim hover:text-cream"}`}>
              {s}
            </button>
          ))}
        </div>
      </Field>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
        <button onClick={handleSave} disabled={!name.trim() || !facility.trim() || !peak || !offpeak || !weekend}
          className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-40 disabled:cursor-not-allowed">
          {initial ? "Save Changes" : "Add Rule"}
        </button>
      </div>
    </Drawer>
  );
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function PricingPage() {
  const [rules, setRules] = useState<PricingRule[]>(SEED_RULES);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<PricingRule | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 2800); }

  function openAdd() { setEditTarget(null); setDrawerOpen(true); }
  function openEdit(r: PricingRule) { setEditTarget(r); setDrawerOpen(true); }

  function handleSave(r: Omit<PricingRule, "id"> & { id?: string }) {
    if (r.id) {
      setRules(prev => prev.map(x => x.id === r.id ? { ...x, ...r, id: r.id! } : x));
      showToast(`${r.id} updated`);
    } else {
      const id = nextId(rules);
      setRules(prev => [...prev, { ...r, id }]);
      showToast(`${id} added`);
    }
  }

  function toggleStatus(id: string) {
    setRules(prev => prev.map(r => r.id === id ? { ...r, status: r.status === "Active" ? "Inactive" : "Active" } : r));
    showToast(`Rule ${id} status toggled`);
  }

  const filtered = useMemo(() => rules.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.sport.toLowerCase().includes(search.toLowerCase()) ||
    r.facility.toLowerCase().includes(search.toLowerCase())
  ), [rules, search]);

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Pricing Rules</h1>
          <p className="mt-1 text-sm text-cream-dim">Time-based, sport-specific, demand and customer-type pricing configuration.</p>
        </div>
        <button onClick={openAdd} className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift">
          + Add Rule
        </button>
      </div>

      {/* Smart Pricing callout */}
      <div className="rounded-lg border border-orange/20 bg-orange/5 p-4 flex items-start gap-3">
        <span className="text-lg">⚡</span>
        <div>
          <p className="text-sm font-bold text-orange">Smart Pricing is Active</p>
          <p className="text-xs text-cream-dim mt-0.5">Dynamic demand multipliers apply automatically during high-traffic periods. Peak hours: 6–9 AM & 5–10 PM on weekdays.</p>
        </div>
        <button className="ml-auto shrink-0 rounded-lg border border-border bg-dark2 px-3 py-1.5 text-xs font-semibold text-cream-dim hover:text-cream">Configure</button>
      </div>

      {/* Sport summary pills */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(SPORT_ICON).map(([sport, icon]) => {
          const count = rules.filter(r => r.sport === sport && r.status === "Active").length;
          return count > 0 ? (
            <span key={sport} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-dark px-3 py-1.5 text-xs font-semibold text-cream-dim">
              <span>{icon}</span>{sport}<span className="text-orange font-bold">{count}</span>
            </span>
          ) : null;
        })}
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">All Pricing Rules</p>
          <div className="relative">
            <input type="text" placeholder="Search pricing…" value={search} onChange={e => setSearch(e.target.value)}
              className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["ID", "RULE NAME", "FACILITY", "SPORT", "PEAK RATE", "OFF-PEAK", "WEEKEND", "UNIT", "GST", "STATUS", ""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">{r.id}</td>
                  <td className="px-5 py-4 font-bold text-cream">{r.name}</td>
                  <td className="px-5 py-4 text-cream-dim text-xs">{r.facility}</td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1 text-sm">
                      {SPORT_ICON[r.sport] ?? "🏅"}<span className="text-xs text-cream-dim">{r.sport}</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 font-bold text-orange">{fmt(r.peak)}</td>
                  <td className="px-5 py-4 text-cream-dim">{fmt(r.offpeak)}</td>
                  <td className="px-5 py-4 text-amber-400 font-semibold">{fmt(r.weekend)}</td>
                  <td className="px-5 py-4 text-cream-dim text-xs">{r.unit}</td>
                  <td className="px-5 py-4 text-cream-dim">{r.gst}%</td>
                  <td className="px-5 py-4">
                    <button onClick={() => toggleStatus(r.id)}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer transition-all hover:opacity-80 ${STATUS_STYLES[r.status]}`}>
                      {r.status}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => openEdit(r)}
                      className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={11} className="px-5 py-10 text-center text-sm text-cream-dim">No pricing rules match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3">
          <p className="text-xs text-cream-dim">
            {filtered.filter(r => r.status === "Active").length} active rules ·{" "}
            {filtered.filter(r => r.status === "Inactive").length} inactive ·{" "}
            {filtered.filter(r => r.status === "Draft").length} draft
          </p>
        </div>
      </div>

      <RuleDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} initial={editTarget} onSave={handleSave} />

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
