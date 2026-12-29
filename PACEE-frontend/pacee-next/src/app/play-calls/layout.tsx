import type { Metadata } from "next";
import "@/styles/people.css";

export const metadata: Metadata = {
  title: "Play Calls — PACEE",
  description: "Incoming and outgoing Play Calls on PACEE.",
};

export default function PlayCallsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
