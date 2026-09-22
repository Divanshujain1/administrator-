import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PACEE VenueOS — The Operating System for Sports Venues",
  description:
    "Never Play Alone Again. The complete operating system for sports venues — manage bookings, facilities, calendars, memberships, events, payments, and open matches in one dashboard.",
};

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      data-theme-lock="dark"
      className="min-h-screen bg-black text-cream selection:bg-orange selection:text-ink"
    >
      {children}
    </div>
  );
}
