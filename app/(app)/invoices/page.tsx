"use client";
import { useEffect, useMemo, useState } from "react";
import { getCustomersData } from "@/components/customers/mockData";
import { useVenue } from "@/components/operate/VenueContext";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { printHtml } from "@/components/shell/printHtml";
import { shareOrCopy } from "@/components/shell/shareOrCopy";

/* ─── Types ─────────────────────────────────────────────── */
type InvoiceType = "B2C Invoice" | "B2B Tax Invoice" | "Credit Note" | "Quotation";
type InvoiceStatus = "Paid" | "Partially paid" | "Issued" | "Sent" | "Overdue" | "Draft";

interface Invoice {
  id: string;
  customer: string;
  type: InvoiceType;
  taxable: number;
  gst: number;
  total: number;
  status: InvoiceStatus;
  date: string;
  gstin?: string;
  phone?: string;
  items?: { desc: string; qty: number; rate: number }[];
}

/* ─── Seed Data ─────────────────────────────────────────── */
const SEED_INVOICES: Invoice[] = [
  { id: "INV-26-1042", customer: "Rohan Mehta", type: "B2C Invoice", taxable: 2034, gst: 366, total: 2400, status: "Paid", date: "2026-09-18", phone: "9876543210", items: [{ desc: "Badminton Court Booking — 2hr", qty: 1, rate: 2400 }] },
  { id: "INV-26-1043", customer: "BluePeak Technologies", type: "B2B Tax Invoice", taxable: 20339, gst: 3661, total: 24000, status: "Partially paid", date: "2026-09-18", gstin: "27AABCU9603R1ZV", items: [{ desc: "Corporate Football Turf — 5hr", qty: 1, rate: 24000 }] },
  { id: "CN-26-0014", customer: "Ananya Kulkarni", type: "Credit Note", taxable: 551, gst: 99, total: 650, status: "Issued", date: "2026-09-16", phone: "9123456789", items: [{ desc: "Membership credit refund", qty: 1, rate: 650 }] },
  { id: "INV-26-1040", customer: "Vikram Singhania", type: "B2C Invoice", taxable: 1017, gst: 183, total: 1200, status: "Paid", date: "2026-09-15", phone: "9988776655", items: [{ desc: "Box Cricket — 1hr", qty: 1, rate: 1200 }] },
  { id: "INV-26-1041", customer: "Phoenix Corporate Park", type: "B2B Tax Invoice", taxable: 42373, gst: 7627, total: 50000, status: "Paid", date: "2026-09-12", gstin: "29AAAFP2573R1ZQ", items: [{ desc: "Monthly facility package", qty: 1, rate: 50000 }] },
  { id: "QT-26-0031", customer: "SunSport Academy", type: "Quotation", taxable: 8475, gst: 1525, total: 10000, status: "Sent", date: "2026-09-11", phone: "9754321098", items: [{ desc: "Academy batch coaching — 20 sessions", qty: 20, rate: 500 }] },
  { id: "INV-26-1039", customer: "Priya Sharma", type: "B2C Invoice", taxable: 678, gst: 122, total: 800, status: "Overdue", date: "2026-09-05", phone: "9665544332", items: [{ desc: "Swimming lane — 2 sessions", qty: 2, rate: 400 }] },
];

const STATUS_STYLES: Record<InvoiceStatus, string> = {
  Paid: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Partially paid": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  Issued: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  Sent: "bg-purple-500/15 text-purple-400 border border-purple-500/30",
  Overdue: "bg-red-500/15 text-red-400 border border-red-500/30",
  Draft: "bg-border text-cream-dim border border-border",
};

const TYPE_BADGE: Record<InvoiceType, string> = {
  "B2C Invoice": "bg-orange/10 text-orange border border-orange/30",
  "B2B Tax Invoice": "bg-blue-500/10 text-blue-300 border border-blue-500/30",
  "Credit Note": "bg-purple-500/10 text-purple-300 border border-purple-500/30",
  Quotation: "bg-teal-500/10 text-teal-300 border border-teal-500/30",
};

function fmt(n: number) { return `₹${n.toLocaleString("en-IN")}`; }
function today() { return new Date().toISOString().slice(0, 10); }
function nextInvId(invoices: Invoice[], type: InvoiceType) {
  if (type === "Credit Note") return `CN-26-00${Math.floor(Math.random() * 90 + 10)}`;
  if (type === "Quotation") return `QT-26-00${Math.floor(Math.random() * 90 + 10)}`;
  const nums = invoices.filter(i => i.id.startsWith("INV-")).map(i => parseInt(i.id.replace("INV-26-", ""))).filter(Boolean);
  return `INV-26-${Math.max(...nums, 1039) + 1}`;
}

