import type { Metadata } from "next";
import MatchDetailClient from "./MatchDetailClient";

export const metadata: Metadata = {
  title: "Match Details — PACEE",
  description: "View match details, players, attendance and results.",
};

type MatchDetailPageProps = {
  params: Promise<{
    matchId: string;
  }>;
};

export default async function MatchDetailPage({
  params,
}: MatchDetailPageProps) {
  const { matchId } = await params;

  return <MatchDetailClient matchId={matchId} />;
}