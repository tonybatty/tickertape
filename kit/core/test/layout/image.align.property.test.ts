import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { imagePart, layOne, normalize } from "./media.helpers.js";

// Feature: receipt-layout, Property 24: Narrower images are placed according to alignment

test("Property 24: Narrower images are placed according to alignment", () => {
  fc.assert(
    fc.property(
      fc.record({
        width: fc.integer({ min: 1, max: 300 }),
        height: fc.integer({ min: 1, max: 300 }),
        alignment: fc.option(fc.constantFrom("left", "center", "right"), { nil: undefined }),
      }),
      printerProfileArbitrary,
      ({ width, height, alignment }, raw) => {
        const profile = normalize(raw);
        const available = profile.contentWidth;
        const extra = alignment === undefined ? {} : { alignment };
        const result = layOne(imagePart(width, height, extra), profile);
        const item = result.rows[0]!.items[0]!;
        fc.pre(item.width < available);
        const free = available - item.width;
        const expected = alignment === "center" ? Math.floor(free / 2) : alignment === "right" ? free : 0;
        expect(item.x).toBe(expected);
        // Every band of the image starts at the same x.
        for (const row of result.rows) expect(row.items[0]!.x).toBe(expected);
      },
    ),
    { numRuns: 200 },
  );
});
