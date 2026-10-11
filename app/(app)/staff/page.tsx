"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import InviteStaffDrawer from "@/components/staff/InviteStaffDrawer";
import StaffPermissionsDrawer from "@/components/staff/StaffPermissionsDrawer";
import { fetchStaff, createStaff, removeStaff } from "@/lib/api";
import { defaultPermissionsForRole } from "@/components/staff/mockData";

// Local-only status mapping (backend returns text role)
const STATUS_STYLES: Record<string, string> = {
  Active:        "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "On shift":    "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "Off duty":    "bg-border text-cream-dim border border-border",
  Inactive:      "bg-red-500/15 text-red-400 border border-red-500/30",
  Invited:       "bg-orange/15 text-orange border border-orange/30",
};

const ROLE_COLORS: Record<string, string> = {
  "Organisation Owner": "text-orange",
  "Venue Manager":      "text-amber-400",
  Receptionist:         "text-blue-400",
  "Maintenance Staff":  "text-purple-400",
  Security:             "text-teal-400",
  Coach:                "text-emerald-400",
  manager:              "text-amber-400",
  staff:                "text-blue-400",
  owner:                "text-orange",
};

const STAFF_STATUSES = ["Active", "On shift", "Off duty", "Inactive", "Invited"];

interface StaffMember {
  id: string | number;
  name: string;
  role: string;
  phone?: string;
  email?: string;
  status: string;
  avatar?: string;
  access?: string;
  shift?: string;
  permissions?: string[] | Record<string, boolean>;
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

export default function StaffPage() {
  const { selectedVenueId, selectedVenue } = useVenue();
  const [staff, setStaff]           = useState<StaffMember[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [permissionsId, setPermissionsId] = useState<string | null>(null);
  const [toast, setToast]           = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchStaff();
      const members = ((data.staff as StaffMember[]) ?? []).map((s) => ({
        ...s,
        id:     String(s.id),
        avatar: initials(s.name),
        status: s.status ?? "Active",
        access: "This venue",
        shift:  "—",
        permissions: Array.isArray(s.permissions)
          ? s.permissions
          : defaultPermissionsForRole(s.role),
      }));
      setStaff(members);
    } catch {
      setStaff([]);
    } finally {
      setLoading(false);
    }
  }, [selectedVenueId]);

  useEffect(() => { load(); }, [load]);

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
          (s.phone ?? "").toLowerCase().includes(q);
        const matchesStatus = statusFilter === "all" || s.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [search, staff, statusFilter],
  );

  const selectedPermissions = permissionsId
    ? staff.find((s) => String(s.id) === String(permissionsId)) ?? null
    : null;

  const onShift = staff.filter((s) => s.status === "On shift" || s.status === "Active").length;
  const offDuty = staff.filter((s) => s.status === "Off duty");

  const stats = [
    { label: "Total Staff",       value: String(staff.length), sub: `At ${selectedVenue?.name ?? "venue"}`, color: "text-cream" },
    { label: "Currently Active",  value: String(onShift),      sub: "Active/On shift",                      color: "text-blue-400" },
    { label: "Off Today",         value: String(offDuty.length), sub: offDuty[0]?.name ?? "None",          color: "text-cream-dim" },
    { label: "Open Roles",        value: "—",                  sub: "Managed via invite",                   color: "text-amber-400" },
  ];

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
            Staff &amp; Permissions
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Control branch access, financial visibility, limits, shifts and accountability.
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

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-dark p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">{s.label}</p>
            <p className={`mt-2 text-3xl font-extrabold ${s.color}`} style={{ fontFamily: "var(--font-syne)" }}>
              {s.value}
            </p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border px-5 py-4 gap-3">
          <p className="text-sm font-bold text-cream">All Team Members</p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
            <div className="relative flex-1 sm:flex-initial">
              <input
                type="text"
                placeholder="Search staff…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50 transition-colors"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none cursor-pointer"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              {STAFF_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-border/60">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-center justify-between px-5 py-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-border/60" />
                  <div className="h-4 w-32 rounded bg-border/60" />
                </div>
                <div className="h-4 w-24 rounded bg-border/40 hidden sm:block" />
                <div className="h-4 w-16 rounded bg-border/40" />
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="border-b border-border">
                  {["STAFF", "ROLE", "VENUE ACCESS", "PHONE", "STATUS", ""].map((h) => (
                    <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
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
                    <td className={`px-5 py-4 font-semibold text-sm ${ROLE_COLORS[s.role] ?? "text-cream-dim"}`}>
                      {s.role}
                    </td>
                    <td className="px-5 py-4 text-cream-dim text-xs">{s.access}</td>
                    <td className="px-5 py-4 text-cream-dim text-xs">{s.phone ?? "—"}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[s.status] ?? ""}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPermissionsId(String(s.id))}
                        className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream cursor-pointer"
                      >
                        Permissions
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Remove ${s.name}?`)) return;
                          const prevStaff = [...staff];
                          setStaff((prev) => prev.filter((item) => String(item.id) !== String(s.id)));
                          setToast(`${s.name} removed`);
                          try {
                            await removeStaff(s.id);
                          } catch (e: unknown) {
                            setStaff(prevStaff);
                            setToast(e instanceof Error ? e.message : "Failed to remove staff");
                          }
                        }}
                        className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-red-400 transition-all hover:border-red-400/40 cursor-pointer"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-cream-dim">
                      No staff members found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-border px-5 py-3">
          <p className="text-xs text-cream-dim">
            Showing {filtered.length} of {staff.length} staff members
          </p>
        </div>
      </div>

      <InviteStaffDrawer
        open={inviteOpen}
        venueAccess={selectedVenue?.name ?? ""}
        onClose={() => setInviteOpen(false)}
        onCreate={async (draft: { name: string; role: string; phone?: string; email?: string }) => {
          try {
            const res = (await createStaff({ name: draft.name, role: draft.role, phone: draft.phone, email: draft.email })) as any;
            setInviteOpen(false);
            setToast(`${draft.name} added`);
            if (res?.staff?.id) {
              const newMember: StaffMember = {
                id: String(res.staff.id),
                name: res.staff.name || draft.name,
                role: res.staff.role || draft.role,
                phone: res.staff.phone || draft.phone,
                email: res.staff.email || draft.email,
                status: "Active",
                avatar: initials(draft.name),
                access: "This venue",
                shift: "—",
                permissions: defaultPermissionsForRole(draft.role),
              };
              setStaff((prev) => [newMember, ...prev]);
            } else {
              load();
            }
          } catch (e: unknown) {
            setToast(e instanceof Error ? e.message : "Failed to add staff");
          }
        }}
      />

      <StaffPermissionsDrawer
        staff={selectedPermissions as never}
        onClose={() => setPermissionsId(null)}
        onSave={(id: string, permissions: string[]) => {
          setStaff((prev) =>
            prev.map((s) => (String(s.id) === String(id) ? { ...s, permissions } : s))
          );
          setPermissionsId(null);
          setToast("Permissions updated (local only)");
        }}
      />

      {toast ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-[100] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
