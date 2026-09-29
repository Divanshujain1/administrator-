"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import InviteStaffDrawer from "@/components/staff/InviteStaffDrawer";
import StaffPermissionsDrawer from "@/components/staff/StaffPermissionsDrawer";
import {
  STAFF_STATUSES,
  getStaffData,
  nextStaffId,
  type StaffMember,
} from "@/components/staff/mockData";

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "On shift": "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "Off duty": "bg-border text-cream-dim border border-border",
  Inactive: "bg-red-500/15 text-red-400 border border-red-500/30",
  Invited: "bg-orange/15 text-orange border border-orange/30",
};

const ROLE_COLORS: Record<string, string> = {
  "Organisation Owner": "text-orange",
  "Venue Manager": "text-amber-400",
  Receptionist: "text-blue-400",
  "Maintenance Staff": "text-purple-400",
  Security: "text-teal-400",
  Coach: "text-emerald-400",
};

export default function StaffPage() {
  const { selectedVenueId, selectedVenue } = useVenue();
  const [staff, setStaff] = useState<StaffMember[]>(() => getStaffData(selectedVenueId));
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [permissionsId, setPermissionsId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setStaff(getStaffData(selectedVenueId));
    setSearch("");
    setStatusFilter("all");
    setInviteOpen(false);
    setPermissionsId(null);
    setToast(null);
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(
    () =>
      staff.filter((s) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.role.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "all" || s.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [search, staff, statusFilter],
  );

  const selectedPermissions = permissionsId
    ? staff.find((s) => s.id === permissionsId) ?? null
    : null;

  const onShift = staff.filter((s) => s.status === "On shift").length;
  const offDuty = staff.filter((s) => s.status === "Off duty");

  const stats = [
    {
      label: "Total Staff",
      value: String(staff.length),
      sub: `At ${selectedVenue.name}`,
      color: "text-cream",
    },
    {
      label: "Currently On Shift",
      value: String(onShift),
      sub: "Live now",
      color: "text-blue-400",
    },
    {
      label: "Off Today",
      value: String(offDuty.length),
      sub: offDuty[0]?.name ?? "None",
      color: "text-cream-dim",
    },
    {
      label: "Open Roles",
      value: "2",
      sub: "Cashier + Coach",
      color: "text-amber-400",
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
            Staff &amp; Permissions
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Control branch access, financial visibility, limits, shifts and
            accountability.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
        >
          + Invite Staff
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
              {s.label}
            </p>
            <p
              className={`mt-2 text-3xl font-extrabold ${s.color}`}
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
          <p className="text-sm font-bold text-cream">All Team Members</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search staff…"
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
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              {STAFF_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["STAFF", "ROLE", "VENUE ACCESS", "SHIFT", "PHONE", "STATUS", ""].map((h) => (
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
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange/20 text-xs font-bold text-orange">
                        {s.avatar}
                      </div>
                      <span className="font-bold text-cream">{s.name}</span>
                    </div>
                  </td>
                  <td
                    className={`px-5 py-4 font-semibold text-sm ${ROLE_COLORS[s.role] ?? "text-cream-dim"}`}
                  >
                    {s.role}
                  </td>
                  <td className="px-5 py-4 text-cream-dim text-xs">{s.access}</td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">{s.shift}</td>
                  <td className="px-5 py-4 text-cream-dim text-xs">{s.phone}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[s.status]}`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => setPermissionsId(s.id)}
                      className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream"
                    >
                      Permissions
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3">
          <p className="text-xs text-cream-dim">
            Showing {filtered.length} of {staff.length} staff members
          </p>
        </div>
      </div>

      <InviteStaffDrawer
        open={inviteOpen}
        venueAccess={selectedVenue.name}
        onClose={() => setInviteOpen(false)}
        onCreate={(draft) => {
          const created: StaffMember = { ...draft, id: nextStaffId(staff) };
          setStaff((prev) => [created, ...prev]);
          setInviteOpen(false);
          setToast(`${created.name} invited`);
        }}
      />

      <StaffPermissionsDrawer
        staff={selectedPermissions}
        onClose={() => setPermissionsId(null)}
        onSave={(id, permissions) => {
          setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, permissions } : s)));
          setPermissionsId(null);
          setToast("Permissions updated");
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
