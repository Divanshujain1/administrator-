import type { Metadata } from "next";
import VenueDetailClient from "./VenueDetailClient";

export const metadata: Metadata = {
  title: "Venue details | PACEE",
  description: "Explore venue facilities, sports, pricing, and available slots on PACEE.",
};

type VenueDetailPageProps = {
  params: Promise<{ venueId: string }>;
};

export default async function VenueDetailPage({ params }: VenueDetailPageProps) {
  const { venueId } = await params;
  return <VenueDetailClient key={venueId} venueId={venueId} />;
}
