"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { customerNameOptions, getCustomersData } from "@/components/customers/mockData";
import ManageMembershipDrawer from "@/components/memberships/ManageMembershipDrawer";
import SellMembershipDrawer from "@/components/memberships/SellMembershipDrawer";
import {
  getMembershipsData,
  nextMembershipId,
  type Membership,
} from "@/components/memberships/mockData";
import {
  fetchMemberships,
  assignMembership,
  cancelMembership,
  renewMembership,
} from "@/lib/api";

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "Expiring soon": "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  Expired: "bg-red-500/15 text-red-400 border border-red-500/30",
};

export default function MembershipsPage() {
  const { selectedVenueId } = useVenue();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [customers] = useState(() => customerNameOptions(getCustomersData()));
  const [search, setSearch] = useState("");
  const [sellOpen, setSellOpen] = useState(false);
  const [manageId, setManageId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchMemberships()
      .then((res) => {
        if (!active) return;
        if (res?.memberships && Array.isArray(res.memberships)) {
          const seen = new Set<string>();
          const dbItems: Membership[] = [];
          for (const m of res.memberships as any[]) {
            const sid = String(m.id);
            if (seen.has(sid)) continue;
            seen.add(sid);
            dbItems.push({
              id: sid,
              customer: m.customerName || "Member",
              plan: m.planName || "Annual Membership",
              status: m.displayStatus === "expiring_soon" ? "Expiring soon" : m.status === "active" ? "Active" : "Expired",
              startDate: m.startDate ? String(m.startDate).split("T")[0] : "2026-01-01",
              expires: m.endDate ? String(m.endDate).split("T")[0] : "2027-01-01",
              usage: "Active",
            });
          }
          setMemberships(dbItems);
        } else {
          setMemberships([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load memberships from Neon DB:", err);
        if (active) setMemberships([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    setSearch("");
    setSellOpen(false);
    setManageId(null);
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
      memberships.filter(
        (m) =>
          m.customer.toLowerCase().includes(search.toLowerCase()) ||
          m.plan.toLowerCase().includes(search.toLowerCase()),
      ),
    [memberships, search],
  );

  const selected = manageId ? memberships.find((m) => m.id === manageId) ?? null : null;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Memberships
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Passbooks, usage limits, renewals and retention.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSellOpen(true)}
          className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start"
        >
          + Sell Membership
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
            Active Members
          </p>
          <p
            className="mt-2 text-2xl font-extrabold text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            425
          </p>
        </div>
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
            Expiring Next 30 Days
          </p>
          <p
            className="mt-2 text-2xl font-extrabold text-amber-400"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            42
          </p>
        </div>
        <div className="rounded-lg border border-border bg-dark p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
            Monthly Recurring Rev
          </p>
          <p
            className="mt-2 text-2xl font-extrabold text-orange"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            ₹1,25,000
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">Issued Passbooks</p>
          <div className="relative">
            <input
              type="text"
              placeholder="Search members…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
            />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
              🔍
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["ID", "MEMBER", "PLAN", "USAGE", "EXPIRES", "STATUS", ""].map((h) => (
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
                    Loading memberships from Neon DB...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-cream-dim">
                    No memberships found in Neon DB. Click <span className="text-orange font-semibold">+ Issue Membership</span> to add one.
                  </td>
                </tr>
              ) : (
                filtered.map((m, idx) => (
                  <tr key={`${m.id}-${idx}`} className="border-b border-border transition-colors hover:bg-dark2">
                    <td className="px-5 py-4 font-mono text-xs text-orange">
                      {m.id.length > 8 ? `#${m.id.slice(0, 8)}` : m.id}
                    </td>
                    <td className="px-5 py-4 font-bold text-cream">{m.customer}</td>
                    <td className="px-5 py-4 text-cream-dim">{m.plan}</td>
                    <td className="px-5 py-4 text-cream-dim">{m.usage}</td>
                    <td className="px-5 py-4 font-mono text-xs text-cream-dim">{m.expires}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[m.status] || "bg-border text-cream-dim"}`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setManageId(m.id)}
                        className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <SellMembershipDrawer
        open={sellOpen}
        customers={customers}
        onClose={() => setSellOpen(false)}
        onCreate={async (draft) => {
          try {
            const res = await assignMembership({
              planName: draft.plan,
              customerName: draft.customer,
              startDate: draft.startDate || new Date().toISOString().slice(0, 10),
              endDate: draft.expires,
            });
            const realId = (res && (res as any).membership?.id)
              ? String((res as any).membership.id)
              : `MEM-${Date.now().toString().slice(-4)}`;
            const newMem: Membership = {
              id: realId,
              ...draft,
            };
            setMemberships((prev) => {
              const withoutDup = prev.filter((m) => m.id !== realId);
              return [newMem, ...withoutDup];
            });
            setToast(`Membership issued to ${draft.customer} and saved to Neon DB`);
          } catch (err: any) {
            console.error("Could not save membership to Neon DB:", err);
            setToast(`Error saving membership: ${err?.message || "Failed"}`);
          } finally {
            setSellOpen(false);
          }
        }}
      />

      <ManageMembershipDrawer
        membership={selected}
        onClose={() => setManageId(null)}
        onSave={async (id, patch) => {
          setMemberships((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
          setManageId(null);
          setToast(`${id} updated`);

          try {
            if (patch.status === "Expired") {
              await cancelMembership(id);
            } else if (patch.expires) {
              await renewMembership(id);
            }
          } catch (err) {
            console.warn("Could not update membership on Neon DB:", err);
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
