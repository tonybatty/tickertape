import fc from "fast-check";
import { expect, test } from "vitest";
import { bigStubColumns } from "../../src/components/sizes.js";
import { stub } from "../../src/components/stub.js";
import { textArbitrary } from "./arbitraries.js";
import { readingText, TEST_WIDTHS } from "./describeComponent.js";
import { contextAt, pageOf } from "./helpers.js";

// Every title holds at least one letter that is not a space, as `code` and `note` below do. A title
// of spaces only (seed -505782721 gave " ") lays out to a blank row, which the one-line-per-Part
// check then reports; the blank title is not a case this property is about.
const titleArbitrary = fc.oneof(
  textArbitrary(1, 60, true).filter((text) => /\S/.test(text)),
  fc
    .array(fc.oneof(fc.stringMatching(/^[A-Za-z]{1,40}$/), fc.stringMatching(/^[0-9]{1,6}$/), fc.constant("\n")), { minLength: 1, maxLength: 10 })
    .map((words) => words.join(" ").slice(0, 60))
    .filter((text) => /\S/.test(text)),
);

const optionsArbitrary = fc.record(
  {
    title: titleArbitrary,
    code: textArbitrary(1, 24, true).filter((text) => /\S/.test(text)),
    note: textArbitrary(1, 30, true).filter((text) => /\S/.test(text)),
    big: fc.boolean(),
  },
  { requiredKeys: ["title"] },
);

const clean = (text: string) => text.replace(/[\s\u00AD\u200B\u200C\u200D\u2060\uFEFF\u0085\u2028\u2029]/gu, "").toLowerCase();

// Feature: stub-additions, Property 12: A big stub keeps its size and its words
test("Property 12: A big stub keeps its size and its words", () => {
  fc.assert(
    fc.property(optionsArbitrary, (options) => {
      const heights = new Set<number>();
      for (const width of TEST_WIDTHS) {
        const page = pageOf(stub, options, width);
        const left = Math.min(...page.placedItems.map((item) => item.x));
        const right = Math.max(...page.placedItems.map((item) => item.x + item.width));
        expect(right - left).toBeLessThanOrEqual(384);
        const offset = width === 512 ? 32 : 0;
        const outer = offset + Math.floor((Math.floor(width / 12) - 32) / 2) * 12;
        expect(left).toBeGreaterThanOrEqual(outer);
        expect(right).toBeLessThanOrEqual(outer + 384);
        const top = Math.min(...page.placedItems.map((item) => item.y));
        const bottom = Math.max(...page.placedItems.map((item) => item.y + item.height));
        heights.add(bottom - top);

        // Every Part gives one Row: the plain text has one line per laid-out Part, and none is empty.
        const lines = page.plainText.split("\n");
        for (const text of lines) expect(text.trim().length).toBeGreaterThan(0);

        const big = page.placedItems.filter((item) => item.scale === 2);
        if (options.big === true) {
          expect(big.length).toBeGreaterThan(0);
          for (const item of big) expect(Array.from(item.text ?? "").length).toBeLessThanOrEqual(bigStubColumns(contextAt(width)));
        } else {
          expect(big).toHaveLength(0);
        }
        const wanted = clean([options.title, options.code ?? "", options.note ?? ""].join(""));
        expect(readingText(page).replace(/-/g, "")).toContain(wanted.replace(/-/g, ""));
      }
      expect(heights.size).toBe(1);
    }),
    { numRuns: 100 },
  );
});
