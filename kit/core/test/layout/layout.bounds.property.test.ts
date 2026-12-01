import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { anyDocumentArbitrary, normalized, pageOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 4: Placed items stay within bounds, with integer dots

test("Property 4: Placed items stay within bounds, with integer dots", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, (document, profile) => {
      const { placementOffset, contentWidth } = normalized(profile);
      for (const item of pageOf(document, profile).placedItems) {
        for (const value of [item.x, item.y, item.width, item.height]) expect(Number.isInteger(value)).toBe(true);
        expect(item.x).toBeGreaterThanOrEqual(placementOffset);
        expect(item.y).toBeGreaterThanOrEqual(0);
        expect(item.x + item.width).toBeLessThanOrEqual(placementOffset + contentWidth);
      }
    }),
    { numRuns: 300 },
  );
});
