"use client";
import { useState } from "react";

type Tab = "venue" | "notifications" | "billing" | "team";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "venue", label: "Venue Info", icon: "🏟️" },
  { id: "notifications", label: "Notifications", icon: "🔔" },
  { id: "billing", label: "Billing & Bank", icon: "🏦" },
  { id: "team", label: "Team & Roles", icon: "♟" },
];

const TEAM_MEMBERS = [
  { name: "Arjun Kapoor", email: "arjun@pacevenue.in", role: "Owner", joined: "Jan 2025", avatar: "A" },
  { name: "Sonal Mehta", email: "sonal@pacevenue.in", role: "Manager", joined: "Mar 2025", avatar: "S" },
  { name: "Ravi Kumar", email: "ravi@pacevenue.in", role: "Staff", joined: "May 2025", avatar: "R" },
];

const ROLES = ["Owner", "Manager", "Staff", "Accountant", "View-only"];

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

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <span className="text-sm text-cream">{label}</span>
      <button onClick={() => onChange(!checked)} type="button"
        className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${checked ? "bg-orange" : "bg-dark2 border border-border"}`}>
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );
}

function SaveButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="flex justify-end pt-4 border-t border-border mt-2">
      <button onClick={onClick} className="rounded-lg bg-orange px-6 py-2.5 text-sm font-bold text-ink hover-accent-lift">Save Changes</button>
    </div>
  );
}

function VenueTab({ onSave }: { onSave: () => void }) {
  const [name, setName] = useState("PACE Sports Venue");
  const [type, setType] = useState("Multi-Sport Facility");
  const [address, setAddress] = useState("Plot 12, Industrial Area, Pune, Maharashtra 411019");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [email, setEmail] = useState("hello@pacevenue.in");
  const [website, setWebsite] = useState("https://pacevenue.in");
  const [sports, setSports] = useState("Badminton, Football, Box Cricket, Padel, Swimming, Gym");
  const [capacity, setCapacity] = useState("8 courts / 2 turfs");

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Venue Name"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Venue Type">
          <select className={selectCls} value={type} onChange={e => setType(e.target.value)}>
            {["Multi-Sport Facility", "Single Sport Club", "Sports Academy", "Hotel Recreation", "Corporate Campus"].map(t => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Address (Full)" ><textarea className={inputCls + " resize-none"} rows={2} value={address} onChange={e => setAddress(e.target.value)} /></Field>
        <Field label="Sports Offered" hint="Comma-separated list"><input className={inputCls} value={sports} onChange={e => setSports(e.target.value)} /></Field>
        <Field label="Contact Phone"><input className={inputCls} value={phone} onChange={e => setPhone(e.target.value)} /></Field>
        <Field label="Contact Email"><input className={inputCls} value={email} onChange={e => setEmail(e.target.value)} /></Field>
        <Field label="Website"><input className={inputCls} value={website} onChange={e => setWebsite(e.target.value)} /></Field>
        <Field label="Capacity"><input className={inputCls} value={capacity} onChange={e => setCapacity(e.target.value)} /></Field>
      </div>
      <SaveButton onClick={onSave} />
    </div>
  );
}

function NotificationsTab({ onSave }: { onSave: () => void }) {
  const [state, setState] = useState({
    bookingConfirm: true, bookingCancel: true, paymentReceived: true, paymentFailed: true,
    settlementPaid: true, reviewPosted: false, staffAlert: true, lowCredits: true,
    smsEnabled: true, whatsappEnabled: false, emailEnabled: true,
  });
  const toggle = (k: keyof typeof state) => setState(prev => ({ ...prev, [k]: !prev[k] }));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-dark2 p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">Channels</p>
        <Toggle checked={state.emailEnabled} onChange={() => toggle("emailEnabled")} label="Email Notifications" />
        <Toggle checked={state.smsEnabled} onChange={() => toggle("smsEnabled")} label="SMS Alerts" />
        <Toggle checked={state.whatsappEnabled} onChange={() => toggle("whatsappEnabled")} label="WhatsApp Messages" />
      </div>
      <div className="rounded-xl border border-border bg-dark2 p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">Booking Events</p>
        <Toggle checked={state.bookingConfirm} onChange={() => toggle("bookingConfirm")} label="New Booking Confirmation" />
        <Toggle checked={state.bookingCancel} onChange={() => toggle("bookingCancel")} label="Booking Cancellation" />
        <Toggle checked={state.paymentReceived} onChange={() => toggle("paymentReceived")} label="Payment Received" />
        <Toggle checked={state.paymentFailed} onChange={() => toggle("paymentFailed")} label="Payment Failed / Pending" />
      </div>
      <div className="rounded-xl border border-border bg-dark2 p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">Business Events</p>
        <Toggle checked={state.settlementPaid} onChange={() => toggle("settlementPaid")} label="Settlement Paid" />
        <Toggle checked={state.reviewPosted} onChange={() => toggle("reviewPosted")} label="New Review Posted" />
        <Toggle checked={state.staffAlert} onChange={() => toggle("staffAlert")} label="Staff Alerts" />
        <Toggle checked={state.lowCredits} onChange={() => toggle("lowCredits")} label="Low Growth Credits Warning" />
      </div>
      <SaveButton onClick={onSave} />
    </div>
  );
}

function BillingTab({ onSave }: { onSave: () => void }) {
  const [bankName, setBankName] = useState("HDFC Bank");
  const [accNo, setAccNo] = useState("5020 0001 2345 4321");
  const [ifsc, setIfsc] = useState("HDFC0001234");
  const [accHolder, setAccHolder] = useState("PACE Sports Pvt Ltd");
  const [gstin, setGstin] = useState("27AAJCP1234R1Z5");
  const [pan, setPan] = useState("AAJCP1234R");
  const [commissionRate, setCommissionRate] = useState("8");
  const [settlementCycle, setSettlementCycle] = useState("Weekly");

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-orange/15 bg-orange/5 p-4 flex items-start gap-3">
        <span className="text-base">🔒</span>
        <div>
          <p className="text-sm font-bold text-orange">Bank details are encrypted</p>
          <p className="text-xs text-cream-dim mt-0.5">Your banking information is stored securely and never shared with third parties.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Bank Name">
          <select className={selectCls} value={bankName} onChange={e => setBankName(e.target.value)}>
            {["HDFC Bank", "ICICI Bank", "SBI", "Axis Bank", "Kotak Mahindra", "Yes Bank", "Federal Bank"].map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="Account Holder Name"><input className={inputCls} value={accHolder} onChange={e => setAccHolder(e.target.value)} /></Field>
        <Field label="Account Number"><input className={inputCls} value={accNo} onChange={e => setAccNo(e.target.value)} /></Field>
        <Field label="IFSC Code"><input className={inputCls} value={ifsc} onChange={e => setIfsc(e.target.value)} /></Field>
        <Field label="GSTIN"><input className={inputCls} value={gstin} onChange={e => setGstin(e.target.value)} /></Field>
        <Field label="PAN"><input className={inputCls} value={pan} onChange={e => setPan(e.target.value)} /></Field>
        <Field label="Platform Commission Rate">
          <div className="flex items-center gap-2">
            <input type="range" min="4" max="15" value={commissionRate} onChange={e => setCommissionRate(e.target.value)} className="flex-1 accent-orange" />
            <span className="text-orange font-bold text-sm w-10">{commissionRate}%</span>
          </div>
        </Field>
        <Field label="Settlement Cycle">
          <select className={selectCls} value={settlementCycle} onChange={e => setSettlementCycle(e.target.value)}>
            {["Daily", "Weekly", "Bi-weekly", "Monthly"].map(c => <option key={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <SaveButton onClick={onSave} />
    </div>
  );
}

function TeamTab({ onSave }: { onSave: () => void }) {
  const [members, setMembers] = useState(TEAM_MEMBERS);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Staff");

  function sendInvite() {
    if (!inviteEmail.trim()) return;
    setMembers(prev => [...prev, {
      name: inviteEmail.split("@")[0],
      email: inviteEmail.trim(),
      role: inviteRole,
      joined: "Invited",
      avatar: inviteEmail[0].toUpperCase(),
    }]);
    setInviteEmail("");
    onSave();
  }

  function changeRole(email: string, role: string) {
    setMembers(prev => prev.map(m => m.email === email ? { ...m, role } : m));
  }

  return (
    <div className="space-y-6">
      {/* Invite */}
      <div className="rounded-xl border border-border bg-dark2 p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-dim mb-3">Invite Team Member</p>
        <div className="flex gap-2 flex-wrap">
          <input className={inputCls + " flex-1 min-w-[180px]"} placeholder="colleague@venue.in" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
          <select className={selectCls + " w-36"} value={inviteRole} onChange={e => setInviteRole(e.target.value)}>
            {ROLES.filter(r => r !== "Owner").map(r => <option key={r}>{r}</option>)}
          </select>
          <button onClick={sendInvite} disabled={!inviteEmail.trim()}
            className="rounded-lg bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-40 shrink-0">
            Send Invite
          </button>
        </div>
      </div>

      {/* Members list */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="border-b border-border px-5 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-cream-dim">{members.length} Members</p>
        </div>
        {members.map(m => (
          <div key={m.email} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0 hover:bg-dark2 transition-colors">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange/20 text-sm font-bold text-orange">
              {m.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-cream truncate">{m.name}</p>
              <p className="text-xs text-cream-dim truncate">{m.email}</p>
            </div>
            <div className="text-xs text-cream-dim hidden sm:block">{m.joined}</div>
            <select value={m.role} onChange={e => changeRole(m.email, e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-2.5 py-1.5 text-xs text-cream outline-none focus:border-orange/50 disabled:opacity-50"
              disabled={m.role === "Owner"}>
              {ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
            {m.role !== "Owner" && (
              <button onClick={() => setMembers(prev => prev.filter(x => x.email !== m.email))}
                className="text-xs text-cream-dim hover:text-red-400 transition-colors ml-1">Remove</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("venue");
  const [toast, setToast] = useState<string | null>(null);

  // Commercial controls state
  const [spendingCap, setSpendingCap] = useState("1000");
  const [autoTopUp, setAutoTopUp] = useState("Disabled");
  const [refundThreshold, setRefundThreshold] = useState("5000");

  // Security modal
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessions, setSessions] = useState([
    { id: "s1", device: "Chrome 128 on macOS (Sonoma)", ip: "103.21.xx.xx (Pune, IN)", current: true, time: "Active now" },
    { id: "s2", device: "Safari on iPhone 15 Pro", ip: "49.37.xx.xx (Pune, IN)", current: false, time: "2 hours ago" },
    { id: "s3", device: "Venue Front Desk POS (Android)", ip: "192.168.1.100 (Internal)", current: false, time: "Yesterday" },
    { id: "s4", device: "Firefox 129 on Windows 11", ip: "114.143.xx.xx (Mumbai, IN)", current: false, time: "3 days ago" },
  ]);

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 2800); }
  const onSave = () => showToast("Settings saved successfully");

  function handleSaveControls(e: React.FormEvent) {
    e.preventDefault();
    showToast("Commercial controls updated successfully");
  }

  function handleRevokeSession(id: string) {
    setSessions(prev => prev.filter(s => s.id !== id));
    showToast("Session revoked");
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Settings</h1>
        <p className="mt-1 text-sm text-cream-dim">Configure organisation defaults, controls, alerts and security.</p>
      </div>

      {/* Netlify Reference: 2 Panels for Commercial Controls & Security */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Commercial controls */}
        <div className="rounded-xl border border-border bg-dark p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-sm font-bold text-cream">Commercial controls</h3>
              <span className="text-[10px] uppercase font-bold tracking-wider text-orange">Spending & Approvals</span>
            </div>
            <form onSubmit={handleSaveControls} className="mt-4 space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                  Monthly Growth Credit spending cap
                </label>
                <div className="mt-1 relative">
                  <span className="absolute left-3 top-2.5 text-xs text-cream-dim">₹</span>
                  <input
                    type="number"
                    value={spendingCap}
                    onChange={e => setSpendingCap(e.target.value)}
                    className="w-full rounded-lg border border-border bg-dark2 pl-7 pr-3 py-2 text-sm text-cream outline-none focus:border-orange/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                    Auto top-up
                  </label>
                  <select
                    value={autoTopUp}
                    onChange={e => setAutoTopUp(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none focus:border-orange/60"
                  >
                    <option value="Disabled">Disabled</option>
                    <option value="Enabled (+500)">Enabled (+500)</option>
                    <option value="Enabled (+1000)">Enabled (+1000)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                    Refund approval threshold
                  </label>
                  <div className="mt-1 relative">
                    <span className="absolute left-3 top-2.5 text-xs text-cream-dim">₹</span>
                    <input
                      type="number"
                      value={refundThreshold}
                      onChange={e => setRefundThreshold(e.target.value)}
                      className="w-full rounded-lg border border-border bg-dark2 pl-7 pr-3 py-2 text-sm text-cream outline-none focus:border-orange/60"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors"
                >
                  Save controls
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Security */}
        <div className="rounded-xl border border-border bg-dark p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-sm font-bold text-cream">Security</h3>
              <span className="rounded-full bg-orange/15 border border-orange/30 px-2 py-0.5 text-[10px] font-bold text-orange">
                Recommended
              </span>
            </div>
            <div className="mt-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <div>
                  <p className="font-semibold text-cream">Two-factor authentication</p>
                  <p className="text-[11px] text-cream-dim">Require SMS/Authenticator code on staff sign-in</p>
                </div>
                <button
                  onClick={() => {
                    setTwoFactorEnabled(!twoFactorEnabled);
                    showToast(!twoFactorEnabled ? "2FA enabled" : "2FA disabled");
                  }}
                  className={`relative h-6 w-11 rounded-full transition-colors ${twoFactorEnabled ? "bg-orange" : "bg-dark2 border border-border"}`}
                >
                  <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${twoFactorEnabled ? "translate-x-5" : "translate-x-0"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <div>
                  <p className="font-semibold text-cream">Active sessions</p>
                  <p className="text-[11px] text-cream-dim">{sessions.length} devices currently authenticated</p>
                </div>
                <span className="font-bold text-cream bg-dark2 px-2 py-1 rounded border border-border">{sessions.length}</span>
              </div>

              <div className="flex items-center justify-between py-1.5">
                <div>
                  <p className="font-semibold text-cream">Last password change</p>
                  <p className="text-[11px] text-cream-dim">Strong password policy compliant</p>
                </div>
                <span className="text-cream-dim font-medium">26 days ago</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex justify-end">
            <button
              onClick={() => setShowSecurityModal(true)}
              className="rounded-lg border border-border bg-dark2 px-4 py-2 text-xs font-bold text-cream hover:text-orange hover:border-orange/40 transition-colors"
            >
              Review security
            </button>
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-border overflow-x-auto pb-0">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-semibold border-b-2 transition-all -mb-px ${tab === t.id ? "border-orange text-orange" : "border-transparent text-cream-dim hover:text-cream"}`}>
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="rounded-xl border border-border bg-dark p-6">
        {tab === "venue" && <VenueTab onSave={onSave} />}
        {tab === "notifications" && <NotificationsTab onSave={onSave} />}
        {tab === "billing" && <BillingTab onSave={onSave} />}
        {tab === "team" && <TeamTab onSave={onSave} />}
      </div>

      {/* Security Review Modal */}
      {showSecurityModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-dark2 p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-cream">Active Sessions & Security</h3>
                <p className="text-xs text-cream-dim">Review and terminate active logins across all devices.</p>
              </div>
              <button onClick={() => setShowSecurityModal(false)} className="rounded-lg p-1.5 text-cream-dim hover:text-cream">✕</button>
            </div>

            <div className="mt-4 space-y-3">
              {sessions.map(s => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-border bg-dark p-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-cream">{s.device}</p>
                      {s.current && <span className="rounded bg-emerald-500/20 text-emerald-400 px-1.5 py-0.2 text-[10px] font-bold">Current</span>}
                    </div>
                    <p className="text-cream-dim text-[11px] mt-0.5">{s.ip} · {s.time}</p>
                  </div>
                  {!s.current && (
                    <button
                      onClick={() => handleRevokeSession(s.id)}
                      className="rounded bg-red-500/15 border border-red-500/30 px-2.5 py-1 text-[11px] font-bold text-red-400 hover:bg-red-500/25"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-between items-center pt-3 border-t border-border">
              <button
                onClick={() => {
                  setSessions(prev => prev.filter(s => s.current));
                  showToast("Terminated all other sessions");
                }}
                className="text-xs text-red-400 hover:underline"
              >
                Sign out all other sessions
              </button>
              <button
                onClick={() => setShowSecurityModal(false)}
                className="rounded-lg bg-orange px-4 py-2 text-xs font-bold text-ink hover-accent-lift"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