/* ─── Shared UI ──────────────────────────────────────────── */
function lookupCustomerEmail(customerName: string): string {
  const directory = getCustomersData();
  const exact = directory.find((c) => c.name.toLowerCase() === customerName.toLowerCase());
  if (exact?.email) return exact.email;
  const loose = directory.find((c) =>
    c.name.toLowerCase().includes(customerName.toLowerCase().split(" ")[0] ?? "") ||
    customerName.toLowerCase().includes(c.name.toLowerCase().split(" ")[0] ?? ""),
  );
  return loose?.email ?? "";
}

function invoiceShareText(invoice: Invoice): string {
  return [
    `${invoice.type} ${invoice.id}`,
    `Customer: ${invoice.customer}`,
    `Date: ${invoice.date}`,
    `Total: ${fmt(invoice.total)}`,
    `Status: ${invoice.status}`,
    "Shared from VenueOS (local mock — no message was sent).",
  ].join("\n");
}

function invoicePrintHtml(invoice: Invoice): string {
  const items = invoice.items ?? [{ desc: "Facility booking services", qty: 1, rate: invoice.total }];
  const rows = items
    .map((item) => `<tr><td>${item.desc}</td><td>${item.qty}</td><td>${fmt(item.rate)}</td><td>${fmt(item.qty * item.rate)}</td></tr>`)
    .join("");
  return `
    <h1>${invoice.type} ${invoice.id}</h1>
    <p class="muted">Date: ${invoice.date} · Status: ${invoice.status}</p>
    <p><strong>Bill to:</strong> ${invoice.customer}${invoice.gstin ? ` · GSTIN ${invoice.gstin}` : ""}${invoice.phone ? ` · ${invoice.phone}` : ""}</p>
    <table>
      <thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p>Taxable: ${fmt(invoice.taxable)} · GST: ${fmt(invoice.gst)}</p>
    <p class="total">Total: ${fmt(invoice.total)}</p>
    <p class="muted">Printed locally from VenueOS. No PDF service was used.</p>
  `;
}

