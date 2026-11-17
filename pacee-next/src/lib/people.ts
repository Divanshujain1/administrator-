import { api } from "@/lib/api";
import type { Connection } from "@/lib/profile";

export type DiscoverPlayer = {
  id: string;
  photoURL?: string | null;
  displayName: string;
  firstName?: string | null;
  age: number | null;
  city: string | null;
  distance: number | null;
  sharedSports: number;
  sports: string[];
  bio: string;
  reliabilityScore: number | null;
  respectScore: number | null;
  matchesPlayed: number | null;
  skillLevel: string;
};

export function rankDiscoverPlayersByDistance<T extends { distance: number | null }>(
  players: T[],
  nearby: boolean,
): T[] {
  if (!nearby) return players;
  return [...players].sort((left, right) => {
    if (left.distance == null) return right.distance == null ? 0 : 1;
    if (right.distance == null) return -1;
    return left.distance - right.distance;
  });
}

export type PublicProfile = {
  id: string;
  joinedAt: string | null;
  displayName: string;
  photoURL: string | null;
  age: number | null;
  city: string;
  bio: string;
  skillLevel: string;
  verified: boolean;
  reliabilityScore: number;
  respectScore: number;
  matchesPlayed: number;
  mutualConnectionsCount: number | null;
  sports: string[];
  contextSportSkill: { sportName: string; skillLevel: string } | null;
};

export type PlayCallPerson = {
  id: string;
  displayName: string;
  photoURL?: string | null;
  age?: number | null;
  city?: string;
  sports?: string[];
  verified?: boolean;
};

export type PlayCall = {
  id: string;
  direction: "incoming" | "outgoing";
  sport: { id: number; name: string };
  format: string | null;
  contextNote: string | null;
  status: string;
  createdAt: string;
  expiresAt: string | null;
  acceptedAt: string | null;
  declinedAt: string | null;
  withdrawnAt: string | null;
  conversationId: string | null;
  matchId: string | null;
  sender?: PlayCallPerson;
  recipient?: PlayCallPerson;
};

export type BlockStatus = {
  blockedByMe: boolean;
  blockedMe: boolean;
};

export type ReportReason =
  | "harassment"
  | "spam"
  | "inappropriate_behavior"
  | "impersonation"
  | "scam"
  | "other";

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "harassment", label: "Harassment" },
  { value: "spam", label: "Spam" },
  { value: "inappropriate_behavior", label: "Inappropriate behavior" },
  { value: "impersonation", label: "Impersonation" },
  { value: "scam", label: "Scam" },
  { value: "other", label: "Other" },
];

export const SPORT_FORMATS: Record<string, { value: string; label: string }[]> = {
  Badminton: [
    { value: "singles", label: "Singles" },
    { value: "doubles", label: "Doubles" },
  ],
  Tennis: [
    { value: "singles", label: "Singles" },
    { value: "doubles", label: "Doubles" },
  ],
  "Table Tennis": [
    { value: "singles", label: "Singles" },
    { value: "doubles", label: "Doubles" },
  ],
  Football: [{ value: "five_a_side", label: "Five a side" }],
};

export const FORMAT_LABEL: Record<string, string> = {
  singles: "Singles",
  doubles: "Doubles",
  five_a_side: "Five a side",
};

/** First shared sport name, alphabetically — same rule as the app. */
export function sharedSportName(mySports: string[], theirSports: string[]): string | null {
  if (!Array.isArray(mySports) || !Array.isArray(theirSports)) return null;
  const theirs = new Set(theirSports);
  return mySports.filter((name) => theirs.has(name)).sort()[0] ?? null;
}

export function selectedPlayCallSportName(sharedSports: string[], selected: string): string {
  return sharedSports.includes(selected) ? selected : sharedSports[0] || "";
}

export function playCallOther(call: PlayCall): PlayCallPerson | null {
  return call.sender || call.recipient || null;
}

export function initialsFromName(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "?";
}

const AVATAR_GRADIENTS = [
  "linear-gradient(145deg,#7c3aed,#2563eb)",
  "linear-gradient(145deg,#0d9488,#0369a1)",
  "linear-gradient(145deg,#ea580c,#dc2626)",
  "linear-gradient(145deg,#7c3aed,#ec4899)",
  "linear-gradient(145deg,#059669,#0891b2)",
];

