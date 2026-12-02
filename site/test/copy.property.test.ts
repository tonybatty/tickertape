import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { PAPER_CLAIMS, SITE_TEXT, paperLineFor } from "../src/copy";
import { allText, styleDefects } from "./helpers/text-rules";

// Feature: site, Property 7: Every sentence of the page follows the style
// Validates: Requirements 7.6, 13.2, 13.6
describe("Property 7: every sentence of the page follows the style", () => {
  test("every string of the page text breaks no rule", () => {
    for (const { label, text } of allText()) expect({ label, defects: styleDefects(text) }).toEqual({ label, defects: [] });
  });

  test("the App_Card links start with Open", () => {
    expect(SITE_TEXT.storiesLink.startsWith("Open")).toBe(true);
    expect(SITE_TEXT.paperLink.startsWith("Open")).toBe(true);
  });

  test("the Morning Paper line breaks no rule for any set of ids", () => {
    const ids = [...PAPER_CLAIMS.map((claim) => claim.id), "masthead", "sky", "moon", "note"];
    fc.assert(
      fc.property(fc.subarray(ids), (subset) => {
        const line = paperLineFor(subset);
        if (line.ok) expect(styleDefects(line.text)).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
