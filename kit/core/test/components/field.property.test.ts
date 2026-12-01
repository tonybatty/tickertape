import fc from "fast-check";
import { expect, test } from "vitest";
import { field } from "../../src/components/field.js";
import { textArbitrary } from "./arbitraries.js";
import { TEST_WIDTHS } from "./describeComponent.js";
import { everydaySkinData, halloweenSkinData, pageOf, readingTextOf, rowsOf } from "./helpers.js";

const word = (min: number, max: number) =>
  textArbitrary(min, max, true).map((text) => text.replace(/\s+/g, " ").trim()).filter((text) => text.length > 0);

// Feature: component-library, Property 17: A field fills its row
test("Property 17: a field that fits is one Row of exactly the columns ending in the value, and one that does not has both on the Page", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(everydaySkinData, halloweenSkinData),
      fc.constantFrom(...TEST_WIDTHS),
      word(1, 60),
      word(1, 30),
      (skin, width, label, value) => {
        const columns = Math.floor(width / 12);
        const length = (text: string) => Array.from(text).length;
        const rows = rowsOf(pageOf(field, { label, value }, width, skin));
        if (length(label) + length(value) + 4 <= columns) {
          expect(rows).toHaveLength(1);
          expect(rows[0]).toHaveLength(columns);
          expect(rows[0]!.toLowerCase().endsWith(value.toLowerCase())).toBe(true);
          expect(rows[0]!.startsWith(`${label} `)).toBe(true);
        } else {
          expect(rows.length).toBeGreaterThanOrEqual(2);
          const last = rows[rows.length - 1]!;
          expect(last.trimEnd().toLowerCase().endsWith(value.toLowerCase()) || length(value) > columns).toBe(true);
          const page = pageOf(field, { label, value }, width, skin);
          const reading = readingTextOf(page);
          expect(reading.endsWith(value.replace(/\s/g, "").replace(/[A-Z]/g, (c) => c.toLowerCase()))).toBe(true);
          expect(rows.slice(0, -1).some((row) => row.trim().length > 0)).toBe(true);
        }
      },
    ),
    { numRuns: 100 },
  );
});
