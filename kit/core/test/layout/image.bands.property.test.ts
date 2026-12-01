import fc from "fast-check";
import { expect, test } from "vitest";
import { printerProfileArbitrary } from "./arbitraries.js";
import { imagePart, layOne, normalize } from "./media.helpers.js";

// Feature: receipt-layout, Property 25: Tall images are tiled without gap or overlap

test("Property 25: Tall images are tiled without gap or overlap", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 300 }),
      fc.integer({ min: 1, max: 4000 }),
      printerProfileArbitrary,
      (width, height, raw) => {
        const profile = normalize(raw);
        const result = layOne(imagePart(width, height), profile);
        const total = result.rows.reduce((sum, row) => sum + row.height, 0);
        let next = 0;
        for (const [index, row] of result.rows.entries()) {
          const item = row.items[0]!;
          expect(item.height).toBeLessThanOrEqual(profile.bandLimit);
          expect(row.height).toBe(item.height);
          expect(item.offsetY ?? 0).toBe(next); // no gap and no overlap
          next += item.height;
          // Only the last band may be shorter than the limit.
          if (index < result.rows.length - 1) expect(item.height).toBe(profile.bandLimit);
        }
        expect(next).toBe(total);
        expect(result.rows.length).toBe(Math.ceil(total / profile.bandLimit));
      },
    ),
    { numRuns: 200 },
  );
});
