import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchMyBlocks, fetchMyReports, unblockUser } from "./people";

afterEach(() => vi.unstubAllGlobals());

describe("private safety account APIs", () => {
  it("loads the caller's block and report lists with bearer authentication", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ blocks: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ reports: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchMyBlocks("id-token")).resolves.toEqual({ blocks: [] });
    await expect(fetchMyReports("id-token")).resolves.toEqual({ reports: [] });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/v1/users/blocks");
    expect(fetchMock.mock.calls[1]?.[0]).toContain("/api/v1/reports/mine");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ headers: { Authorization: "Bearer id-token" } });
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ headers: { Authorization: "Bearer id-token" } });
  });

  it("unblocks through the authenticated delete endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ blocked: false }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(unblockUser("id-token", "target-id")).resolves.toEqual({ blocked: false });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/v1/users/target-id/block");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "DELETE", headers: { Authorization: "Bearer id-token" } });
  });
});
