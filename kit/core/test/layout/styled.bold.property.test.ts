import fc from "fast-check";
import { expect, test } from "vitest";
import { shapeText } from "../../src/layout/text.js";
import { fontArbitrary, plainStyledTextArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 20: Bold styling maps exactly onto its Styled_Run, across wraps

test("Property 20: Bold styling maps exactly onto its Styled_Run, across wraps", () => {
  fc.assert(
    fc.property(plainStyledTextArbitrary, fc.integer({ min: 1, max: 40 }), fontArbitrary, (runs, columns, font) => {
      const { lines, notes } = shapeText(runs, columns, font, false);
      fc.pre(!notes.some((n) => n.kind === "truncated"));
      // Break spaces are dropped, so compare the non-space characters in order.
      const expected = runs.flatMap((r) =>
        Array.from(r.text)
          .filter((c) => c !== " ")
          .map((c) => ({ codePoint: c, bold: r.bold })),
      );
      const placed = lines
        .flatMap((l) => l.chars)
        .filter((c) => c.codePoint !== " ")
        .map((c) => ({ codePoint: c.codePoint, bold: c.bold }));
      expect(placed).toEqual(expected);
    }),
    { numRuns: 200 },
  );
});
