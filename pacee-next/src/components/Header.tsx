"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthOptional } from "@/components/AuthProvider";
import { mobileNavLinks, navLinks } from "@/data/nav";
import { logout } from "@/lib/auth";
import { profileFirstName, profileInitials } from "@/lib/profile";

function ctaFor(path: string) {
  if (path === "/") return { href: "#download", label: "Get PACEE", withArrow: true };
  if (path === "/business") return { href: "#contact", label: "Get in touch ↗", withArrow: false };
  if (path === "/padel-mixer") return { href: "#register", label: "Register", withArrow: false };
  return { href: "/#download", label: "Get PACEE ↗", withArrow: false };
}

const profileMobileLinks = [
  { href: "/play", label: "Play" },
  { href: "/discover", label: "People" },
  { href: "/play-calls", label: "Play Calls" },
  { href: "/communities", label: "Community" },
  { href: "/events", label: "Events" },
  { href: "/my-activity", label: "My Activity" },
] as const;

function isProductPath(path: string) {
  return (
    path === "/profile" ||
    path === "/my-activity" ||
    path === "/discover" ||
    path === "/play-calls" ||
    path.startsWith("/user/")
  );
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuthOptional();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const cta = ctaFor(pathname);
  const isProduct = isProductPath(pathname);
  const signedIn = Boolean(auth?.user && auth?.token);
  const menuLinks = isProduct && signedIn ? profileMobileLinks : mobileNavLinks;
  const chipName = auth?.profile ? profileFirstName(auth.profile) : "";
  const chipInitials = auth?.profile ? profileInitials(auth.profile) : "";
  const chipPhoto = auth?.profile?.profilePhotoUrl || auth?.profile?.photoURL || "";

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
    <header className="header">
      <div className="container nav">
        <Link className="brand" href="/">
          <img src="/assets/pacee-mark.png" alt="PACEE" />
          <span>PACEE</span>
        </Link>
        <nav className="nav-links">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions">
          {isProduct && signedIn ? (
            <>
              <Link className="btn btn-ghost" href="/discover">
                People
              </Link>
              <Link className="btn btn-ghost" href="/play-calls">
                Play Calls
              </Link>
              <Link className="btn btn-ghost" href="/my-activity">
                My Activity
              </Link>
              <Link className="account-chip" href="/profile">
                <span className="account-avatar">{chipPhoto ? <img src={chipPhoto} alt="" /> : chipInitials}</span>
                <span>{chipName}</span>
              </Link>
              <button type="button" className="account-logout" onClick={() => void onLogout()} disabled={signingOut}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link className="btn btn-ghost" href="/about">
                About
              </Link>
              {isProduct ? (
                <Link className="btn btn-dark" href="/signin">
                  Sign in
                </Link>
              ) : cta.href.startsWith("#") ? (
                <a className="btn btn-dark" href={cta.href}>
                  {cta.label}
                  {cta.withArrow ? <span className="arrow">↗</span> : null}
                </a>
              ) : (
                <Link className="btn btn-dark" href={cta.href}>
                  {cta.label}
                </Link>
              )}
            </>
          )}
          <button aria-label="Open menu" className="mobile-toggle" onClick={() => setOpen((value) => !value)}>
            ☰
          </button>
        </div>
      </div>
      <div className="mobile-menu" style={{ display: open ? "block" : "none" }}>
        <div className="container" style={{ padding: "14px 0 20px", display: "grid", gap: 12, fontWeight: 800 }}>
          {menuLinks.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
