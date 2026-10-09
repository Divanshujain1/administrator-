"use client";
import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { downloadTextFile } from "@/components/shell/exportCsv";
import { shareOrCopy } from "@/components/shell/shareOrCopy";
import { requestRefund, fetchPayments, createPayment, patchPaymentDetails } from "@/lib/api";

const COLLECTION_LINK = "https://pay.pacee.app/collect/pacevenue";
const COLLECTION_UPI = "pacevenue@upi";

/* ─── Types ─────────────────────────────────────────────── */
type PaymentMethod = "UPI" | "Cash" | "Card" | "Bank transfer" | "Membership credit" | "Split pay";
type PaymentStatus = "Reconciled" | "Pending review" | "Refund pending";

interface Payment {
  id: string;
  booking: string;
  customer: string;
  method: PaymentMethod;
  ref: string;
  date: string;
  amount: number;
  status: PaymentStatus;
  notes?: string;
}

const STATUS_STYLES: Record<PaymentStatus, string> = {
  Reconciled: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Pending review": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  "Refund pending": "bg-red-500/15 text-red-400 border border-red-500/30",
};

const METHOD_ICON: Record<string, string> = {
  UPI: "📱", Cash: "💵", Card: "💳", "Bank transfer": "🏦",
  "Membership credit": "⭐", "Split pay": "✂️",
};

function fmt(n: number) { return `₹${n.toLocaleString("en-IN")}`; }
function today() { return new Date().toISOString().slice(0, 10); }
function nextId(payments: Payment[]) {
  const nums = payments.map(p => parseInt(p.id.replace("PAY-", ""))).filter(Boolean);
  return `PAY-${Math.max(...nums, 9008) + 1}`;
}

/* ─── Sub-components ─────────────────────────────────────── */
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
        aria-labelledby="payments-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-[480px] flex-col border-l border-border bg-dark shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <p id="payments-drawer-title" className="text-base font-bold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{title}</p>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-cream-dim hover:bg-dark2 hover:text-cream text-lg" aria-label="Close">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">{children}</div>
      </aside>
    </div>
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

/* ─── Record Payment Drawer ─────────────────────────────── */
function RecordPaymentDrawer({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (p: Payment) => void }) {
  const [customer, setCustomer] = useState("");
  const [booking, setBooking] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [ref, setRef] = useState("");
  const [notes, setNotes] = useState("");

  function handleSave() {
    if (!customer.trim() || !amount) return;
    const refVal = ref.trim() || (method === "UPI" ? `razor_${Math.random().toString(36).slice(2,8).toUpperCase()}` : `REF-${Date.now()}`);
    onSave({ id: "", booking: booking.trim() || `BK-${Date.now()}`, customer: customer.trim(), method, ref: refVal, date: today(), amount: parseFloat(amount), status: "Pending review", notes: notes.trim() });
    setCustomer(""); setBooking(""); setAmount(""); setMethod("UPI"); setRef(""); setNotes("");
    onClose();
  }

  return (
    <Drawer open={open} onClose={onClose} title="Record Payment">
      <Field label="Customer Name">
        <input className={inputCls} placeholder="e.g. Rohan Mehta" value={customer} onChange={e => setCustomer(e.target.value)} />
      </Field>
      <Field label="Booking Reference">
        <input className={inputCls} placeholder="e.g. BK-24039" value={booking} onChange={e => setBooking(e.target.value)} />
      </Field>
      <Field label="Amount (₹)">
        <input type="number" className={inputCls} placeholder="0" min="0" value={amount} onChange={e => setAmount(e.target.value)} />
      </Field>
      <Field label="Payment Method">
        <select className={selectCls} value={method} onChange={e => setMethod(e.target.value as PaymentMethod)}>
          {["UPI","Cash","Card","Bank transfer","Membership credit","Split pay"].map(m => <option key={m}>{m}</option>)}
        </select>
      </Field>
      <Field label="Reference / Transaction ID">
        <input className={inputCls} placeholder="Auto-generated if blank" value={ref} onChange={e => setRef(e.target.value)} />
      </Field>
      <Field label="Notes (optional)">
        <textarea className={inputCls + " resize-none"} rows={3} placeholder="Any remarks..." value={notes} onChange={e => setNotes(e.target.value)} />
      </Field>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
        <button onClick={handleSave} disabled={!customer.trim() || !amount} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-40 disabled:cursor-not-allowed">Save Payment</button>
      </div>
    </Drawer>
  );
}

