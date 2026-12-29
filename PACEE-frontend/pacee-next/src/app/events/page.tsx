import type { Metadata } from "next";
import EventsClient from "./EventsClient";

export const metadata: Metadata = {
  title: "Events — PACEE",
  description:
    "Discover PACEE events, community mixers, tournaments and upcoming matches.",
};

export default function EventsPage() {
  return <EventsClient />;
}
