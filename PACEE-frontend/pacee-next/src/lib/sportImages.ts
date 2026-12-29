const SPORT_IMAGE_MAP: Array<{ pattern: RegExp; src: string }> = [
  { pattern: /badminton|shuttle/i, src: "/assets/sports/badminton.jpg" },
  { pattern: /football|soccer|futsal|turf/i, src: "/assets/sports/football.jpg" },
  { pattern: /cricket/i, src: "/assets/sports/cricket.jpg" },
  { pattern: /padel/i, src: "/assets/sports/padel.jpg" },
  { pattern: /pickleball/i, src: "/assets/sports/pickleball.jpg" },
  { pattern: /table[\s_-]*tennis|ping[\s_-]*pong/i, src: "/assets/sports/table-tennis.jpg" },
  { pattern: /tennis/i, src: "/assets/sports/tennis.jpg" },
  { pattern: /basketball/i, src: "/assets/sports/basketball.jpg" },
  { pattern: /volleyball/i, src: "/assets/sports/volleyball.jpg" },
  { pattern: /swim/i, src: "/assets/sports/swimming.jpg" },
  { pattern: /run|marathon|sprint/i, src: "/assets/sports/running.jpg" },
  { pattern: /cycl|bike|biking/i, src: "/assets/sports/cycling.jpg" },
  { pattern: /trek|hike/i, src: "/assets/sports/trekking.jpg" },
  { pattern: /yoga/i, src: "/assets/sports/yoga.jpg" },
  { pattern: /gym|fitness|crossfit/i, src: "/assets/sports/gym.jpg" },
];

const ROTATION_IMAGES = [
  "/assets/sports/football.jpg",
  "/assets/sports/badminton.jpg",
  "/assets/sports/cricket.jpg",
  "/assets/sports/padel.jpg",
  "/assets/sports/tennis.jpg",
  "/assets/sports/basketball.jpg",
];

/**
 * Returns a real local sport photo path for any venue/event/match card
 * so no card ever renders a blank or black placeholder box.
 */
export function getSportImage(
  sportHint?: string | null,
  titleHint?: string | null,
  fallbackIndex = 0,
): string {
  const combined = `${sportHint ?? ""} ${titleHint ?? ""}`.trim();
  if (combined) {
    const match = SPORT_IMAGE_MAP.find((entry) => entry.pattern.test(combined));
    if (match) return match.src;
  }
  const idx = Math.abs(fallbackIndex) % ROTATION_IMAGES.length;
  return ROTATION_IMAGES[idx];
}
