"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuthOptional } from "@/components/AuthProvider";
import { PACEE_EASE, PACEE_SPRING } from "@/components/MotionPrimitives";
import { mobileNavLinks, navLinks } from "@/data/nav";
import { logout } from "@/lib/auth";
import { profileFirstName, profileInitials } from "@/lib/profile";
import NotificationBell from "@/components/NotificationBell";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuthOptional();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const signedIn = Boolean(auth?.user && auth?.token);
  const chipName = auth?.profile ? profileFirstName(auth.profile) : "";
  const chipInitials = auth?.profile ? profileInitials(auth.profile) : "";
  const chipPhoto = auth?.profile?.profilePhotoUrl || auth?.profile?.photoURL || "";
  const isLandingPage = pathname === "/";

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      mobileToggleRef.current?.focus();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  async function onLogout() {
    setSigningOut(true);
    try {
      await logout();
      router.replace("/signin");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className={`header${isLandingPage ? " landing-header" : ""}`}>
      <div className="container nav">
        <Link className="brand" href="/">
          <img src="/assets/pacee-mark.png" alt="PACEE" />
          <span>PACEE</span>
        </Link>
        <nav className="nav-links">
          {navLinks.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? "is-active" : undefined}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
                {active ? (
                  <motion.span
                    layoutId="desktop-nav-bar"
                    className="nav-active-bar"
                    transition={PACEE_SPRING}
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="nav-actions">
          {signedIn ? (
            <>
              <NotificationBell />
              <Link className="account-chip" href="/profile" title="My profile">
                <span className="account-avatar">{chipPhoto ? <img src={chipPhoto} alt="" /> : chipInitials}</span>
                <span>{chipName || "Profile"}</span>
              </Link>
              <button type="button" className="btn btn-ghost account-logout" onClick={() => void onLogout()} disabled={signingOut}>
                {signingOut ? "Logging out…" : "Log out"}
              </button>
            </>
          ) : (
            <>
              <Link className="btn btn-ghost" href="/signin">
                Sign in
              </Link>
              <Link className="btn btn-dark" href="/signin?tab=signup">
                Sign up
              </Link>
            </>
          )}
          <button
            ref={mobileToggleRef}
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-site-menu"
            className="mobile-toggle"
            onClick={() => setOpen((value) => !value)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              {open ? (
                <path d="m6 6 12 12M18 6 6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.nav
            id="mobile-site-menu"
            className="mobile-menu"
            aria-label="Mobile navigation"
            style={{ display: "block", overflow: "hidden" }}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: PACEE_EASE }}
          >
            <div className="container" style={{ padding: "14px 0 20px", display: "grid", gap: 12, fontWeight: 800 }}>
              {mobileNavLinks.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
                  {link.label}
                </Link>
              ))}
              {signedIn ? (
                <>
                  <button
                    type="button"
                    className="btn btn-ghost account-logout"
                    onClick={() => {
                      setOpen(false);
                      void onLogout();
                    }}
                    disabled={signingOut}
                  >
                    Log out
                  </button>
                  <Link href="/notifications" onClick={() => setOpen(false)}>Notifications</Link>
                  <Link href="/profile" onClick={() => setOpen(false)}>Profile</Link>
                </>
              ) : (
                <>
                  <Link href="/signin" onClick={() => setOpen(false)}>
                    Sign in
                  </Link>
                  <Link href="/signin?tab=signup" onClick={() => setOpen(false)}>
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
