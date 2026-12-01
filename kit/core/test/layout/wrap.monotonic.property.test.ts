import fc from "fast-check";
import { expect, test } from "vitest";
import { shapeText } from "../../src/layout/text.js";
import { fontArbitrary, plainStyledTextArbitrary } from "./arbitraries.js";

// Feature: receipt-layout, Property 17: Wrapping is monotonic in available width

test("Property 17: Wrapping is monotonic in available width", () => {
  fc.assert(
    fc.property(
      plainStyledTextArbitrary,
      fc.integer({ min: 1, max: 50 }),
      fc.integer({ min: 0, max: 30 }),
      fontArbitrary,
      (runs, columns, extra, font) => {
        const narrow = shapeText(runs, columns, font, false);
        const wide = shapeText(runs, columns + extra, font, false);
        fc.pre(![...narrow.notes, ...wide.notes].some((n) => n.kind === "truncated"));
        expect(wide.lines.length).toBeLessThanOrEqual(narrow.lines.length);
      },
    ),
    { numRuns: 300 },
  );
});
