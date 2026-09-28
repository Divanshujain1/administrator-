"use client";

import dynamic from "next/dynamic";

const HomeMap = dynamic(() => import("@/components/HomeMap"), { ssr: false });

export default function HomeMapClient() {
  return <HomeMap />;
}
