import type { Metadata } from "next";
import "@/styles/people.css";

export const metadata: Metadata = {
  title: "People — PACEE",
  description: "Discover players near you and send Play Calls on PACEE.",
};

export default function DiscoverLayout({ children }: { children: React.ReactNode }) {
  return children;
}
