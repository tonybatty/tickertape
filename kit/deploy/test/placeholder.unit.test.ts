import { describe, expect, it } from "vitest";
import { appLink, siteLink } from "../src/paths.js";
import { renderPlaceholder } from "../src/placeholder.js";

const version = { commit: "3f9a2c1" + "0".repeat(33), date: "2026-12-03" };

describe("placeholder examples", () => {
  it("the stories placeholder has the words, a link to the site, the marker and the version", () => {
    const html = renderPlaceholder("stories", version);
    expect(html).toContain("not built yet");
    expect(html).toContain(`href="${siteLink()}"`);
    expect(html).toContain("data-placeholder");
    expect(html).toContain("Build 3f9a2c1, 3 December 2026");
  });

  it("the site placeholder links to both apps", () => {
    const html = renderPlaceholder("site", version);
    expect(html).toContain(`href="${appLink("stories")}"`);
    expect(html).toContain(`href="${appLink("paper")}"`);
  });
});
