"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPERATE_NAV } from "./nav";

function isActive(pathname: string, href: string) {
  if (href === "/operate") {
    return pathname === "/operate";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function OperateSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-dark">
      {/* Brand */}
      <div className="border-b border-border px-5 py-5">
        <p className="font-[family-name:var(--font-syne)] text-xl font-extrabold tracking-tight text-cream">
          Venue<span className="text-orange">OS</span>
        </p>
        <p className="mt-0.5 text-xs font-semibold uppercase tracking-widest text-orange/70">
          PACEE · Operate
        </p>
      </div>

      {/* Nav items */}
      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Operate navigation">
        {OPERATE_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-orange-dim text-orange"
                  : "text-cream-dim hover:bg-dark2 hover:text-cream",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer / sign out */}
      <div className="border-t border-border p-3">
        <Link
          href="/login"
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-cream-dim transition-colors hover:bg-dark2 hover:text-cream"
        >
          <svg
            className="h-4 w-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.25 9V5.25A2.25 2.25 0 0 1 10.5 3h6a2.25 2.25 0 0 1 2.25 2.25v13.5A2.25 2.25 0 0 1 16.5 21h-6a2.25 2.25 0 0 1-2.25-2.25V15M12 9l3 3m0 0-3 3m3-3H2.25"
            />
          </svg>
          Sign out
        </Link>
      </div>
    </aside>
  );
}
