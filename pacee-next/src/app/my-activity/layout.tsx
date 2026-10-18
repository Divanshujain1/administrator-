import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Profile | PACEE",
  description: "Your PACEE profile, matches, events, and bookings.",
};

export default function MyActivityLayout({ children }: { children: ReactNode }) {
  return children;
}
