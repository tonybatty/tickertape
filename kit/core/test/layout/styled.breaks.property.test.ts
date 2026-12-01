import fc from "fast-check";
import { expect, test } from "vitest";
import { shapeText } from "../../src/layout/text.js";
import { fontArbitrary, styledTextArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 21: Bold does not change where lines break

const shape = (runs: { text: string; bold: boolean }[], columns: number, font: Parameters<typeof shapeText>[2]) =>
  shapeText(runs, columns, font, false).lines.map((l) => l.chars.map((c) => c.codePoint).join(""));

test("Property 21: Bold does not change where lines break", () => {
  fc.assert(
    fc.property(styledTextArbitrary, fc.integer({ min: 1, max: 40 }), fontArbitrary, (runs, columns, font) => {
      const plain = runs.map((r) => ({ ...r, bold: false }));
      const bold = runs.map((r) => ({ ...r, bold: true }));
      const expected = shape(plain, columns, font);
      expect(shape(runs, columns, font)).toEqual(expected);
      expect(shape(bold, columns, font)).toEqual(expected);
    }),
    { numRuns: 200 },
  );
});
