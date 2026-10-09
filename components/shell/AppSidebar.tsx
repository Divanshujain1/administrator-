"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { NAV_GROUPS } from "@/components/navigation/nav";
import { useQuickBooking } from "@/components/bookings/QuickBookingContext";
import { useVenue, type VenueId } from "@/components/operate/VenueContext";
import AddVenueDrawer from "@/components/shell/AddVenueDrawer";
import OperateSelect from "@/components/shell/OperateSelect";
import ThemeToggle from "@/components/shell/ThemeToggle";

const MOCK_GROWTH_CREDITS = 520;

function isActive(pathname: string, href: string) {
  if (href === "/overview") return pathname === "/overview" || pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

type AppSidebarProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

export default function AppSidebar({ collapsed, onToggleCollapsed }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { venues, selectedVenueId, setSelectedVenueId, addVenue } = useVenue();
  const { openQuickBooking } = useQuickBooking();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [addVenueOpen, setAddVenueOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  function onQuickBooking() {
    setMobileOpen(false);
    openQuickBooking();
  }

  function openAddVenue(event?: { preventDefault: () => void; stopPropagation: () => void }) {
    event?.preventDefault();
    event?.stopPropagation();
    setAddVenueOpen(true);
  }

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2800);
  }

  const selectedVenue = venues.find((v) => v.id === selectedVenueId) ?? venues[0];

  const sidebar = (
    <aside
      className={[
        "fixed inset-y-0 left-0 z-[60] flex flex-col overflow-hidden border-r border-border bg-dark text-cream transition-[width,transform] duration-250",
        collapsed ? "w-[72px] min-[901px]:w-[72px]" : "w-[270px]",
        "max-[900px]:w-[270px]",
        "max-[900px]:-translate-x-full",
        mobileOpen ? "max-[900px]:translate-x-0" : "",
      ].join(" ")}
    >
      <div
        className={[
          "shrink-0 space-y-3 pt-5 pb-3",
          collapsed ? "px-2 max-[900px]:px-3.5" : "px-3.5",
        ].join(" ")}
      >
        <div
          className={[
            "flex items-center gap-3",
            collapsed ? "justify-center px-0 max-[900px]:justify-start max-[900px]:px-1" : "px-1",
          ].join(" ")}
        >
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-orange text-sm font-black tracking-tighter text-ink hover-accent-lift max-[900px]:pointer-events-none max-[900px]:cursor-default"
          >
            V
          </button>
          <div
            className={[
              "min-w-0 flex-1",
              collapsed ? "hidden max-[900px]:block" : "block",
            ].join(" ")}
          >
            <p className="truncate text-[15px] font-bold tracking-[0.04em]">VenueOS</p>
            <p className="truncate text-[11px] text-cream-dim">Sports Facility OS</p>
          </div>
        </div>

        <div className={collapsed ? "hidden max-[900px]:block" : "block"}>
          <div className="rounded-xl border border-border bg-dark2 p-2.5">
            <label
              htmlFor="venue-switcher"
              className="mb-1.5 block text-[10px] font-bold tracking-[0.13em] text-cream-dim uppercase"
            >
              Workspace
            </label>
            <OperateSelect
              id="venue-switcher"
              aria-label="Workspace"
              value={selectedVenueId}
              onChange={(id) => setSelectedVenueId(id as VenueId)}
              className="w-full rounded-lg border border-border bg-black px-2.5 py-2 text-sm outline-none focus:border-orange focus:shadow-[0_0_0_3px_var(--orange-dim)]"
              options={venues.map((venue) => ({
                value: venue.id,
                label: venue.name,
              }))}
              footerAction={{
                label: "+ Add another venue",
                onClick: () => openAddVenue(),
              }}
            />
          </div>
        </div>
        {collapsed ? (
          <div className="relative mx-auto hidden h-9 w-9 min-[901px]:block">
            <div
              className="mx-auto hidden h-9 w-9 items-center justify-center rounded-lg border border-border bg-dark2 text-[11px] font-bold text-cream-dim min-[901px]:flex"
              title={selectedVenue?.name}
              aria-label={`Workspace: ${selectedVenue?.name ?? ""}`}
            >
              {(selectedVenue?.name ?? "?").slice(0, 1)}
            </div>
            <button
              type="button"
              aria-label="Add another venue"
              title="Add another venue"
              onClick={openAddVenue}
              className="absolute -right-1.5 -bottom-1.5 z-10 grid h-4 w-4 place-items-center rounded-full border border-border bg-dark text-[11px] leading-none font-bold text-cream-dim hover:border-orange hover:text-cream focus:outline-none focus:shadow-[0_0_0_3px_var(--orange-dim)]"
            >
              +
            </button>
          </div>
        ) : null}
      </div>

      <nav
        className={[
          "sidebar-scroll min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-2",
          collapsed ? "px-1.5 max-[900px]:px-2.5" : "px-2.5",
        ].join(" ")}
        aria-label="VenueOS"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.section} className="space-y-0.5">
            <div
              className={[
                "px-2.5 pb-1 text-[9px] font-medium tracking-[0.16em] text-cream-dim uppercase",
                collapsed ? "hidden max-[900px]:block" : "block",
              ].join(" ")}
            >
              {group.section}
            </div>
            {collapsed ? (
              <div className="mx-auto mb-1 hidden h-px w-6 bg-border min-[901px]:block" aria-hidden />
            ) : null}
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={[
                    "flex w-full items-center rounded-lg text-left text-[13px] transition-colors",
                    collapsed
                      ? "justify-center px-0 py-2.5 max-[900px]:justify-start max-[900px]:gap-2.5 max-[900px]:px-2.5 max-[900px]:py-2"
                      : "gap-2.5 px-2.5 py-2",
                    active
                      ? "bg-orange font-bold text-ink"
                      : "font-medium text-cream-dim hover:bg-dark2 hover:text-cream",
                  ].join(" ")}
                >
                  <span
                    className="inline-flex w-5 shrink-0 items-center justify-center text-[14px] leading-none"
                    aria-hidden
                  >
                    {item.icon}
                  </span>
                  <span
                    className={[
                      "min-w-0 truncate",
                      collapsed ? "hidden max-[900px]:inline" : "inline",
                    ].join(" ")}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div
        className={[
          "shrink-0 space-y-2.5 border-t border-border bg-dark py-3",
          collapsed ? "px-1.5 max-[900px]:px-3.5" : "px-3.5",
        ].join(" ")}
      >
        <ThemeToggle collapsed={collapsed} />

        <div className={collapsed ? "hidden max-[900px]:block" : "block"}>
          <div
            className="rounded-xl border border-orange/35 px-3 py-2.5"
            style={{
              background:
                "linear-gradient(145deg, var(--orange-dim), color-mix(in srgb, var(--cream) 4%, transparent))",
            }}
          >
            <p className="text-xl font-bold leading-none text-cream">{MOCK_GROWTH_CREDITS}</p>
            <p className="mt-1 text-[11px] text-cream-dim">Venue Growth Credits</p>
          </div>
        </div>
        {collapsed ? (
          <div
            className="mx-auto hidden h-9 w-9 flex-col items-center justify-center rounded-lg border border-orange/35 text-[10px] font-bold text-cream min-[901px]:flex"
            title={`${MOCK_GROWTH_CREDITS} Growth Credits`}
            style={{
              background:
                "linear-gradient(145deg, var(--orange-dim), color-mix(in srgb, var(--cream) 4%, transparent))",
            }}
          >
            {MOCK_GROWTH_CREDITS}
          </div>
        ) : null}
        <button
          type="button"
          onClick={onQuickBooking}
          title="Quick booking"
          className={[
            "rounded-lg border border-orange bg-orange font-bold text-ink hover-accent-lift",
            collapsed
              ? "mx-auto flex h-9 w-9 items-center justify-center text-lg max-[900px]:mx-0 max-[900px]:h-auto max-[900px]:w-full max-[900px]:px-3 max-[900px]:py-2.5 max-[900px]:text-sm"
              : "w-full px-3 py-2.5 text-sm",
          ].join(" ")}
        >
          <span className={collapsed ? "min-[901px]:inline max-[900px]:hidden" : "hidden"}>+</span>
          <span className={collapsed ? "hidden max-[900px]:inline" : "inline"}>
            + Quick booking
          </span>
        </button>

        {/* Signed-in User Account & Sign Out */}
        {user ? (
          <div className="pt-1.5 border-t border-border/70">
            {collapsed ? (
              <div className="flex flex-col items-center gap-2">
                <div
                  className="grid h-8 w-8 place-items-center rounded-lg bg-orange/15 border border-orange/30 text-xs font-bold text-orange"
                  title={user.email || "Signed In"}
                >
                  {(user.displayName?.[0] || user.email?.[0] || "U").toUpperCase()}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    router.push("/login");
                  }}
                  title="Sign out"
                  aria-label="Sign out"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-border text-cream-dim hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 transition-colors text-xs"
                >
                  ⏻
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-dark2/80 p-2">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-orange/15 border border-orange/30 text-xs font-bold text-orange">
                  {(user.displayName?.[0] || user.email?.[0] || "U").toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-cream">
                    {user.displayName || user.email?.split("@")[0] || "Venue Owner"}
                  </p>
                  <p className="truncate text-[10px] text-cream-dim">
                    {user.email || "Signed in"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    router.push("/login");
                  }}
                  title="Sign out"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-border text-xs text-cream-dim hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                >
                  ⏻
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </aside>
  );

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-[50] hidden h-10 w-10 items-center justify-center rounded-lg border border-border bg-dark text-lg text-cream max-[900px]:flex"
      >
        ☰
      </button>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-[55] hidden scrim max-[900px]:block"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      {sidebar}

      <AddVenueDrawer
        open={addVenueOpen}
        onClose={() => setAddVenueOpen(false)}
        onCreate={(draft) => {
          addVenue(draft);
          setAddVenueOpen(false);
          showToast("Venue created");
        }}
      />

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg"
        >
          ✓ {toast}
        </div>
      ) : null}
    </>
  );
}
