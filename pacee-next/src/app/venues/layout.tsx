import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PACEE Community & Venues",
};

export default function VenuesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
