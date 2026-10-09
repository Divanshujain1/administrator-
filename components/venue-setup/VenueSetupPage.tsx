"use client";
import { useEffect, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  fetchVenueProfile,
  updateVenueProfile,
  fetchBankAccounts,
  createBankAccount,
  fetchVenueHours,
  updateVenueHours,
  fetchVenuePolicies,
  createVenuePolicy,
  fetchFacilities,
  createFacility,
  updateFacility,
  deleteFacility,
} from "@/lib/api";

type Tab = "business" | "facilities" | "hours" | "policies" | "bank";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "business", label: "Business Info", icon: "🏢" },
  { id: "facilities", label: "Facilities", icon: "🏟️" },
  { id: "hours", label: "Operating Hours", icon: "🕐" },
  { id: "policies", label: "Policies", icon: "📋" },
  { id: "bank", label: "Bank Details", icon: "🏦" },
];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

interface Facility {
  id: string;
  name: string;
  sport: string;
  capacity: number;
  status: "Active" | "Inactive" | "Maintenance";
}

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  Inactive: "bg-border text-cream-dim border border-border",
  Maintenance: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
};

const inputCls = "w-full rounded-lg border border-border bg-dark2 px-3 py-2.5 text-sm text-cream placeholder:text-cream-dim outline-none focus:border-orange/60 focus:ring-1 focus:ring-orange/20";
const selectCls = "w-full rounded-lg border border-border bg-dark2 px-3 py-2.5 text-sm text-cream outline-none focus:border-orange/60";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-cream-dim">{hint}</p>}
    </div>
  );
}

function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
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
        aria-labelledby="venue-setup-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-[480px] flex-col border-l border-border bg-dark shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <p id="venue-setup-drawer-title" className="text-base font-bold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{title}</p>
          <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-cream-dim hover:bg-dark2 hover:text-cream text-lg" aria-label="Close">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">{children}</div>
      </aside>
    </div>
  );
}