function Drawer({ open, onClose, title, children, layer = 80 }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; layer?: number }) {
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
    <div className="fixed inset-0 flex justify-end" style={{ zIndex: layer }}>
      <button className="absolute inset-0 scrim" onClick={onClose} aria-label="Close" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoices-drawer-title"
        className="relative flex h-full w-full max-w-[520px] flex-col border-l border-border bg-dark shadow-2xl"
        style={{ zIndex: layer + 1 }}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <p id="invoices-drawer-title" className="text-base font-bold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{title}</p>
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

/* ─── Create Invoice Drawer ─────────────────────────────── */
function CreateInvoiceDrawer({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (inv: Invoice) => void }) {
  const [customer, setCustomer] = useState("");
  const [type, setType] = useState<InvoiceType>("B2C Invoice");
  const [amount, setAmount] = useState("");
  const [gstRate, setGstRate] = useState("18");
  const [gstin, setGstin] = useState("");
  const [phone, setPhone] = useState("");
  const [desc, setDesc] = useState("");

  const gross = parseFloat(amount) || 0;
  const gstAmt = Math.round((gross * parseFloat(gstRate)) / (100 + parseFloat(gstRate)) * 100) / 100;
  const taxable = gross - gstAmt;

  function handleSave() {
    if (!customer.trim() || !amount || !desc.trim()) return;
    onSave({
      id: "", customer: customer.trim(), type, taxable: Math.round(taxable), gst: Math.round(gstAmt),
      total: Math.round(gross), status: "Draft", date: today(),
      gstin: gstin.trim() || undefined, phone: phone.trim() || undefined,
      items: [{ desc: desc.trim(), qty: 1, rate: Math.round(gross) }],
    });
    setCustomer(""); setType("B2C Invoice"); setAmount(""); setGstRate("18"); setGstin(""); setPhone(""); setDesc("");
    onClose();
  }

  return (
    <Drawer open={open} onClose={onClose} title="Create Invoice">
      <Field label="Customer / Company Name">
        <input className={inputCls} placeholder="e.g. Rohan Mehta" value={customer} onChange={e => setCustomer(e.target.value)} />
      </Field>
      <Field label="Invoice Type">
        <select className={selectCls} value={type} onChange={e => setType(e.target.value as InvoiceType)}>
          <option>B2C Invoice</option>
          <option>B2B Tax Invoice</option>
          <option>Credit Note</option>
          <option>Quotation</option>
        </select>
      </Field>
      <Field label="Description / Services">
        <input className={inputCls} placeholder="e.g. Football Turf Booking — 2hr" value={desc} onChange={e => setDesc(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Total Amount (₹)">
          <input type="number" className={inputCls} placeholder="0" min="0" value={amount} onChange={e => setAmount(e.target.value)} />
        </Field>
        <Field label="GST Rate (%)">
          <select className={selectCls} value={gstRate} onChange={e => setGstRate(e.target.value)}>
            <option value="0">0% (Exempt)</option>
            <option value="5">5%</option>
            <option value="12">12%</option>
            <option value="18">18%</option>
            <option value="28">28%</option>
          </select>
        </Field>
      </div>
      {gross > 0 && (
        <div className="rounded-xl border border-border bg-dark2 p-4 space-y-2 text-sm">
          <div className="flex justify-between text-cream-dim"><span>Taxable value</span><span>{fmt(Math.round(taxable))}</span></div>
          <div className="flex justify-between text-cream-dim"><span>GST @ {gstRate}%</span><span>{fmt(Math.round(gstAmt))}</span></div>
          <div className="flex justify-between font-bold text-cream border-t border-border pt-2"><span>Total</span><span>{fmt(Math.round(gross))}</span></div>
        </div>
      )}
      {type === "B2B Tax Invoice" && (
        <Field label="Customer GSTIN">
          <input className={inputCls} placeholder="e.g. 27AABCU9603R1ZV" value={gstin} onChange={e => setGstin(e.target.value)} />
        </Field>
      )}
      <Field label="Customer Phone (optional)">
        <input className={inputCls} placeholder="e.g. 9876543210" value={phone} onChange={e => setPhone(e.target.value)} />
      </Field>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
        <button onClick={handleSave} disabled={!customer.trim() || !amount || !desc.trim()}
          className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift disabled:opacity-40 disabled:cursor-not-allowed">
          Create Invoice
        </button>
      </div>
    </Drawer>
  );
}

function SendEmailDrawer({
  invoice,
  onClose,
  onConfirm,
}: {
  invoice: Invoice | null;
  onClose: () => void;
  onConfirm: (invoiceId: string, email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!invoice) return;
    setEmail(lookupCustomerEmail(invoice.customer));
    setError(null);
  }, [invoice]);

  if (!invoice) return null;
  const current = invoice;

  function submit() {
    if (!email.trim() || !email.includes("@")) {
      setError("Enter an email address.");
      return;
    }
    onConfirm(current.id, email.trim());
  }

  return (
    <Drawer open={!!invoice} onClose={onClose} title="Send invoice" layer={90}>
      <p className="text-sm text-cream-dim">
        Marks this invoice as sent in local mock state. No email is delivered.
      </p>
      <div className="rounded-xl border border-border bg-dark2 p-4 text-sm space-y-1.5">
        <p className="font-bold text-cream">{invoice.id}</p>
        <p className="text-cream">{invoice.customer}</p>
        <p className="text-cream-dim">{invoice.type} · {fmt(invoice.total)}</p>
        {invoice.phone ? <p className="text-cream-dim">Phone: {invoice.phone}</p> : null}
      </div>
      <Field label="Email address">
        <input
          type="email"
          className={inputCls}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="customer@email.com"
        />
      </Field>
      <div className="rounded-xl border border-border bg-dark2 p-4 text-sm text-cream-dim">
        <p className="text-[11px] font-bold uppercase tracking-wider mb-1">Message preview</p>
        <p>Please find {invoice.id} for {fmt(invoice.total)}. This is a local confirmation only.</p>
      </div>
      {error ? (
        <p className="text-sm text-red-400" role="alert">{error}</p>
      ) : null}
      <div className="flex gap-2">
        <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
        <button type="button" onClick={submit} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift">Mark as sent</button>
      </div>
    </Drawer>
  );
}

/* ─── Invoice Preview Drawer ─────────────────────────────── */
function InvoicePreviewDrawer({
  invoice,
  onClose,
  onSendEmail,
  onShareWhatsApp,
  onDownload,
}: {
  invoice: Invoice | null;
  onClose: () => void;
  onSendEmail: () => void;
  onShareWhatsApp: () => void;
  onDownload: () => void;
}) {
  if (!invoice) return null;
  return (
    <Drawer open={!!invoice} onClose={onClose} title="Invoice Preview">
      <div className="space-y-6">
        {/* Invoice header */}
        <div className="rounded-xl border border-border bg-dark2 p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-orange text-ink font-black text-sm mb-3">P</div>
              <p className="text-lg font-extrabold text-cream" style={{ fontFamily: "var(--font-syne)" }}>PACE VenueOS</p>
              <p className="text-xs text-cream-dim">Sports Facility Management</p>
              <p className="text-xs text-cream-dim mt-1">GST: 27AAJCP1234R1Z5</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-cream-dim">{invoice.type}</p>
              <p className="text-2xl font-extrabold text-orange mt-1" style={{ fontFamily: "var(--font-syne)" }}>{invoice.id}</p>
              <p className="text-xs text-cream-dim mt-1">Date: {invoice.date}</p>
              <span className={`mt-2 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[invoice.status]}`}>{invoice.status}</span>
            </div>
          </div>
          <div className="border-t border-border pt-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-cream-dim mb-2">Bill To</p>
            <p className="font-bold text-cream">{invoice.customer}</p>
            {invoice.gstin && <p className="text-xs text-cream-dim">GSTIN: {invoice.gstin}</p>}
            {invoice.phone && <p className="text-xs text-cream-dim">Phone: {invoice.phone}</p>}
          </div>
        </div>

        {/* Line items */}
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-dark2">
                {["Description", "Qty", "Rate", "Amount"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(invoice.items || [{ desc: "Facility booking services", qty: 1, rate: invoice.total }]).map((item, i) => (
                <tr key={i} className="border-b border-border">
                  <td className="px-4 py-3 text-cream">{item.desc}</td>
                  <td className="px-4 py-3 text-cream-dim">{item.qty}</td>
                  <td className="px-4 py-3 text-cream-dim">{fmt(item.rate)}</td>
                  <td className="px-4 py-3 font-semibold text-cream">{fmt(item.qty * item.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="bg-dark2 px-4 py-4 space-y-1.5">
            <div className="flex justify-between text-sm text-cream-dim"><span>Taxable Value</span><span>{fmt(invoice.taxable)}</span></div>
            <div className="flex justify-between text-sm text-cream-dim"><span>GST (CGST + SGST)</span><span>{fmt(invoice.gst)}</span></div>
            <div className="flex justify-between font-extrabold text-base text-cream border-t border-border pt-2 mt-2" style={{ fontFamily: "var(--font-syne)" }}>
              <span>Total</span><span className="text-orange">{fmt(invoice.total)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={onSendEmail} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">📧 Send by Email</button>
          <button type="button" onClick={onShareWhatsApp} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">📱 Share WhatsApp</button>
          <button type="button" onClick={onDownload} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift">⬇ Download PDF</button>
        </div>
      </div>
    </Drawer>
  );
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function InvoicesPage() {
  const { selectedVenueId } = useVenue();
  const [invoices, setInvoices] = useState<Invoice[]>(SEED_INVOICES);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [createOpen, setCreateOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [emailInvoice, setEmailInvoice] = useState<Invoice | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setInvoices(SEED_INVOICES.map((i) => ({ ...i, items: i.items?.map((x) => ({ ...x })) })));
    setSearch("");
    setTypeFilter("All types");
    setStatusFilter("All statuses");
    setCreateOpen(false);
    setPreviewInvoice(null);
    setEmailInvoice(null);
    setToast(null);
  }, [selectedVenueId]);

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 2800); }

  function addInvoice(inv: Invoice) {
    const id = nextInvId(invoices, inv.type);
    const newInv = { ...inv, id };
    setInvoices(prev => [newInv, ...prev]);
    showToast(`${id} created successfully`);
  }

  const filtered = useMemo(() => invoices.filter(inv => {
    const matchSearch = inv.customer.toLowerCase().includes(search.toLowerCase()) ||
      inv.id.toLowerCase().includes(search.toLowerCase()) ||
      inv.type.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "All types" || inv.type === typeFilter;
    const matchStatus = statusFilter === "All statuses" || inv.status === statusFilter;
    return matchSearch && matchType && matchStatus;
  }), [invoices, search, typeFilter, statusFilter]);

  const totalInvoiced = invoices.reduce((s, i) => s + i.total, 0);
  const gstCollected = invoices.reduce((s, i) => s + i.gst, 0);
  const paid = invoices.filter(i => i.status === "Paid").reduce((s, i) => s + i.total, 0);
  const outstanding = invoices.filter(i => ["Partially paid", "Overdue"].includes(i.status)).reduce((s, i) => s + i.total, 0);

  const STATS = [
    { label: "Total Invoiced", value: fmt(totalInvoiced), sub: `${invoices.length} documents`, color: "text-cream" },
    { label: "GST Collected", value: fmt(gstCollected), sub: "Payable to Govt", color: "text-orange" },
    { label: "Paid & Settled", value: fmt(paid), sub: `${invoices.filter(i => i.status === "Paid").length} invoices cleared`, color: "text-emerald-400" },
    { label: "Outstanding", value: fmt(outstanding), sub: "Partially paid + overdue", color: "text-amber-400" },
  ];

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
            Invoices & GST
          </h1>
          <p className="mt-1 text-sm text-cream-dim">Generate B2B/B2C invoices, receipts, credit notes and quotations.</p>
        </div>
        <button onClick={() => setCreateOpen(true)}
          className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start">
          + Create Invoice
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map(s => (
          <div key={s.label} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">{s.label}</p>
            <p className={`mt-2 text-2xl font-extrabold ${s.color}`} style={{ fontFamily: "var(--font-syne)" }}>{s.value}</p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">All Documents</p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input type="text" placeholder="Search invoices…" value={search} onChange={e => setSearch(e.target.value)}
                className="w-44 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
            </div>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none focus:border-orange/50">
              <option>All types</option>
              <option>B2C Invoice</option>
              <option>B2B Tax Invoice</option>
              <option>Credit Note</option>
              <option>Quotation</option>
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none focus:border-orange/50">
              <option>All statuses</option>
              <option>Paid</option>
              <option>Partially paid</option>
              <option>Issued</option>
              <option>Sent</option>
              <option>Overdue</option>
              <option>Draft</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["INVOICE", "CUSTOMER", "TYPE", "DATE", "TAXABLE", "GST", "TOTAL", "STATUS", ""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(inv => (
                <tr key={inv.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4 font-bold font-mono text-orange">{inv.id}</td>
                  <td className="px-5 py-4 text-cream">{inv.customer}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TYPE_BADGE[inv.type]}`}>{inv.type}</span>
                  </td>
                  <td className="px-5 py-4 text-cream-dim">{inv.date}</td>
                  <td className="px-5 py-4 text-cream-dim">{fmt(inv.taxable)}</td>
                  <td className="px-5 py-4 text-cream-dim">{fmt(inv.gst)}</td>
                  <td className="px-5 py-4 font-bold text-cream">{fmt(inv.total)}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[inv.status]}`}>{inv.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => setPreviewInvoice(inv)}
                      className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream">
                      View PDF
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="px-5 py-10 text-center text-sm text-cream-dim">No invoices match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3 flex items-center justify-between">
          <p className="text-xs text-cream-dim">Showing {filtered.length} of {invoices.length} documents</p>
          <p className="text-xs font-bold text-orange">Total GST: {fmt(filtered.reduce((s, i) => s + i.gst, 0))}</p>
        </div>
      </div>

      <CreateInvoiceDrawer open={createOpen} onClose={() => setCreateOpen(false)} onSave={addInvoice} />
      <InvoicePreviewDrawer
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        onSendEmail={() => {
          if (previewInvoice) setEmailInvoice(previewInvoice);
        }}
        onShareWhatsApp={async () => {
          if (!previewInvoice) return;
          try {
            const result = await shareOrCopy(previewInvoice.id, invoiceShareText(previewInvoice));
            showToast(result === "shared" ? "Link copied" : "Link copied");
          } catch (err) {
            if (err instanceof Error && err.name === "AbortError") return;
            showToast("Unable to share");
          }
        }}
        onDownload={() => {
          if (!previewInvoice) return;
          printHtml(previewInvoice.id, invoicePrintHtml(previewInvoice));
          showToast("Invoice ready to print");
        }}
      />
      <SendEmailDrawer
        invoice={emailInvoice}
        onClose={() => setEmailInvoice(null)}
        onConfirm={(invoiceId) => {
          setInvoices((prev) =>
            prev.map((inv) =>
              inv.id === invoiceId && (inv.status === "Draft" || inv.status === "Issued")
                ? { ...inv, status: "Sent" }
                : inv,
            ),
          );
          setEmailInvoice(null);
          setPreviewInvoice((current) =>
            current && current.id === invoiceId && (current.status === "Draft" || current.status === "Issued")
              ? { ...current, status: "Sent" }
              : current,
          );
          showToast("Invoice marked as sent");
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
