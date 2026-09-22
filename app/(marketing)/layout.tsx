import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "VenueOS — The Operating System for Sports Venues & Arenas",
  description:
    "Never Play Alone Again. The complete operating system for sports venues — manage bookings, facilities, calendars, memberships, events, payments, and open matches in one unified dashboard.",
};

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-black text-cream selection:bg-orange selection:text-ink transition-colors duration-200">
      {children}
    </div>
  );
}
