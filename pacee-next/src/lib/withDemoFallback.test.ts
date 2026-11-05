import { describe, expect, it } from "vitest";
import { withDemoFallback, type DemoPreviewItem } from "./withDemoFallback";

describe("withDemoFallback", () => {
  const demoItems: DemoPreviewItem[] = [
    { id: "demo-1", title: "Live title", isDemo: true },
    { id: "demo-2", title: "Preview Two", isDemo: true },
    { id: "demo-3", title: "Preview Three", isDemo: true },
    { id: "demo-4", title: "Preview Four", isDemo: true },
  ];

  it("keeps real items first and fills the requested number with unique demos", () => {
    const realItems = [{ id: "live-1", title: "Live title" }];

    expect(withDemoFallback(realItems, demoItems)).toEqual([
      realItems[0],
      demoItems[1],
      demoItems[2],
      demoItems[3],
    ]);
  });

  it("does not add demos when live items already meet the minimum", () => {
    const realItems = Array.from({ length: 4 }, (_, index) => ({
      id: `live-${index}`,
      title: `Live ${index}`,
    }));

    expect(withDemoFallback(realItems, demoItems)).toEqual(realItems);
  });

  it("ignores entries not explicitly marked as demo", () => {
    const realItems = [{ id: "live-1", title: "Live" }];
    const candidates = [
      { id: "unmarked", title: "Unmarked" },
      { id: "demo-1", title: "Preview One", isDemo: true },
    ];

    expect(withDemoFallback(realItems, candidates, 2)).toEqual([
      realItems[0],
      candidates[1],
    ]);
  });

  it("returns exactly the requested demo cards when demo mode is forced", () => {
    const realItems = Array.from({ length: 4 }, (_, index) => ({
      id: `live-${index}`,
      title: `Live ${index}`,
    }));

    expect(
      withDemoFallback(realItems, demoItems, 4, { forceDemo: true }),
    ).toEqual(demoItems);
  });
});
