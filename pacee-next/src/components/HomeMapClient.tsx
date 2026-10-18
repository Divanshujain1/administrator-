"use client";

import dynamic from "next/dynamic";
import type { CityAreaPulse } from "@/lib/cityPulse";

const HomeMap = dynamic(() => import("@/components/HomeMap"), { ssr: false });

type Props = {
  areas: CityAreaPulse[];
  activeId: string;
  onSelect: (id: string) => void;
};

export default function HomeMapClient({ areas, activeId, onSelect }: Props) {
  return <HomeMap areas={areas} activeId={activeId} onSelect={onSelect} />;
}
