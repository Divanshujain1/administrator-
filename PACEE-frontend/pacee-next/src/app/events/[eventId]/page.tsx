import type { Metadata } from "next";
import EventDetailClient from "./EventDetailClient";

export const metadata: Metadata = {
  title: "Event details — PACEE",
  description: "View PACEE event details, capacity, fees, and registration options.",
};

type EventDetailPageProps = {
  params: Promise<{
    eventId: string;
  }>;
};

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { eventId } = await params;
  return <EventDetailClient eventId={eventId} />;
}
