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
  return <div className="min-h-screen bg-black text-[#f0ece4] selection:bg-[#ff4500] selection:text-white">{children}</div>;
}
