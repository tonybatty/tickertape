import fc from "fast-check";
import { expect, test } from "vitest";
import { shapeText } from "../../src/layout/text.js";
import { fontArbitrary, plainStyledTextArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 16: Word wrapping preserves words and inserts nothing

const words = (s: string) => s.replace(/ /g, "");

test("Property 16: Word wrapping preserves words and inserts nothing", () => {
  fc.assert(
    fc.property(plainStyledTextArbitrary, fc.integer({ min: 1, max: 60 }), fontArbitrary, (runs, columns, font) => {
      const { lines, notes } = shapeText(runs, columns, font, false);
      for (const line of lines) expect(line.chars.length).toBeLessThanOrEqual(columns);
      // A cut number is covered by Property 39; skip it here.
      fc.pre(!notes.some((n) => n.kind === "truncated"));
      const source = runs.map((r) => r.text).join("");
      const placed = lines.map((l) => l.chars.map((c) => c.codePoint).join("")).join("");
      expect(words(placed)).toBe(words(source));
    }),
    { numRuns: 200 },
  );
});
