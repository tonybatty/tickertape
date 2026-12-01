import fc from "fast-check";
import { describe, it } from "vitest";
import { SHELF_LIMITS, SHELVES, shelfFor } from "../src/words.js";

describe("shelves", () => {
  it("Property 2: A story sits on the shortest shelf it fits", () => {
    // Feature: story-library, Property 2: A story sits on the shortest shelf it fits
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 3000 }), (n) => {
        const shelf = shelfFor(n);
        const expected = SHELVES.find((s) => SHELF_LIMITS[s] >= n) ?? null;
        if (shelf !== expected) return false;
        if (shelf !== null && SHELF_LIMITS[shelf] < n) return false;
        if (n > 1250 && shelf !== null) return false;
        return true;
      }),
      { numRuns: 100 },
    );
  });

  it("Property 2: a larger count never gives a shorter shelf", () => {
    // Feature: story-library, Property 2: A story sits on the shortest shelf it fits
    const rank = (s: number | null): number => (s === null ? 99 : s);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 3000 }), fc.integer({ min: 0, max: 500 }), (n, extra) => {
        return rank(shelfFor(n + extra)) >= rank(shelfFor(n));
      }),
      { numRuns: 100 },
    );
  });
});