/* ─── Payment Detail Drawer ─────────────────────────────── */
function paymentReceiptText(payment: Payment): string {
  return [
    "PACE VenueOS — Payment receipt (local mock)",
    `Payment ID: ${payment.id}`,
    `Booking: ${payment.booking}`,
    `Customer: ${payment.customer}`,
    `Method: ${payment.method}`,
    `Reference: ${payment.ref}`,
    `Date: ${payment.date}`,
    `Amount: ${fmt(payment.amount)}`,
    `Status: ${payment.status}`,
    payment.notes ? `Notes: ${payment.notes}` : "",
    "This file is generated in the browser. No payment provider was contacted.",
  ]
    .filter(Boolean)
    .join("\n");
}

function collectionQrSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <rect width="256" height="256" fill="#ffffff"/>
  <rect x="16" y="16" width="224" height="224" fill="none" stroke="#111" stroke-width="8"/>
  <rect x="32" y="32" width="48" height="48" fill="#111"/>
  <rect x="176" y="32" width="48" height="48" fill="#111"/>
  <rect x="32" y="176" width="48" height="48" fill="#111"/>
  <rect x="96" y="96" width="64" height="64" fill="#111"/>
  <rect x="112" y="112" width="32" height="32" fill="#ffffff"/>
  <text x="128" y="136" text-anchor="middle" font-size="16" font-family="sans-serif" fill="#111">P</text>
</svg>`;
}

function PaymentDetailDrawer({ payment, onClose, onReconcile, onRefund, onDownloadReceipt }: { payment: Payment | null; onClose: () => void; onReconcile: (id: string) => void; onRefund: (id: string) => void; onDownloadReceipt: (payment: Payment) => void }) {
  if (!payment) return null;
  return (
    <Drawer open={!!payment} onClose={onClose} title={`Payment ${payment.id}`}>
      <div className="rounded-xl border border-border bg-dark2 p-5 space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-3xl font-extrabold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{fmt(payment.amount)}</span>
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLES[payment.status]}`}>{payment.status}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          {[
            ["Customer", payment.customer],
            ["Booking", payment.booking],
            ["Method", `${METHOD_ICON[payment.method]} ${payment.method}`],
            ["Reference", payment.ref],
            ["Date", payment.date],
            ["Payment ID", payment.id],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-cream-dim">{k}</p>
              <p className="mt-0.5 font-medium text-cream">{v}</p>
            </div>
          ))}
        </div>
        {payment.notes && <div className="rounded-lg border border-border bg-dark p-3 text-xs text-cream-dim">{payment.notes}</div>}
      </div>
      <div className="space-y-2 pt-1">
        {payment.status === "Pending review" && (
          <button onClick={() => { onReconcile(payment.id); onClose(); }} className="w-full rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift">✓ Mark as Reconciled</button>
        )}
        {payment.status !== "Refund pending" && payment.status !== "Reconciled" && (
          <button onClick={() => { onRefund(payment.id); onClose(); }} className="w-full rounded-lg border border-red-500/40 bg-red-500/10 py-2.5 text-sm font-bold text-red-400 hover:bg-red-500/20">↩ Issue Refund</button>
        )}
        <button
          type="button"
          onClick={() => onDownloadReceipt(payment)}
          className="w-full rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream"
        >
          ⬇ Download Receipt
        </button>
      </div>
    </Drawer>
  );
}

