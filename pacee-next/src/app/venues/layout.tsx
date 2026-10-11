import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Venues | PACEE",
  description: "Find sports venues near you on PACEE.",
};

export default function VenuesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
