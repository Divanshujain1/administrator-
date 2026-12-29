/** Single site nav — same links on every page (signed in or out). */
export const navLinks = [
  { href: "/play", label: "Play" },
  { href: "/discover", label: "People" },
  { href: "/play-calls", label: "Play Calls" },
  { href: "/chat", label: "Chat" },
  { href: "/communities", label: "Community" },
  { href: "/venues", label: "Venues" },
  { href: "/events", label: "Events" },
  { href: "/business", label: "For Business" },
] as const;

/** @deprecated Use navLinks — kept as alias so older imports keep working. */
export const productNavLinks = navLinks;

export const mobileNavLinks = [
  ...navLinks,
  { href: "/about", label: "About" },
] as const;