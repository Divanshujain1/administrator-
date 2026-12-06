"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthOptional } from "@/components/AuthProvider";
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
  const signedIn = Boolean(auth?.user && auth?.token);
  const chipName = auth?.profile ? profileFirstName(auth.profile) : "";
  const chipInitials = auth?.profile ? profileInitials(auth.profile) : "";
  const chipPhoto = auth?.profile?.profilePhotoUrl || auth?.profile?.photoURL || "";
  const isLandingPage = pathname === "/";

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
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "is-active" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions">
          {signedIn ? (
            <>
              <button type="button" className="btn btn-ghost account-logout" onClick={() => void onLogout()} disabled={signingOut}>
                Log out
              </button>
              <NotificationBell />
              <Link className="account-chip" href="/profile">
                <span className="account-avatar">{chipPhoto ? <img src={chipPhoto} alt="" /> : chipInitials}</span>
                <span>{chipName}</span>
              </Link>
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
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-site-menu"
            className="mobile-toggle"
            onClick={() => setOpen((value) => !value)}
          >
            ☰
          </button>
        </div>
      </div>
      <nav id="mobile-site-menu" className="mobile-menu" aria-label="Mobile navigation" style={{ display: open ? "block" : "none" }}>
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
      </nav>
    </header>
  );
}
