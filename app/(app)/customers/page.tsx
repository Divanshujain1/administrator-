"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import AddCustomerDrawer from "@/components/customers/AddCustomerDrawer";
import CustomerProfileDrawer from "@/components/customers/CustomerProfileDrawer";
import {
  getCustomersData,
  nextCustomerId,
  type Customer,
} from "@/components/customers/mockData";

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "At Risk": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  VIP: "bg-purple-500/15 text-purple-400 border border-purple-500/30",
  Churned: "bg-red-500/15 text-red-400 border border-red-500/30",
};

function fmt(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function CustomersPage() {
  const { selectedVenueId } = useVenue();
  const [customers, setCustomers] = useState<Customer[]>(() => getCustomersData());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [addOpen, setAddOpen] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setCustomers(getCustomersData());
    setSearch("");
    setStatusFilter("All statuses");
    setAddOpen(false);
    setProfileId(null);
    setToast(null);
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(
    () =>
      customers.filter((c) => {
        const matchSearch =
          c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search);
        const matchStatus = statusFilter === "All statuses" || c.status === statusFilter;
        return matchSearch && matchStatus;
      }),
    [customers, search, statusFilter],
  );

  const selected = profileId ? customers.find((c) => c.id === profileId) ?? null : null;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Customers
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Sports CRM, player profiles, and lifetime value tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start"
        >
          + Add Customer
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
            Total Customers
          </p>
          <p
            className="mt-2 text-2xl font-extrabold text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            5,204
          </p>
          <p className="mt-1 text-[11px] text-cream-dim">+124 this month</p>
        </div>
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
            Active Players
          </p>
          <p
            className="mt-2 text-2xl font-extrabold text-emerald-400"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            1,842
          </p>
          <p className="mt-1 text-[11px] text-cream-dim">Visited in last 30 days</p>
        </div>
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
            Avg Lifetime Value
          </p>
          <p
            className="mt-2 text-2xl font-extrabold text-orange"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            ₹4,250
          </p>
          <p className="mt-1 text-[11px] text-cream-dim">Per active user</p>
        </div>
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
            Churn Risk
          </p>
          <p
            className="mt-2 text-2xl font-extrabold text-amber-400"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            340
          </p>
          <p className="mt-1 text-[11px] text-cream-dim">No visits in 60 days</p>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Player Directory</p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by name or phone…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
                🔍
              </span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none focus:border-orange/50"
            >
              <option>All statuses</option>
              <option>Active</option>
              <option>VIP</option>
              <option>At Risk</option>
              <option>Churned</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["CUSTOMER", "CONTACT", "LTV (SPEND)", "LAST VISIT", "STATUS", ""].map((h) => (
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
              {filtered.map((c) => (
                <tr key={c.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-cream">{c.name}</span>
                      <span className="text-[11px] font-mono text-cream-dim mt-0.5">{c.id}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col">
                      <span className="text-cream">{c.phone}</span>
                      <span className="text-[11px] text-cream-dim mt-0.5">{c.email}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-bold text-orange">{fmt(c.totalSpend)}</td>
                  <td className="px-5 py-4 text-cream-dim">{c.lastVisit}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[c.status]}`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => setProfileId(c.id)}
                      className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream"
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AddCustomerDrawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreate={(draft) => {
          const created: Customer = { ...draft, id: nextCustomerId(customers) };
          setCustomers((prev) => [created, ...prev]);
          setAddOpen(false);
          setToast(`${created.name} added`);
        }}
      />

      <CustomerProfileDrawer customer={selected} onClose={() => setProfileId(null)} />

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