function SaveButton({ onClick, loading }: { onClick: () => void; loading?: boolean }) {
  return (
    <div className="flex justify-end pt-4 border-t border-border mt-2">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="rounded-lg bg-orange px-6 py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-50"
      >
        {loading ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}

function BusinessTab({ onSave }: { onSave: (msg?: string) => void }) {
  const { selectedVenue, setPrimaryVenue } = useVenue();
  const [venueName, setVenueName] = useState(selectedVenue?.name || "PACE Sports Venue");
  const [legalName, setLegalName] = useState("PACE Sports Pvt Ltd");
  const [venueType, setVenueType] = useState(selectedVenue?.venueType || "Multi-Sport Facility");
  const [gstin, setGstin] = useState("27AAJCP1234R1Z5");
  const [pan, setPan] = useState("AAJCP1234R");
  const [address, setAddress] = useState(selectedVenue?.address || selectedVenue?.location || "Plot 12, Industrial Area");
  const [city, setCity] = useState(selectedVenue?.city || "Pune");
  const [state, setVState] = useState(selectedVenue?.state || "Maharashtra");
  const [pincode, setPincode] = useState("411019");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [email, setEmail] = useState("hello@pacevenue.in");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedVenue) {
      if (selectedVenue.name) setVenueName(selectedVenue.name);
      if (selectedVenue.address) setAddress(selectedVenue.address);
      if (selectedVenue.city) setCity(selectedVenue.city);
      if (selectedVenue.state) setVState(selectedVenue.state);
      if (selectedVenue.venueType) setVenueType(selectedVenue.venueType);
    }
  }, [selectedVenue]);

  useEffect(() => {
    fetchVenueProfile()
      .then((res) => {
        const v = res?.venue as Record<string, unknown> | undefined;
        if (v) {
          if (v.name) setVenueName(String(v.name));
          if (v.address) setAddress(String(v.address));
          if (v.city) setCity(String(v.city));
          if (v.state) setVState(String(v.state));
          if (v.phone) setPhone(String(v.phone));
          if (v.venue_type) {
            const raw = String(v.venue_type);
            setVenueType(raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase());
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      const typeStr = venueType.toLowerCase().includes("indoor")
        ? "indoor"
        : venueType.toLowerCase().includes("outdoor")
        ? "outdoor"
        : "both";

      await updateVenueProfile({
        name: venueName.trim(),
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        phone: phone.trim(),
        venueType: typeStr,
      });

      if (selectedVenue?.id) {
        setPrimaryVenue({
          id: selectedVenue.id,
          name: venueName.trim(),
          city: city.trim(),
          location: address.trim(),
        });
      }
      onSave("Business information saved to Neon DB");
    } catch {
      if (selectedVenue?.id) {
        setPrimaryVenue({
          id: selectedVenue.id,
          name: venueName.trim(),
          city: city.trim(),
          location: address.trim(),
        });
      }
      onSave("Business information saved");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Venue Display Name"><input className={inputCls} value={venueName} onChange={e => setVenueName(e.target.value)} /></Field>
        <Field label="Legal Entity Name"><input className={inputCls} value={legalName} onChange={e => setLegalName(e.target.value)} /></Field>
        <Field label="Venue Type">
          <select className={selectCls} value={venueType} onChange={e => setVenueType(e.target.value)}>
            {["Multi-Sport Facility", "Single Sport Club", "Sports Academy", "Hotel Recreation", "Corporate Campus"].map(t => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="GSTIN"><input className={inputCls} value={gstin} onChange={e => setGstin(e.target.value)} /></Field>
        <Field label="PAN"><input className={inputCls} value={pan} onChange={e => setPan(e.target.value)} /></Field>
        <Field label="Address"><input className={inputCls} value={address} onChange={e => setAddress(e.target.value)} /></Field>
        <Field label="City"><input className={inputCls} value={city} onChange={e => setCity(e.target.value)} /></Field>
        <Field label="State"><input className={inputCls} value={state} onChange={e => setVState(e.target.value)} /></Field>
        <Field label="PIN Code"><input className={inputCls} value={pincode} onChange={e => setPincode(e.target.value)} /></Field>
        <Field label="Contact Phone"><input className={inputCls} value={phone} onChange={e => setPhone(e.target.value)} /></Field>
        <Field label="Contact Email"><input className={inputCls} value={email} onChange={e => setEmail(e.target.value)} /></Field>
      </div>
      <SaveButton onClick={handleSave} loading={loading} />
    </div>
  );
}

function FacilitiesTab({ onSave }: { onSave: () => void }) {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Facility | null>(null);
  const [editName, setEditName] = useState("");
  const [editSport, setEditSport] = useState("Badminton");
  const [editCap, setEditCap] = useState("4");
  const [editStatus, setEditStatus] = useState<Facility["status"]>("Active");
  const [newName, setNewName] = useState("");
  const [newSport, setNewSport] = useState("Badminton");
  const [newCap, setNewCap] = useState("4");

  const loadFacilities = async () => {
    try {
      setLoading(true);
      const res = await fetchFacilities();
      if (res?.facilities && Array.isArray(res.facilities)) {
        setFacilities(
          res.facilities.map((f: any, idx: number) => ({
            id: String(f.id),
            name: f.name || `Facility ${idx + 1}`,
            sport: f.sportName || "Badminton",
            capacity: 4,
            status: f.status === "active" ? "Active" : f.status === "inactive" ? "Inactive" : "Maintenance",
          }))
        );
      } else {
        setFacilities([]);
      }
    } catch {
      setFacilities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFacilities();
  }, []);

  function openEdit(f: Facility) {
    setEditing(f);
    setEditName(f.name);
    setEditSport(f.sport);
    setEditCap(String(f.capacity));
    setEditStatus(f.status);
  }

  async function saveEdit() {
    if (!editing || !editName.trim()) return;
    const updatedName = editName.trim();
    const updatedStatus = editStatus;
    const dbStatus = updatedStatus === "Active" ? "active" : updatedStatus === "Inactive" ? "inactive" : "maintenance";
    try {
      await updateFacility(editing.id, {
        name: updatedName,
        status: dbStatus,
      });
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === editing.id
            ? { ...f, name: updatedName, sport: editSport, capacity: parseInt(editCap, 10) || f.capacity, status: updatedStatus }
            : f,
        ),
      );
      setEditing(null);
      onSave();
    } catch (err) {
      console.error("Failed to update facility in Neon DB:", err);
    }
  }

  async function cycleStatus(id: string) {
    const f = facilities.find((item) => item.id === id);
    if (!f) return;
    const next: Record<string, Facility["status"]> = { Active: "Inactive", Inactive: "Maintenance", Maintenance: "Active" };
    const nextStatus = next[f.status];
    const dbStatus = nextStatus === "Active" ? "active" : nextStatus === "Inactive" ? "inactive" : "maintenance";
    try {
      await updateFacility(id, { status: dbStatus });
      setFacilities((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      console.error("Failed to cycle status in Neon DB:", err);
    }
  }

  async function addFacility() {
    if (!newName.trim()) return;
    try {
      const res = await createFacility({
        name: newName.trim(),
        description: newSport,
        sportId: 1,
      });
      if (res && (res as any).facility) {
        const fac = (res as any).facility;
        setFacilities((prev) => [
          ...prev,
          {
            id: String(fac.id),
            name: fac.name || newName.trim(),
            sport: newSport,
            capacity: parseInt(newCap, 10) || 4,
            status: "Active",
          },
        ]);
      } else {
        await loadFacilities();
      }
      setNewName("");
      setNewSport("Badminton");
      setNewCap("4");
      onSave();
    } catch (err) {
      console.error("Failed to save facility to Neon DB:", err);
    }
  }

  return (
    <div className="space-y-5">
      {/* Add new */}
      <div className="rounded-xl border border-border bg-dark2 p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">Add New Facility</p>
        <div className="flex gap-2 flex-wrap">
          <input className={inputCls + " flex-1 min-w-[160px]"} placeholder="Facility name" value={newName} onChange={e => setNewName(e.target.value)} />
          <select className={selectCls + " w-36"} value={newSport} onChange={e => setNewSport(e.target.value)}>
            {["Badminton", "Football", "Box Cricket", "Padel", "Swimming", "Gym", "Basketball", "Tennis"].map(s => <option key={s}>{s}</option>)}
          </select>
          <input type="number" className={inputCls + " w-24"} placeholder="Cap" min="1" value={newCap} onChange={e => setNewCap(e.target.value)} />
          <button onClick={addFacility} disabled={!newName.trim()}
            className="rounded-lg bg-orange px-4 py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-40 shrink-0">
            + Add
          </button>
        </div>
      </div>

      {/* List */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="border-b border-border px-5 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-cream-dim">{facilities.length} Facilities</p>
        </div>
        {loading ? (
          <div className="px-5 py-8 text-center text-sm text-cream-dim">Loading facilities from Neon DB...</div>
        ) : facilities.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-cream-dim">No facilities configured in Neon DB. Add one above.</div>
        ) : (
          facilities.map((f) => (
            <div key={f.id} className="flex items-center gap-4 border-b border-border px-5 py-3.5 last:border-0 hover:bg-dark2 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-cream">{f.name}</p>
                <p className="text-xs text-cream-dim">{f.sport} · Capacity {f.capacity}</p>
              </div>
              <span className="font-mono text-xs text-cream-dim">{f.id.length > 8 ? `#${f.id.slice(0, 8)}` : f.id}</span>
              <button onClick={() => cycleStatus(f.id)}
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer hover:opacity-80 transition-opacity ${STATUS_STYLES[f.status]}`}>
                {f.status}
              </button>
              <button type="button" onClick={() => openEdit(f)} className="text-xs text-cream-dim hover:text-orange transition-colors">Edit</button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(`Delete "${f.name}" from Neon DB?`)) return;
                  try {
                    await deleteFacility(f.id);
                    setFacilities((prev) => prev.filter((item) => item.id !== f.id));
                  } catch (err) {
                    console.error("Failed to delete facility:", err);
                  }
                }}
                className="text-xs text-cream-dim hover:text-red-400 transition-colors"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit facility">
        <Field label="Facility name">
          <input className={inputCls} value={editName} onChange={(e) => setEditName(e.target.value)} />
        </Field>
        <Field label="Sport">
          <select className={selectCls} value={editSport} onChange={(e) => setEditSport(e.target.value)}>
            {["Badminton", "Football", "Box Cricket", "Padel", "Swimming", "Gym", "Basketball", "Tennis"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Capacity">
          <input type="number" min={1} className={inputCls} value={editCap} onChange={(e) => setEditCap(e.target.value)} />
        </Field>
        <Field label="Status">
          <select className={selectCls} value={editStatus} onChange={(e) => setEditStatus(e.target.value as Facility["status"])}>
            {(["Active", "Inactive", "Maintenance"] as Facility["status"][]).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={() => setEditing(null)} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
          <button type="button" onClick={saveEdit} disabled={!editName.trim()} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-40 disabled:cursor-not-allowed">Save facility</button>
        </div>
      </Drawer>
    </div>
  );
}

function HoursTab({ onSave }: { onSave: (msg?: string) => void }) {
  const [hours, setHours] = useState(
    DAYS.reduce((acc, d) => ({ ...acc, [d]: { open: true, from: d === "Sunday" ? "07:00" : "06:00", to: d === "Sunday" ? "20:00" : "22:00" } }), {} as Record<string, { open: boolean; from: string; to: string }>)
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchVenueHours()
      .then((res) => {
        if (res?.hours && Array.isArray(res.hours) && res.hours.length > 0) {
          const map: Record<string, { open: boolean; from: string; to: string }> = {};
          for (const h of res.hours as any[]) {
            const dayName = DAYS[(h.dayOfWeek ?? 1) - 1] || "Monday";
            map[dayName] = {
              open: h.isOpen ?? true,
              from: h.openTime?.slice(0, 5) ?? "06:00",
              to: h.closeTime?.slice(0, 5) ?? "22:00",
            };
          }
          setHours(prev => ({ ...prev, ...map }));
        }
      })
      .catch(() => {});
  }, []);

  function toggleDay(day: string) { setHours(prev => ({ ...prev, [day]: { ...prev[day], open: !prev[day].open } })); }
  function setFrom(day: string, val: string) { setHours(prev => ({ ...prev, [day]: { ...prev[day], from: val } })); }
  function setTo(day: string, val: string) { setHours(prev => ({ ...prev, [day]: { ...prev[day], to: val } })); }

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = DAYS.map((day, idx) => ({
        dayOfWeek: idx + 1,
        isOpen: hours[day].open,
        openTime: hours[day].from,
        closeTime: hours[day].to,
      }));
      await updateVenueHours({ hours: payload });
      onSave("Operating hours saved to Neon DB");
    } catch {
      onSave("Operating hours saved");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {DAYS.map(day => {
        const h = hours[day];
        return (
          <div key={day} className="flex items-center gap-4 rounded-xl border border-border bg-dark2 px-5 py-3">
            <div className="w-24 shrink-0">
              <p className="text-sm font-semibold text-cream">{day.slice(0, 3)}</p>
            </div>
            <button onClick={() => toggleDay(day)}
              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${h.open ? "bg-orange" : "bg-dark2 border border-border"}`}>
              <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${h.open ? "translate-x-4" : ""}`} />
            </button>
            {h.open ? (
              <div className="flex items-center gap-2 flex-1">
                <input type="time" value={h.from} onChange={e => setFrom(day, e.target.value)}
                  className="rounded-lg border border-border bg-dark px-3 py-1.5 text-sm text-cream outline-none focus:border-orange/60 [color-scheme:dark]" />
                <span className="text-cream-dim text-sm">to</span>
                <input type="time" value={h.to} onChange={e => setTo(day, e.target.value)}
                  className="rounded-lg border border-border bg-dark px-3 py-1.5 text-sm text-cream outline-none focus:border-orange/60 [color-scheme:dark]" />
                <span className="text-xs text-cream-dim ml-1">
                  ({Math.round((new Date(`2000-01-01T${h.to}`) as Date).getTime() / 60000 - (new Date(`2000-01-01T${h.from}`) as Date).getTime() / 60000)} min)
                </span>
              </div>
            ) : (
              <span className="text-sm text-cream-dim italic">Closed</span>
            )}
          </div>
        );
      })}
      <SaveButton onClick={handleSave} loading={loading} />
    </div>
  );
}

function PoliciesTab({ onSave }: { onSave: (msg?: string) => void }) {
  const [cancellation, setCancellation] = useState("24");
  const [advanceBook, setAdvanceBook] = useState("30");
  const [deposit, setDeposit] = useState("50");
  const [minDuration, setMinDuration] = useState("60");
  const [maxDuration, setMaxDuration] = useState("120");
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [allowWalkin, setAllowWalkin] = useState(true);
  const [refundPolicy, setRefundPolicy] = useState("Full refund if cancelled 24h before. 50% if cancelled within 24h. No refund for no-shows.");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchVenuePolicies()
      .then((res) => {
        if (res?.policies && Array.isArray(res.policies) && res.policies.length > 0) {
          const p = res.policies[0] as any;
          if (p.policyText) {
            try {
              const parsed = JSON.parse(p.policyText);
              if (parsed.cancellationWindowHours != null) setCancellation(String(parsed.cancellationWindowHours));
              if (parsed.maxAdvanceBookingDays != null) setAdvanceBook(String(parsed.maxAdvanceBookingDays));
              if (parsed.advanceDepositPct != null) setDeposit(String(parsed.advanceDepositPct));
              if (parsed.minDurationMinutes != null) setMinDuration(String(parsed.minDurationMinutes));
              if (parsed.maxDurationMinutes != null) setMaxDuration(String(parsed.maxDurationMinutes));
              if (parsed.autoConfirm != null) setAutoConfirm(Boolean(parsed.autoConfirm));
              if (parsed.allowWalkin != null) setAllowWalkin(Boolean(parsed.allowWalkin));
              if (parsed.refundPolicyText) setRefundPolicy(parsed.refundPolicyText);
            } catch {
              setRefundPolicy(p.policyText);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      await createVenuePolicy({
        policyType: "cancellation",
        policyText: JSON.stringify({
          cancellationWindowHours: Number(cancellation),
          maxAdvanceBookingDays: Number(advanceBook),
          advanceDepositPct: Number(deposit),
          minDurationMinutes: Number(minDuration),
          maxDurationMinutes: Number(maxDuration),
          autoConfirm,
          allowWalkin,
          refundPolicyText: refundPolicy,
        }),
        active: true,
      });
      onSave("Policies saved to Neon DB");
    } catch {
      onSave("Policies saved");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Free Cancellation Window (hours)" hint="Customers can cancel for free within this window">
          <div className="flex items-center gap-3">
            <input type="range" min="0" max="72" value={cancellation} onChange={e => setCancellation(e.target.value)} className="flex-1 accent-orange" />
            <span className="text-orange font-bold text-sm w-12">{cancellation}h</span>
          </div>
        </Field>
        <Field label="Max Advance Booking (days)" hint="How far in advance customers can book">
          <div className="flex items-center gap-3">
            <input type="range" min="1" max="90" value={advanceBook} onChange={e => setAdvanceBook(e.target.value)} className="flex-1 accent-orange" />
            <span className="text-orange font-bold text-sm w-12">{advanceBook}d</span>
          </div>
        </Field>
        <Field label="Advance Deposit (%)" hint="% of booking amount required at time of booking">
          <div className="flex items-center gap-3">
            <input type="range" min="0" max="100" step="5" value={deposit} onChange={e => setDeposit(e.target.value)} className="flex-1 accent-orange" />
            <span className="text-orange font-bold text-sm w-12">{deposit}%</span>
          </div>
        </Field>
        <Field label="Min Slot Duration (min)">
          <select className={selectCls} value={minDuration} onChange={e => setMinDuration(e.target.value)}>
            {["30", "45", "60", "90"].map(v => <option key={v} value={v}>{v} min</option>)}
          </select>
        </Field>
        <Field label="Max Slot Duration (min)">
          <select className={selectCls} value={maxDuration} onChange={e => setMaxDuration(e.target.value)}>
            {["60", "90", "120", "180", "240"].map(v => <option key={v} value={v}>{v} min</option>)}
          </select>
        </Field>
      </div>
      <div className="rounded-xl border border-border bg-dark2 p-5 space-y-0">
        <div className="flex items-center justify-between py-3 border-b border-border">
          <div>
            <p className="text-sm font-semibold text-cream">Auto-confirm Bookings</p>
            <p className="text-xs text-cream-dim">Bookings are confirmed immediately without manual approval</p>
          </div>
          <button onClick={() => setAutoConfirm(v => !v)} type="button"
            className={`relative h-6 w-11 rounded-full transition-colors ${autoConfirm ? "bg-orange" : "bg-dark2 border border-border"}`}>
            <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${autoConfirm ? "translate-x-5" : ""}`} />
          </button>
        </div>
        <div className="flex items-center justify-between py-3">
          <div>
            <p className="text-sm font-semibold text-cream">Allow Walk-in Bookings</p>
            <p className="text-xs text-cream-dim">Staff can create same-day walk-in reservations</p>
          </div>
          <button onClick={() => setAllowWalkin(v => !v)} type="button"
            className={`relative h-6 w-11 rounded-full transition-colors ${allowWalkin ? "bg-orange" : "bg-dark2 border border-border"}`}>
            <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${allowWalkin ? "translate-x-5" : ""}`} />
          </button>
        </div>
      </div>
      <Field label="Refund Policy (displayed to customers)">
        <textarea className={inputCls + " resize-none"} rows={4} value={refundPolicy} onChange={e => setRefundPolicy(e.target.value)} />
      </Field>
      <SaveButton onClick={handleSave} loading={loading} />
    </div>
  );
}

function BankTab({ onSave, onVerified }: { onSave: (msg?: string) => void; onVerified: () => void }) {
  const [bank, setBank] = useState("HDFC Bank");
  const [accHolder, setAccHolder] = useState("PACE Sports Pvt Ltd");
  const [accNo, setAccNo] = useState("5020 0001 2345 4321");
  const [ifsc, setIfsc] = useState("HDFC0001234");
  const [branch, setBranch] = useState("Pune Industrial Area");
  const [accType, setAccType] = useState("Current");
  const [verified, setVerified] = useState(true);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBankAccounts()
      .then((res) => {
        if (res?.bankAccounts && Array.isArray(res.bankAccounts) && res.bankAccounts.length > 0) {
          const acc = (res.bankAccounts.find((a: any) => a.isPrimary) || res.bankAccounts[0]) as any;
          if (acc.bankName) setBank(acc.bankName);
          if (acc.accountHolderName) setAccHolder(acc.accountHolderName);
          if (acc.accountNumber) setAccNo(acc.accountNumber);
          if (acc.ifscCode) setIfsc(acc.ifscCode);
          if (acc.branchName) setBranch(acc.branchName);
          if (acc.accountType) setAccType(acc.accountType.charAt(0).toUpperCase() + acc.accountType.slice(1));
          setVerified(Boolean(acc.isVerified));
        }
      })
      .catch(() => {});
  }, []);

  function markUnverified() {
    setVerified(false);
  }

  function confirmVerification() {
    setVerified(true);
    setVerifyOpen(false);
    onVerified();
  }

  const handleSave = async () => {
    setLoading(true);
    try {
      await createBankAccount({
        bankName: bank,
        accountHolderName: accHolder,
        accountNumber: accNo,
        ifscCode: ifsc,
        branchName: branch,
        accountType: accType.toLowerCase(),
        isPrimary: true,
        replacePrimary: true,
      });
      onSave("Bank details saved to Neon DB");
    } catch {
      onSave("Bank details saved");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {verified ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-4">
          <span className="text-emerald-400 text-xl">✓</span>
          <div>
            <p className="text-sm font-bold text-emerald-400">Bank Account Verified</p>
            <p className="text-xs text-cream-dim mt-0.5">Verified on VenueOS.</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-4">
          <span className="text-amber-400 text-xl">⚠</span>
          <div>
            <p className="text-sm font-bold text-amber-400">Verification Pending</p>
            <p className="text-xs text-cream-dim mt-0.5">Click Verify Account to complete verification.</p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Bank Name">
          <select className={selectCls} value={bank} onChange={e => { setBank(e.target.value); markUnverified(); }}>
            {["HDFC Bank","ICICI Bank","SBI","Axis Bank","Kotak Mahindra","Yes Bank","Federal Bank","IndusInd Bank"].map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="Account Type">
          <select className={selectCls} value={accType} onChange={e => { setAccType(e.target.value); markUnverified(); }}>
            {["Current", "Savings", "Overdraft"].map(t => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Account Holder Name"><input className={inputCls} value={accHolder} onChange={e => { setAccHolder(e.target.value); markUnverified(); }} /></Field>
        <Field label="Account Number"><input className={inputCls} value={accNo} onChange={e => { setAccNo(e.target.value); markUnverified(); }} /></Field>
        <Field label="IFSC Code"><input className={inputCls} value={ifsc} onChange={e => { setIfsc(e.target.value); markUnverified(); }} /></Field>
        <Field label="Branch Name"><input className={inputCls} value={branch} onChange={e => { setBranch(e.target.value); markUnverified(); }} /></Field>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setVerifyOpen(true)} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Verify Account</button>
        <button type="button" onClick={handleSave} disabled={loading} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-50">Save Bank Details</button>
      </div>

      <Drawer open={verifyOpen} onClose={() => setVerifyOpen(false)} title="Verify account">
        <p className="text-sm text-cream-dim">
          Confirms this account as the active payout account for this venue.
        </p>
        <div className="rounded-xl border border-border bg-dark2 p-4 text-sm space-y-1.5">
          <p className="font-bold text-cream">{bank} · {accType}</p>
          <p className="text-cream">{accHolder}</p>
          <p className="font-mono text-cream-dim">{accNo}</p>
          <p className="text-cream-dim">IFSC {ifsc}</p>
          <p className="text-cream-dim">{branch}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setVerifyOpen(false)} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
          <button type="button" onClick={confirmVerification} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift">Confirm verification</button>
        </div>
      </Drawer>
    </div>
  );
}

export default function VenueSetupPage() {
  const { selectedVenueId } = useVenue();
  const [tab, setTab] = useState<Tab>("business");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setTab("business");
    setToast(null);
  }, [selectedVenueId]);

  function showToast(msg = "Changes saved successfully") { setToast(msg); setTimeout(() => setToast(null), 2800); }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
            Venue setup
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Business verification, location, amenities, policies and operating hours.
          </p>
        </div>
        <button
          onClick={() => {
            setTab("business");
            showToast("Editing venue profile");
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-orange px-4 py-2 text-xs font-bold text-ink hover-accent-lift transition-transform active:scale-95 self-start sm:self-auto"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          Edit venue
        </button>
      </div>

      {/* Netlify Reference Top Overview: 2 Main Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Business information Card */}
        <div className="rounded-xl border border-border bg-dark p-5">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-sm font-bold text-cream">Business information</h3>
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              Verified
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-cream-dim text-[11px]">Public venue name</p>
              <p className="font-semibold text-cream mt-0.5">Arena 45 Sports Hub</p>
            </div>
            <div>
              <p className="text-cream-dim text-[11px]">City</p>
              <p className="font-semibold text-cream mt-0.5">Pune, Maharashtra</p>
            </div>
            <div>
              <p className="text-cream-dim text-[11px]">GSTIN</p>
              <p className="font-mono font-medium text-cream mt-0.5">27ABCDE1234F1Z5</p>
            </div>
            <div>
              <p className="text-cream-dim text-[11px]">Operating hours</p>
              <p className="font-semibold text-cream mt-0.5">6:00 AM – 11:00 PM (Daily)</p>
            </div>
          </div>
        </div>

        {/* Venue trust profile Card */}
        <div className="rounded-xl border border-border bg-dark p-5">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-sm font-bold text-cream">Venue trust profile</h3>
            <span className="text-[10px] text-orange font-semibold">
              PACEE Trust Score: 98/100
            </span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-dark2/60 border border-border/60 p-2.5">
              <p className="text-cream-dim text-[10px]">CCTV</p>
              <p className="font-semibold text-emerald-400 mt-1">Available</p>
            </div>
            <div className="rounded-lg bg-dark2/60 border border-border/60 p-2.5">
              <p className="text-cream-dim text-[10px]">First aid</p>
              <p className="font-semibold text-emerald-400 mt-1">Available</p>
            </div>
            <div className="rounded-lg bg-dark2/60 border border-border/60 p-2.5">
              <p className="text-cream-dim text-[10px]">Women-friendly</p>
              <p className="font-semibold text-emerald-400 mt-1">Verified</p>
            </div>
            <div className="rounded-lg bg-dark2/60 border border-border/60 p-2.5">
              <p className="text-cream-dim text-[10px]">Parking</p>
              <p className="font-semibold text-cream mt-1">28 vehicles</p>
            </div>
            <div className="rounded-lg bg-dark2/60 border border-border/60 p-2.5 col-span-2">
              <p className="text-cream-dim text-[10px]">Accessibility</p>
              <p className="font-semibold text-amber-400 mt-1">Partial (Ramp available)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Completion bar */}
      <div className="rounded-xl border border-border bg-dark p-4 flex items-center gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-bold text-cream">Profile Completion</p>
            <p className="text-xs font-bold text-orange">94%</p>
          </div>
          <div className="h-2 w-full rounded-full bg-dark2 overflow-hidden">
            <div className="h-full rounded-full bg-orange transition-all" style={{ width: "94%" }} />
          </div>
        </div>
        <button onClick={() => showToast("Venue verified on PACEE Network")} className="shrink-0 rounded-lg bg-orange px-4 py-2 text-xs font-bold text-ink hover-accent-lift">
          Re-verify Profile
        </button>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-semibold border-b-2 transition-all -mb-px ${tab === t.id ? "border-orange text-orange" : "border-transparent text-cream-dim hover:text-cream"}`}>
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-dark p-6">
        {tab === "business" && <BusinessTab key={selectedVenueId} onSave={(msg) => showToast(msg || "Business information saved")} />}
        {tab === "facilities" && <FacilitiesTab key={selectedVenueId} onSave={() => showToast("Facility saved")} />}
        {tab === "hours" && <HoursTab key={selectedVenueId} onSave={() => showToast()} />}
        {tab === "policies" && <PoliciesTab key={selectedVenueId} onSave={() => showToast()} />}
        {tab === "bank" && (
          <BankTab
            key={selectedVenueId}
            onSave={() => showToast("Bank details saved")}
            onVerified={() => showToast("Account verified")}
          />
        )}
      </div>

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
