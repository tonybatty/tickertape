import { describe, expect, it } from "vitest";
import { addPreviewTags } from "../src/preview.js";
import type { SiteSetting } from "../src/site-setting.js";

// Feature: a11y-speed-previews. The assembly adds the preview tags from the page's own title and description.

const setting: SiteSetting = { base: "/b/", origin: "https://example.org" };
const page = `<head><title>A &amp; B</title><meta name="description" content="One line." /></head>`;

describe("addPreviewTags", () => {
  it("adds the tags with the page's own address and picture", () => {
    const html = addPreviewTags(page, "paper/index.html", setting);
    expect(html).toContain(`<meta property="og:title" content="A &amp; B" />`);
    expect(html).toContain(`<meta property="og:description" content="One line." />`);
    expect(html).toContain(`<meta property="og:url" content="https://example.org/b/paper/" />`);
    expect(html).toContain(`<meta property="og:image" content="https://example.org/b/previews/paper.png" />`);
    expect(html).toContain(`<meta name="twitter:card" content="summary_large_image" />`);
  });

  it("leaves the page alone with no origin, no description, or a page that has no preview", () => {
    expect(addPreviewTags(page, "index.html", { ...setting, origin: "" })).toBe(page);
    expect(addPreviewTags("<title>A</title>", "index.html", setting)).toBe("<title>A</title>");
    expect(addPreviewTags(page, "stories/other.html", setting)).toBe(page);
  });
});
