import fc from "fast-check";
import { expect, test } from "vitest";
import { masthead } from "../../src/components/masthead.js";
import { textArbitrary } from "./arbitraries.js";
import { TEST_WIDTHS } from "./describeComponent.js";
import { everydaySkinData, halloweenSkinData, pageOf, rowsOf, textItems } from "./helpers.js";

const fits = (text: string) => Array.from(text).length <= 32;

// Feature: component-library, Property 7: A masthead widens and does not grow
test("Property 7: a masthead has the same height at 384, 512 and 576 dots, and its rows fill the width", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(everydaySkinData, halloweenSkinData),
      textArbitrary(1, 32, true),
      fc.option(textArbitrary(1, 32, true), { nil: undefined }),
      (skin, title, tagline) => {
        fc.pre(fits(title) && (tagline === undefined || fits(tagline)));
        const options = tagline === undefined ? { title } : { title, tagline };
        const pages = TEST_WIDTHS.map((width) => ({ width, page: pageOf(masthead, options, width, skin) }));
        const heights = new Set(pages.map(({ page }) => page.totalLengthMm));
        expect(heights.size).toBe(1);
        for (const { width, page } of pages) {
          const columns = Math.floor(width / 12);
          const rows = rowsOf(page);
          // The ornament row is the first Row and the rule row is the Row before the blank one.
          const rule = rows[rows.length - 2]!;
          expect(rule.length).toBe(columns);
          expect(rows[0]!.length).toBe(columns);
          const topY = Math.min(...textItems(page).map((item) => item.y));
          const top = textItems(page).filter((item) => item.y === topY);
          // The ornament runs to the last whole motif, so it is within 2 cells of the edge.
          const reach = Math.max(...top.map((item) => item.x + (item.text ?? "").trimEnd().length * 12));
          const offset = Math.floor((576 - width) / 2) * 0;
          expect(reach - offset).toBeGreaterThanOrEqual((columns - 2) * 12);
        }
      },
    ),
    { numRuns: 100 },
  );
});
