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
      <div className="border-b border-border px-5 py-6">
        <p className="font-[family-name:var(--font-syne)] text-xl font-extrabold tracking-tight text-cream">
          Venue<span className="text-orange">OS</span>
        </p>
        <p className="mt-1 text-xs font-medium tracking-wide text-cream-dim uppercase">Operate</p>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Operate">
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
    </aside>
  );
}
