"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { CityAreaPulse } from "@/lib/cityPulse";

const HomeMap = dynamic(() => import("@/components/HomeMap"), {
  ssr: false,
  loading: () => (
    <div
      className="city-map home-map-placeholder"
      role="img"
      aria-label="Loading city activity map"
      aria-busy="true"
    />
  ),
});

type Props = {
  areas: CityAreaPulse[];
  activeId: string;
  onSelect: (id: string) => void;
};

export default function HomeMapClient({ areas, activeId, onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (typeof IntersectionObserver === "undefined") {
      let active = true;
      queueMicrotask(() => {
        if (active) setShouldLoad(true);
      });
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShouldLoad(true);
        observer.disconnect();
      },
      { rootMargin: "400px 0px" },
    );

    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="home-map-shell">
      {shouldLoad ? (
        <HomeMap areas={areas} activeId={activeId} onSelect={onSelect} />
      ) : (
        <div
          className="city-map home-map-placeholder"
          role="img"
          aria-label="City activity map loads as you scroll"
        />
      )}
    </div>
  );
}
