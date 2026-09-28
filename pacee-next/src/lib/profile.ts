import { api } from "@/lib/api";

export type Profile = {
  id: string;
  firebaseUid: string;
  email: string | null;
  phone: string | null;
  displayName: string | null;
  photoURL: string | null;
  provider: string;
  onboardingStep: number;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: string;
  firstName: string;
  lastName: string;
  age: number | null;
  gender: string;
  city: string;
  bio: string;
  skillLevel: string;
  profilePhotoUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  travelRadiusKm: number | null;
  consentGiven: boolean;
  consentGivenAt: string | null;
  sports: string[];
};

export type CompetitiveRating = {
  sport: string;
  format: string;
  rating: number;
  ratedMatches: number;
  placementComplete: boolean;
  lastRatedMatchAt: string | null;
};

export type ProfileStats = {
  matchesPlayed: number;
  groupsCount: number;
  reliabilityScore: number;
  mvpCount: number;
  competitiveRatings: CompetitiveRating[];
};

export type MatchPreview = {
  id: string;
  title: string;
  sport: string;
  locationText: string;
  matchDate: string;
  startTime: string;
  status: string;
};

export type ProfilePhoto = {
  id: string;
  photoUrl: string;
  position: number;
};

export type PlayingArea = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  position: number;
};

export type AvailabilityWindow = {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

export type SportSkill = {
  sportId: number | string;
  sportName: string;
  skillLevel: string;
};

export type Group = {
  id: string;
  name: string;
  memberCount: number;
};

export function fetchMyProfile(token: string) {
  return api<{ profile: Profile }>("/api/v1/profile/me", { token });
}

export function fetchMyProfileStats(token: string) {
  return api<ProfileStats>("/api/v1/profile/me/stats", { token });
}

export function fetchMyMatchesPreview(token: string) {
  return api<{ upcoming: MatchPreview[]; recent: MatchPreview[] }>("/api/v1/profile/me/matches-preview", {
    token,
  });
}

export function fetchMyProfilePhotos(token: string) {
  return api<{ photos: ProfilePhoto[] }>("/api/v1/profile/me/photos", { token });
}

export function fetchMyPlayingAreas(token: string) {
  return api<{ areas: PlayingArea[] }>("/api/v1/profile/me/playing-areas", { token });
}

export function fetchMyAvailability(token: string) {
  return api<{ windows: AvailabilityWindow[] }>("/api/v1/profile/me/availability", { token });
}

export function fetchMySportSkills(token: string) {
  return api<{ skills: SportSkill[] }>("/api/v1/profile/me/sport-skills", { token });
}

export function fetchMyGroups(token: string) {
  return api<{ groups: Group[] }>("/api/v1/groups/mine", { token });
}

export function profileDisplayName(profile: Profile) {
  const joined = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  return joined || profile.displayName || "";
}

export function profileFirstName(profile: Profile) {
  return profile.firstName || profileDisplayName(profile).split(/\s+/).filter(Boolean)[0] || "";
}

export function profileInitials(profile: Profile) {
  const parts = profileDisplayName(profile).split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
