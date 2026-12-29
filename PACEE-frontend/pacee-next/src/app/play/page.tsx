import type { Metadata } from "next";
import PlayClient from "./PlayClient";

export const metadata: Metadata = {
  title: "Play — PACEE",
  description: "Find games and players nearby.",
};

export default function PlayPage() {
  return <PlayClient />;
}