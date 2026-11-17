import { api } from "@/lib/api";

export type NotificationPreferences = { matchUpdates: boolean; messages: boolean };

export async function fetchNotificationPreferences(token: string): Promise<NotificationPreferences> {
  const result = await api<{ preferences: NotificationPreferences }>("/api/v1/notifications/preferences", { token });
  return result.preferences;
}

export async function updateNotificationPreferences(token: string, preferences: NotificationPreferences): Promise<NotificationPreferences> {
  const result = await api<{ preferences: NotificationPreferences }>("/api/v1/notifications/preferences", {
    method: "PUT",
    token,
    body: preferences,
  });
  return result.preferences;
}
