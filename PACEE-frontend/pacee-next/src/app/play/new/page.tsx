import PlayClient from "../PlayClient";

type SearchParams = Promise<{ playCallId?: string | string[] }>;

export default async function CreateMatchFromPlayCallPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const value = Array.isArray(params.playCallId) ? params.playCallId[0] : params.playCallId;
  return <PlayClient initialPlayCallId={value} />;
}
