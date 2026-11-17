import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchNotificationPreferences, updateNotificationPreferences } from "./notificationPreferences";

afterEach(() => vi.unstubAllGlobals());

describe("notification preference API client", () => {
  it("loads server preferences with the authenticated token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ preferences: { matchUpdates: false, messages: true } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchNotificationPreferences("id-token")).resolves.toEqual({ matchUpdates: false, messages: true });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/api/v1/notifications/preferences");
    expect(init.headers).toEqual({ Authorization: "Bearer id-token" });
  });

  it("saves both server fields using PUT and returns the persisted response", async () => {
    const saved = { matchUpdates: false, messages: true };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ preferences: saved }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(updateNotificationPreferences("id-token", saved)).resolves.toEqual(saved);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("PUT");
    expect(init.headers).toEqual({ "Content-Type": "application/json", Authorization: "Bearer id-token" });
    expect(init.body).toBe(JSON.stringify(saved));
  });

  it("preserves backend failure status and message for the Profile error state", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Preference table is missing" }), { status: 500 })));
    await expect(updateNotificationPreferences("id-token", { matchUpdates: true, messages: false })).rejects.toMatchObject({ status: 500, message: "Preference table is missing" });
  });
});
