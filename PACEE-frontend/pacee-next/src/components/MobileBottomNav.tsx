"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PACEE_SPRING } from "@/components/MotionPrimitives";

const MOBILE_TABS = [
  {
    href: "/play",
    label: "Play",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 8.5 16 12l-6.5 3.5V8.5Z" />
      </svg>
    ),
  },
  {
    href: "/discover",
    label: "People",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="9" cy="8" r="3.5" />
        <path d="M3 19c0-3.2 2.7-5 6-5s6 1.8 6 5" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M16.5 14.2c2.2.4 4.5 1.8 4.5 4.8" />
      </svg>
    ),
  },
  {
    href: "/venues",
    label: "Venues",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s7-5.7 7-11.2A7 7 0 0 0 5 9.8C5 15.3 12 21 12 21Z" />
        <circle cx="12" cy="9.8" r="2.4" />
      </svg>
    ),
  },
  {
    href: "/events",
    label: "Events",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M8 3v4M16 3v4M3 10h18" />
      </svg>
    ),
  },
  {
    href: "/chat",
    label: "Chat",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 19l1.2-3.6A7.5 7.5 0 1 1 9.5 18L5 19Z" />
      </svg>
    ),
  },
] as const;

export default function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="mobile-bottom-nav" aria-label="Primary mobile navigation">
      {MOBILE_TABS.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`mobile-bottom-link${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {active ? (
              <motion.span
                layoutId="mobile-bottom-pill"
                className="mobile-bottom-pill"
                transition={PACEE_SPRING}
              />
            ) : null}
            <span className="mobile-bottom-icon">{tab.icon}</span>
            <span className="mobile-bottom-label">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