export function avatarGradient(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

export function fetchDiscoverPlayers(
  token: string,
  opts?: { city?: string; coords?: { lat: number; lng: number } | null },
) {
  if (opts?.coords) {
    // Round to ~100 m before sending. The backend uses these transient values
    // only to calculate distance and never stores or returns raw coordinates.
    const lat = Math.round(opts.coords.lat * 1000) / 1000;
    const lng = Math.round(opts.coords.lng * 1000) / 1000;
    return api<{ players: DiscoverPlayer[] }>("/api/v1/discover/players/session", {
      method: "POST",
      token,
      body: { city: opts.city?.trim() || null, lat, lng },
    }).then((data) => data.players);
  }
  const params = new URLSearchParams();
  if (opts?.city?.trim()) params.set("city", opts.city.trim());
  const qs = params.toString();
  return api<{ players: DiscoverPlayer[] }>(
    `/api/v1/discover/players${qs ? `?${qs}` : ""}`,
    { token },
  ).then((data) => data.players);
}

export function searchPeople(token: string, q: string) {
  const params = new URLSearchParams();
  params.set("q", q);
  return api<{ players: DiscoverPlayer[] }>(`/api/v1/discover/search?${params.toString()}`, {
    token,
  }).then((data) => data.players);
}

export function swipePass(token: string, swipeeId: string) {
  return api("/api/v1/discover/swipe", {
    method: "POST",
    token,
    body: { swipeeId, direction: "pass" },
  });
}

export function unswipePlayer(token: string, swipeeId: string) {
  return api(`/api/v1/discover/swipe/${swipeeId}`, { method: "DELETE", token });
}

export function fetchPeopleConnections(token: string) {
  return api<{ connections: Connection[] }>("/api/v1/discover/connections", { token }).then(
    (data) => data.connections,
  );
}

export function fetchPublicProfile(token: string, userId: string) {
  return api<{ profile: PublicProfile }>(`/api/v1/profile/${userId}`, { token }).then((data) => data.profile);
}

export function createPlayCall(
  token: string,
  body: { recipientId: string; sportId: number; format?: string; contextNote?: string },
) {
  return api<{ playCall: PlayCall }>("/api/v1/play-calls", { method: "POST", token, body }).then(
    (data) => data.playCall,
  );
}

export function fetchIncomingPlayCalls(token: string) {
  return api<{ playCalls: PlayCall[] }>("/api/v1/play-calls/incoming", { token }).then((data) => data.playCalls);
}

export function fetchOutgoingPlayCalls(token: string) {
  return api<{ playCalls: PlayCall[] }>("/api/v1/play-calls/outgoing", { token }).then((data) => data.playCalls);
}

export function fetchPlayCall(token: string, id: string) {
  return api<{ playCall: PlayCall }>(`/api/v1/play-calls/${id}`, { token }).then((data) => data.playCall);
}

export function createMatchFromPlayCall(
  token: string,
  playCallId: string,
  body: Record<string, unknown>,
) {
  return api<{ match: { id: string } }>(`/api/v1/play-calls/${encodeURIComponent(playCallId)}/create-match`, {
    method: "POST",
    token,
    body,
  });
}

export function acceptPlayCall(token: string, id: string) {
  return api<{ playCall: PlayCall }>(`/api/v1/play-calls/${id}/accept`, { method: "POST", token, body: {} }).then(
    (data) => data.playCall,
  );
}

export function declinePlayCall(token: string, id: string) {
  return api<{ playCall: PlayCall }>(`/api/v1/play-calls/${id}/decline`, { method: "POST", token, body: {} }).then(
    (data) => data.playCall,
  );
}

export function withdrawPlayCall(token: string, id: string) {
  return api<{ playCall: PlayCall }>(`/api/v1/play-calls/${id}`, { method: "DELETE", token }).then(
    (data) => data.playCall,
  );
}

export function linkPlayCallToMatch(token: string, playCallId: string, matchId: string) {
  return api<{ playCall: PlayCall }>(`/api/v1/play-calls/${playCallId}/link-match`, {
    method: "PUT",
    token,
    body: { matchId },
  }).then((data) => data.playCall);
}

export function fetchBlockStatus(token: string, userId: string) {
  return api<BlockStatus>(`/api/v1/users/${userId}/block-status`, { token });
}

export type MyBlock = { userId: string; displayName: string; photoUrl: string | null; blockedAt: string };
export type MyReport = {
  id: string;
  reportedUserId: string;
  reportedDisplayName: string;
  reportedPhotoUrl: string | null;
  reason: ReportReason;
  status: "open" | "resolved";
  createdAt: string;
};

export function fetchMyBlocks(token: string) {
  return api<{ blocks: MyBlock[] }>("/api/v1/users/blocks", { token });
}

export function fetchMyReports(token: string) {
  return api<{ reports: MyReport[] }>("/api/v1/reports/mine", { token });
}

export function blockUser(token: string, userId: string) {
  return api(`/api/v1/users/${userId}/block`, { method: "POST", token, body: {} });
}

export function unblockUser(token: string, userId: string) {
  return api(`/api/v1/users/${userId}/block`, { method: "DELETE", token });
}

export function createReport(
  token: string,
  body: {
    reportedUserId: string;
    reason: ReportReason;
    details?: string;
    contextType?: "profile" | "play_call" | "chat";
    contextId?: string;
  },
) {
  return api("/api/v1/reports", { method: "POST", token, body });
}
