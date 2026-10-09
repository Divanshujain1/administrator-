import type { Metadata } from "next";
import EventsClient from "./EventsClient";

export const metadata: Metadata = {
  title: "Events — PACEE",
  description:
    "Discover PACEE organised matches, community tournaments, open days, city challenges, corporate leagues, and coaching sessions.",
};

export default function EventsPage() {
  return <EventsClient />;
}
