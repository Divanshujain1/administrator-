import { afterEach, describe, expect, it, vi } from "vitest";
import { createMatchFromPlayCall, createPlayCall, fetchDiscoverPlayers, rankDiscoverPlayersByDistance, selectedPlayCallSportName } from "./people";

afterEach(() => vi.unstubAllGlobals());

describe("Discover nearby ranking", () => {
  const players = [
    { id: "far", distance: 12 },
    { id: "unknown", distance: null },
    { id: "near", distance: 1.5 },
  ];

  it("ranks known distances from nearest to farthest and leaves unknown distances last", () => {
    expect(rankDiscoverPlayersByDistance(players, true).map((player) => player.id)).toEqual([
      "near",
      "far",
      "unknown",
    ]);
  });

  it("preserves the existing discovery order when Nearby is inactive", () => {
    expect(rankDiscoverPlayersByDistance(players, false)).toBe(players);
  });

  it("uses the valid default shared sport when the dialog has one option", () => {
    expect(selectedPlayCallSportName(["Badminton"], "")).toBe("Badminton");
    expect(selectedPlayCallSportName([], "")).toBe("");
    expect(selectedPlayCallSportName(["Badminton", "Tennis"], "Football")).toBe("Badminton");
  });

  it("passes the selected city to the authenticated Discover endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ players: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchDiscoverPlayers("id-token", { city: "Pune" })).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/v1/discover/players?city=Pune");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ headers: { Authorization: "Bearer id-token" } });
  });

  it("sends rounded session coordinates in an authenticated POST body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ players: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchDiscoverPlayers("id-token", { city: "Pune", coords: { lat: 18.52043, lng: 73.85674 } }))
      .resolves.toEqual([]);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/v1/discover/players/session");
    expect(fetchMock.mock.calls[0]?.[0]).not.toContain("18.520");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      headers: { Authorization: "Bearer id-token" },
      body: JSON.stringify({ city: "Pune", lat: 18.52, lng: 73.857 }),
    });
  });

  it("sends a Play Call to the selected recipient with the authenticated form payload", async () => {
    const playCall = { id: "call-1", status: "pending", direction: "outgoing" };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ playCall }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(createPlayCall("sender-token", {
      recipientId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      sportId: 7,
      format: "doubles",
      contextNote: "Saturday morning",
    })).resolves.toEqual(playCall);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/v1/play-calls");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      headers: { Authorization: "Bearer sender-token" },
      body: JSON.stringify({
        recipientId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        sportId: 7,
        format: "doubles",
        contextNote: "Saturday morning",
      }),
    });
  });

  it("surfaces an API conflict instead of reporting Play Call success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Pending call exists" }), { status: 409 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(createPlayCall("sender-token", { recipientId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", sportId: 7 }))
      .rejects.toMatchObject({ status: 409, message: "Pending call exists" });
  });

  it("creates a match from the authenticated accepted Play Call endpoint", async () => {
    const match = { id: "match-1" };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ match }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const details = { title: "Badminton with Sam", matchDate: "2027-01-20", maxPlayers: 2 };
    await expect(createMatchFromPlayCall("sender-token", "call-1", details)).resolves.toEqual({ match });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/v1/play-calls/call-1/create-match");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      headers: { Authorization: "Bearer sender-token" },
      body: JSON.stringify(details),
    });
  });
});
