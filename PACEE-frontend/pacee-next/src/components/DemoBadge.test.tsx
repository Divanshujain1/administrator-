import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DemoBadge from "./DemoBadge";

describe("DemoBadge", () => {
  it("renders the accessible DEMO label", () => {
    const markup = renderToStaticMarkup(createElement(DemoBadge));

    expect(markup).toContain(">DEMO</span>");
    expect(markup).toContain('aria-label="Demo content"');
    expect(markup).toContain('title="Sample data for preview"');
  });
});
