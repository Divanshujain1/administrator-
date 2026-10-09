export const navLinks = [
  { href: "/play", label: "Play" },
  { href: "/discover", label: "People" },
  { href: "/communities", label: "Community" },
  { href: "/events", label: "Events" },
  { href: "/business", label: "For Business" },
] as const;

export const mobileNavLinks = [...navLinks, { href: "/about", label: "About" }] as const;
