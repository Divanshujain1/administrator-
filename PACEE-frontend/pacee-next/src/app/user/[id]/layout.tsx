import type { Metadata } from "next";
import "@/styles/people.css";

export const metadata: Metadata = {
  title: "Player — PACEE",
  description: "Public player profile on PACEE.",
};

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return children;
}
