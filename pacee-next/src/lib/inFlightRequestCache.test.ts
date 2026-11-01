import { describe, expect, it } from "vitest";
import { createInFlightRequestCache } from "./inFlightRequestCache";

describe("in-flight request cache", () => {
  it("shares concurrent reads with the same key and releases them after completion", async () => {
    const request = createInFlightRequestCache();
    let calls = 0;
    let resolveRequest!: (value: string[]) => void;
    const load = () => {
      calls += 1;
      return new Promise<string[]>((resolve) => { resolveRequest = resolve; });
    };

    const first = request("venues:Pune", load);
    const second = request("venues:Pune", load);
    expect(calls).toBe(0);
    await Promise.resolve();
    expect(calls).toBe(1);
    resolveRequest(["court"]);
    await expect(Promise.all([first, second])).resolves.toEqual([["court"], ["court"]]);

    await request("venues:Pune", async () => {
      calls += 1;
      return ["fresh"];
    });
    expect(calls).toBe(2);
  });

  it("does not share different keys and allows retry after a failed request", async () => {
    const request = createInFlightRequestCache();
    await expect(request("events:8", async () => { throw new Error("offline"); })).rejects.toThrow("offline");
    await expect(request("events:8", async () => ["retry"])).resolves.toEqual(["retry"]);
    await expect(request("events:40", async () => ["other query"])).resolves.toEqual(["other query"]);
  });
});
