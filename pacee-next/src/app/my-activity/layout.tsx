import type { Metadata } from "next";
import "@/styles/profile.css";

export const metadata: Metadata = {
  title: "My activity — PACEE",
  description: "Your PACEE matches, connections, and bookings.",
};

export default function MyActivityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
