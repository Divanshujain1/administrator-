import VenueBookingResultClient from "./VenueBookingResultClient";

export default async function VenueBookingResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<{ checkout?: string | string[] }>;
}) {
  const [{ bookingId }, query] = await Promise.all([params, searchParams]);
  return <VenueBookingResultClient bookingId={bookingId} dismissed={query.checkout === "dismissed"} />;
}
