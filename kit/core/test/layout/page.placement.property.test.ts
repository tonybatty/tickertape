import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { anyDocumentArbitrary, pageOf } from "./layout.helpers.js";

// Feature: receipt-layout, Property 27: Placement offset shifts x only, and only when the head is wider

test("Property 27: Placement offset shifts x only, and only when the head is wider", () => {
  fc.assert(
    fc.property(anyDocumentArbitrary, printerProfileArbitrary, fc.integer({ min: 0, max: 200 }), (document, profile, extra) => {
      const flush = { ...profile, printHeadWidth: profile.paperWidth };
      const wide = { ...profile, printHeadWidth: profile.paperWidth + extra };
      const offset = Math.floor(extra / 2);
      const a = pageOf(document, flush);
      const b = pageOf(document, wide);
      expect(b.placedItems).toEqual(a.placedItems.map((item) => ({ ...item, x: item.x + offset })));
      expect({ ...b, placedItems: [] }).toEqual({ ...a, placedItems: [] });
      if (extra === 0) expect(b).toEqual(a);
    }),
    { numRuns: 200 },
  );
});
