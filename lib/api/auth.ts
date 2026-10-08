const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5001";

/**
 * Syncs a Firebase-authenticated user with the backend DB.
 * Call this after every successful Firebase sign-in / sign-up.
 */
export async function syncUserWithBackend(
  idToken: string,
  opts?: {
    phone?: string;
    displayName?: string;
    photoURL?: string;
    provider?: string;
    email?: string;
  }
) {
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/sync`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(opts || {}),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Sync failed" }));
    throw new Error(err.error || "Failed to sync user");
  }

  return res.json() as Promise<{
    user: {
      id: string;
      firebaseUid: string;
      email: string | null;
      phone: string | null;
      displayName: string | null;
      photoURL: string | null;
      provider: string;
      onboardingStep: number;
      emailVerified: boolean;
      role?: string;
      hasVenue?: boolean;
    };
    isNewUser: boolean;
    hasVenue?: boolean;
  }>;
}


/**
 * Looks up the email linked to a phone number.
 * Used during phone-based login to find the Firebase email.
 */
export async function lookupEmailByPhone(phone: string): Promise<{ email: string }> {
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/lookup-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Not found" }));
    throw new Error(err.error || "Phone not found");
  }

  return res.json();
}

/**
 * Checks if a phone number is already registered.
 */
export async function checkPhoneExists(
  phone: string,
  excludeFirebaseUid?: string
): Promise<boolean> {
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/check-phone`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, excludeFirebaseUid }),
  });

  if (!res.ok) return false;
  const { exists } = await res.json();
  return exists;
}

/**
 * Saves phone number to backend after signup (during onboarding).
 */
export async function savePhoneToBackend(idToken: string, phone: string): Promise<void> {
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/save-phone`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ phone }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed" }));
    throw new Error(err.error || "Failed to save phone");
  }
}

/**
 * Updates the onboarding step in the backend.
 */
export async function updateOnboardingStep(idToken: string, step: number): Promise<void> {
  await fetch(`${BACKEND_URL}/api/v1/auth/update-step`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ step }),
  });
}

/**
 * Fetches available sports from backend database.
 */
export async function getAvailableSports(): Promise<{ id: number; name: string }[]> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/venues/sports`);
    if (!res.ok) throw new Error("Failed to load sports");
    const data = await res.json();
    return data.sports || [];
  } catch (err) {
    console.warn("Could not fetch sports from backend, falling back to defaults", err);
    return [
      { id: 1, name: "Cricket" },
      { id: 4, name: "Football" },
      { id: 5, name: "Badminton" },
      { id: 8, name: "Basketball" },
      { id: 9, name: "Tennis" },
      { id: 10, name: "Swimming" },
      { id: 12, name: "Gym" },
      { id: 138, name: "Table Tennis" },
      { id: 140, name: "Volleyball" },
    ];
  }
}

export type CreateVenuePayload = {
  name: string;
  city: string;
  state?: string;
  address: string;
  phone?: string;
  sports: (number | string)[];
  openTime?: string;
  closeTime?: string;
  venueType?: string;
  description?: string;
};

/**
 * Creates the organization's first venue.
 */
export async function createFirstVenue(
  idToken: string,
  payload: CreateVenuePayload
): Promise<{ message: string; venue: Record<string, unknown>; venues: Record<string, unknown>[] }> {
  const res = await fetch(`${BACKEND_URL}/api/v1/venues`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed to create venue" }));
    throw new Error(err.error || "Failed to create venue");
  }

  return res.json();
}

/**
 * Fetches the current organization user's venues.
 */
export async function getMyVenues(
  idToken: string
): Promise<{ venues: Record<string, unknown>[]; hasVenue: boolean }> {
  const res = await fetch(`${BACKEND_URL}/api/v1/venues/mine`, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (!res.ok) {
    return { venues: [], hasVenue: false };
  }

  return res.json();
}