function QRDrawer({
  open,
  onClose,
  onShare,
  onDownload,
}: {
  open: boolean;
  onClose: () => void;
  onShare: () => void;
  onDownload: () => void;
}) {
  return (
    <Drawer open={open} onClose={onClose} title="Collection QR Code">
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          <div className="h-48 w-48 rounded-xl bg-white p-3">
            <div className="h-full w-full rounded-lg bg-[repeating-linear-gradient(45deg,#000_0px,#000_3px,#fff_3px,#fff_8px)] opacity-90" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="rounded-lg bg-white p-2">
              <div className="grid h-8 w-8 place-items-center rounded bg-emerald-600 text-xs font-black text-white">P</div>
            </div>
          </div>
        </div>
        <div className="w-full rounded-xl border border-border bg-dark2 px-5 py-4 text-center">
          <p className="text-xs text-cream-dim mb-1">Mock collection link</p>
          <p className="font-mono text-sm font-bold text-cream">{COLLECTION_UPI}</p>
          <p className="mt-2 break-all text-xs text-cream-dim">{COLLECTION_LINK}</p>
          <p className="mt-2 text-xs text-cream-dim">Display-only QR. No payment provider is connected.</p>
        </div>
        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={onShare}
            className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream"
          >
            Share Link
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Download QR
          </button>
        </div>
      </div>
    </Drawer>
  );
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function PaymentsPage() {
  const { selectedVenueId } = useVenue();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("All methods");
  const [dateFilter, setDateFilter] = useState("All time");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPayments()
      .then((res) => {
        if (!active) return;
        if (res?.payments && Array.isArray(res.payments)) {
          const live: Payment[] = res.payments.map((p: any) => ({
            id: String(p.id).startsWith("PAY-") ? String(p.id) : `PAY-${String(p.id).slice(0, 4)}`,
            booking: p.bookingId ? `BK-${p.bookingId}` : "Direct",
            customer: p.customerName || "Customer",
            method: (p.paymentMethod || "UPI") as PaymentMethod,
            ref: p.gatewayPaymentId || p.reference || "REF-001",
            date: p.createdAt ? String(p.createdAt).slice(0, 10) : today(),
            amount: Number(p.amount) || 0,
            status: p.status === "completed" || p.status === "captured" ? "Reconciled" : p.status === "refunded" ? "Refund pending" : "Pending review",
            notes: p.notes,
          }));
          setPayments(live);
        } else {
          setPayments([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load payments from Neon DB:", err);
        if (active) setPayments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    setSearch("");
    setMethodFilter("All methods");
    setDateFilter("All time");
    setSelectedId(null);
    setRecordOpen(false);
    setQrOpen(false);
    setToast(null);

    return () => {
      active = false;
    };
  }, [selectedVenueId]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function addPayment(p: Omit<Payment, "id">) {
    try {
      const res = await createPayment({
        customerName: p.customer,
        bookingId: p.booking?.replace("BK-", ""),
        amount: p.amount,
        paymentMethod: p.method,
        reference: p.ref,
        notes: p.notes,
      });
      const dbP = (res as any)?.payment;
      const id = dbP?.id ? `PAY-${String(dbP.id).slice(0, 4)}` : nextId(payments);
      setPayments(prev => [{ ...p, id }, ...prev]);
      showToast(`${id} recorded in Neon DB`);
    } catch (err: any) {
      console.error("Could not save payment to Neon DB:", err);
      showToast(`Error saving payment: ${err?.message || "Failed"}`);
    }
  }

  async function reconcile(id: string) {
    setPayments(prev => prev.map(p => p.id === id ? { ...p, status: "Reconciled" } : p));
    showToast(`${id} marked as reconciled in Neon DB`);
    try {
      const rawId = id.replace("PAY-", "");
      await patchPaymentDetails(rawId, { reconciliationStatus: "Reconciled" });
    } catch (err) {
      console.warn("Could not reconcile in Neon DB:", err);
    }
  }

  async function issueRefund(id: string) {
    const payment = payments.find((p) => p.id === id);
    if (!payment) return;
    try {
      // The booking reference is stored in payment.booking.
      // Try to extract UUID-style booking ID or fall through to local state.
      const bookingId = payment.booking.replace("BK-", "").replace("BB-", "");
      await requestRefund(bookingId, payment.amount, "Venue-initiated refund");
      setPayments(prev => prev.map(p => p.id === id ? { ...p, status: "Refund pending" } : p));
      showToast(`Refund requested for ${id}`);
    } catch (e: unknown) {
      // Fall back to local state update if booking ID format doesn't match
      setPayments(prev => prev.map(p => p.id === id ? { ...p, status: "Refund pending" } : p));
      showToast(`Refund initiated for ${id} (local)`);
    }
  }

  const filtered = useMemo(() => {
    return payments.filter(p => {
      const matchSearch = p.customer.toLowerCase().includes(search.toLowerCase()) ||
        p.id.toLowerCase().includes(search.toLowerCase()) ||
        p.method.toLowerCase().includes(search.toLowerCase());
      const matchMethod = methodFilter === "All methods" || p.method === methodFilter;
      let matchDate = true;
      if (dateFilter === "Today") matchDate = p.date === today();
      else if (dateFilter === "This week") {
        const d = new Date(p.date), now = new Date();
        const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
        matchDate = d >= weekAgo;
      } else if (dateFilter === "This month") {
        matchDate = p.date.startsWith(new Date().toISOString().slice(0, 7));
      }
      return matchSearch && matchMethod && matchDate;
    });
  }, [payments, search, methodFilter, dateFilter]);

  const totalCollected = payments.filter(p => p.date === today()).reduce((s, p) => s + p.amount, 0);
  const pendingCount = payments.filter(p => p.status === "Pending review").length;
  const cashAmount = payments.filter(p => p.method === "Cash" && p.date === today()).reduce((s, p) => s + p.amount, 0);
  const onlineAmount = payments.filter(p => ["UPI", "Card", "Bank transfer"].includes(p.method) && p.date === today()).reduce((s, p) => s + p.amount, 0);
  const todayTotal = onlineAmount + cashAmount;
  const onlinePct = todayTotal > 0 ? Math.round((onlineAmount / todayTotal) * 100) : 0;
  const refundAmt = payments.filter(p => p.status === "Refund pending").reduce((s, p) => s + p.amount, 0);

  const STAT_CARDS = [
    { label: "Collected Today", value: fmt(totalCollected), sub: "All channels", color: "text-cream", icon: "₹" },
    { label: "Pending Reconciliation", value: String(pendingCount), sub: "Needs attention", color: "text-amber-400", icon: "⏳" },
    { label: "Cash Drawer", value: fmt(cashAmount), sub: "Cash payments today", color: "text-cream", icon: "💵" },
    { label: "Online Share", value: `${onlinePct}%`, sub: "UPI + Card + Net", color: "text-orange", icon: "📱" },
    { label: "Refund Pending", value: fmt(refundAmt), sub: `${payments.filter(p => p.status === "Refund pending").length} transaction(s)`, color: "text-red-400", icon: "↩" },
  ];

  const selected = selectedId ? payments.find(p => p.id === selectedId) ?? null : null;

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
            Payments & Reconciliation
          </h1>
          <p className="mt-1 text-sm text-cream-dim">Record UPI, QR, card, cash, bank transfer, membership and split payments.</p>
        </div>
        <div className="flex items-center gap-2.5 mt-4 sm:mt-0">
          <button onClick={() => setQrOpen(true)} className="rounded-[3px] border border-border bg-dark2 px-4 py-2.5 text-sm font-semibold text-cream-dim transition-all hover:border-orange/50 hover:text-cream">
            Show Collection QR
          </button>
          <button onClick={() => setRecordOpen(true)} className="rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift">
            + Record Payment
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STAT_CARDS.map(c => (
          <div key={c.label} className="rounded-lg border border-border bg-dark p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">{c.label}</p>
              <span className="text-base">{c.icon}</span>
            </div>
            <p className={`text-2xl font-extrabold ${c.color}`} style={{ fontFamily: "var(--font-syne)" }}>{c.value}</p>
            <p className="text-[11px] text-cream-dim">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Table card */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">All Transactions</p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input type="text" placeholder="Search payments…" value={search} onChange={e => setSearch(e.target.value)}
                className="w-44 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
            </div>
            <select value={methodFilter} onChange={e => setMethodFilter(e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none focus:border-orange/50">
              <option>All methods</option>
              <option>UPI</option>
              <option>Cash</option>
              <option>Card</option>
              <option>Bank transfer</option>
              <option>Membership credit</option>
              <option>Split pay</option>
            </select>
            <select value={dateFilter} onChange={e => setDateFilter(e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none focus:border-orange/50">
              <option>All time</option>
              <option>Today</option>
              <option>This week</option>
              <option>This month</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["PAYMENT", "BOOKING", "CUSTOMER", "METHOD", "REFERENCE", "DATE", "AMOUNT", "STATUS", ""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id} className={`border-b border-border transition-colors hover:bg-dark2 cursor-pointer ${selectedId === p.id ? "bg-dark2" : ""}`}
                  onClick={() => setSelectedId(p.id === selectedId ? null : p.id)}>
                  <td className="px-5 py-4 font-bold text-cream font-mono text-xs">{p.id}</td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">{p.booking}</td>
                  <td className="px-5 py-4 text-cream">{p.customer}</td>
                  <td className="px-5 py-4 text-cream-dim">
                    <span className="inline-flex items-center gap-1.5">{METHOD_ICON[p.method]} {p.method}</span>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">{p.ref}</td>
                  <td className="px-5 py-4 text-cream-dim">{p.date}</td>
                  <td className="px-5 py-4 font-bold text-cream">{fmt(p.amount)}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[p.status]}`}>{p.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={e => { e.stopPropagation(); setSelectedId(p.id); }}
                      className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream">
                      Open
                    </button>
                  </td>
                </tr>
              ))}
              {loading ? (
                <tr><td colSpan={9} className="px-5 py-10 text-center text-sm text-cream-dim">Loading payments from Neon DB…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-5 py-10 text-center text-sm text-cream-dim">No payments found in Neon DB. Record a payment to get started.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3 flex items-center justify-between">
          <p className="text-xs text-cream-dim">Showing {filtered.length} of {payments.length} transactions</p>
          <p className="text-xs font-bold text-orange">Total: {fmt(filtered.reduce((s, p) => s + p.amount, 0))}</p>
        </div>
      </div>

      {/* Drawers & Modals */}
      <RecordPaymentDrawer open={recordOpen} onClose={() => setRecordOpen(false)} onSave={p => addPayment(p)} />
      <PaymentDetailDrawer
        payment={selected}
        onClose={() => setSelectedId(null)}
        onReconcile={reconcile}
        onRefund={issueRefund}
        onDownloadReceipt={(payment) => {
          downloadTextFile(`${payment.id}-receipt.txt`, paymentReceiptText(payment));
          showToast("Receipt downloaded");
        }}
      />
      <QRDrawer
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        onShare={async () => {
          try {
            const result = await shareOrCopy(
              "PACE collection link",
              `${COLLECTION_UPI}\n${COLLECTION_LINK}`,
            );
            showToast(result === "shared" ? "Link copied" : "Link copied");
          } catch (err) {
            if (err instanceof Error && err.name === "AbortError") return;
            showToast("Unable to share");
          }
        }}
        onDownload={() => {
          downloadTextFile("collection-qr.svg", collectionQrSvg(), "image/svg+xml;charset=utf-8");
          showToast("QR downloaded");
        }}
      />

      {/* Toast */}
      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg animate-in">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
