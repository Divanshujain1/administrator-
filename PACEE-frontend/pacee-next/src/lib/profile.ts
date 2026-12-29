import { api, apiForm } from "@/lib/api";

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
  sportName?: string | null;
  description?: string | null;
  maxMembers?: number | null;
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

export type SportOption = { id: number; name: string };
export type Connection = {
  connectionId: string;
  connectedAt?: string;
  isNew?: boolean;
  partner: {
    id: string;
    displayName: string;
    city: string | null;
    sports: string[];
    reliabilityScore?: number;
    respectScore?: number;
    matchesPlayed?: number;
  };
};
export type Booking = {
  id: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: string;
  venueName: string;
  sportName: string;
};

export function updateMyProfile(
  token: string,
  body: Partial<Pick<Profile, "firstName" | "lastName" | "age" | "gender" | "city" | "bio" | "skillLevel" | "sports">>,
) {
  return api<{ profile: Profile }>("/api/v1/profile/me", { method: "PUT", token, body });
}

export function saveBasicInfo(
  token: string,
  body: { firstName: string; lastName: string; age: number; gender: string; consentGiven: true },
) {
  return api("/api/v1/profile/basic", { method: "POST", token, body });
}

export function saveSports(token: string, sports: string[]) {
  return api("/api/v1/profile/sports", { method: "POST", token, body: { sports } });
}

export function saveSkill(token: string, skillLevel: string) {
  return api("/api/v1/profile/skill", { method: "POST", token, body: { skillLevel } });
}

export function saveCity(token: string, city: string) {
  return api("/api/v1/profile/location", { method: "POST", token, body: { city } });
}

export function saveBio(token: string, bio: string) {
  return api("/api/v1/profile/bio", { method: "POST", token, body: { bio } });
}

export function completeOnboarding(token: string) {
  return api("/api/v1/auth/complete-onboarding", { method: "POST", token, body: {} });
}

export function updateOnboardingStep(token: string, step: number) {
  return api("/api/v1/auth/update-step", { method: "POST", token, body: { step } });
}

export function fetchSports(token: string) {
  return api<{ sports: SportOption[] }>("/api/v1/sports", { token });
}

export function uploadProfilePhoto(token: string, file: File) {
  const form = new FormData();
  form.append("photo", file);

  return apiForm<{ photoUrl: string }>(
    "/api/v1/profile/photo",
    form,
    token,
    "PUT",
  );
}

export function deleteProfilePhoto(token: string) {
  return api("/api/v1/profile/photo", { method: "DELETE", token });
}

export function uploadGalleryPhotos(token: string, files: File[]) {
  const form = new FormData();
  files.forEach((file) => form.append("photos", file));
  return apiForm<{ photos: ProfilePhoto[] }>("/api/v1/profile/me/photos", form, token);
}

export function deleteGalleryPhoto(token: string, photoId: string) {
  return api(`/api/v1/profile/me/photos/${photoId}`, { method: "DELETE", token });
}

export function reorderGallery(token: string, order: string[]) {
  return api<{ photos: ProfilePhoto[] }>("/api/v1/profile/me/photos/order", { method: "PUT", token, body: { order } });
}

export function addPlayingArea(token: string, body: { name: string; latitude: number; longitude: number }) {
  return api<{ area: PlayingArea }>("/api/v1/profile/me/playing-areas", { method: "POST", token, body });
}

export function updatePlayingArea(
  token: string,
  areaId: string,
  body: { name?: string; latitude?: number; longitude?: number },
) {
  return api<{ area: PlayingArea }>(`/api/v1/profile/me/playing-areas/${areaId}`, { method: "PUT", token, body });
}

export function deletePlayingArea(token: string, areaId: string) {
  return api(`/api/v1/profile/me/playing-areas/${areaId}`, { method: "DELETE", token });
}

export function reorderPlayingAreas(token: string, order: string[]) {
  return api<{ areas: PlayingArea[] }>("/api/v1/profile/me/playing-areas/order", {
    method: "PUT",
    token,
    body: { order },
  });
}

export function addAvailability(token: string, body: { dayOfWeek: number; startTime: string; endTime: string }) {
  return api<{ window: AvailabilityWindow }>("/api/v1/profile/me/availability", { method: "POST", token, body });
}

export function updateAvailability(
  token: string,
  windowId: string,
  body: { dayOfWeek?: number; startTime?: string; endTime?: string },
) {
  return api<{ window: AvailabilityWindow }>(`/api/v1/profile/me/availability/${windowId}`, {
    method: "PUT",
    token,
    body,
  });
}

export function deleteAvailability(token: string, windowId: string) {
  return api(`/api/v1/profile/me/availability/${windowId}`, { method: "DELETE", token });
}

export function setSportSkill(token: string, sportId: string | number, skillLevel: string) {
  return api(`/api/v1/profile/me/sport-skills/${sportId}`, { method: "PUT", token, body: { skillLevel } });
}

export function removeSportSkill(token: string, sportId: string | number) {
  return api(`/api/v1/profile/me/sport-skills/${sportId}`, { method: "DELETE", token });
}

export type CreateGroupBody = {
  name: string;
  sportName?: string;
  description?: string;
  maxMembers: number;
};

export function createGroup(token: string, body: CreateGroupBody) {
  return api<{ group: Group }>("/api/v1/groups", {
    method: "POST",
    token,
    body,
  });
}

export function addGroupMember(token: string, groupId: string, userId: string) {
  return api(`/api/v1/groups/${groupId}/members`, { method: "POST", token, body: { userId } });
}

export function fetchConnections(token: string) {
  return api<{ connections: Connection[] }>("/api/v1/discover/connections", { token });
}

export function fetchMyBookings(token: string) {
  return api<{ bookings: Booking[] }>("/api/v1/bookings/me", { token });
}

export type MyEvent = {
  id: string;
  title: string;
  type: string;
  sport: string;
  city: string;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  registeredCount: number;
  fee: number;
  description: string;
  status: "open" | "full" | "closed" | "cancelled";
  organizer?: string | null;
  skillLevel?: string | null;
  myRole?: "player" | "viewer" | null;
  distanceKm?: number | null;
};

export function fetchMyEvents(token: string) {
  return api<{ events: MyEvent[]; hostedEvents: MyEvent[] }>("/api/v1/events/mine", {
    token,
  });
}

export type CreateEventBody = {
  title: string;
  type: string;
  sport: string;
  city: string;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  fee?: number;
  description?: string;
  visibility?: "public" | "company_only";
  companyDomain?: string | null;
  skillLevel?: string | null;
  highlights?: string[];
  rules?: string | null;
  lat?: number | null;
  lng?: number | null;
  organizerName?: string | null;
};

export function createEvent(token: string, body: CreateEventBody) {
  return api<{ event: MyEvent }>("/api/v1/events", { method: "POST", token, body });
}

export function deleteMyAccount(token: string) {
  return api("/api/v1/profile/me", { method: "DELETE", token });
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
export function cancelMyBooking(token: string, bookingId: string) {
  return api<{ booking: { status: string } }>(
    `/api/v1/bookings/${encodeURIComponent(bookingId)}`,
    {
      method: "DELETE",
      token,
    },
  );
}
