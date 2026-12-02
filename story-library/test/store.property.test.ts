import fc from "fast-check";
import { describe, it } from "vitest";
import { serialiseRejections, serialiseReviews } from "../src/store.js";
import type { Mark, Rejection, Review } from "../src/types.js";

const idArb = fc.constantFrom("a", "b", "c", "d", "e", "story-1", "Z");
const strArb = fc.string({ maxLength: 20 });

const reviewArb: fc.Arbitrary<Review> = fc.record({
  id: idArb,
  reviewer: strArb,
  date: fc.constantFrom("2026-12-02", "2026-12-03"),
  textHash: fc.stringMatching(/^[0-9a-f]{64}$/),
  mark: fc.constantFrom<Mark>("ghost", "dark", "neither"),
  markReason: strArb,
});
const rejectionArb: fc.Arbitrary<Rejection> = fc.record({
  id: idArb,
  reviewer: strArb,
  date: fc.constantFrom("2026-12-02", "2026-12-03"),
  reason: strArb,
});

// Reads the exported array of a written file. Test helper only.
function parse<T>(text: string, name: string): T[] {
  const start = text.indexOf(`export const ${name}`);
  const array = text.slice(text.indexOf("= ", start) + 2).replace(/;\n$/, "");
  return new Function(`return ${array};`)() as T[];
}

/** Keeps the later record for each id, as the writer must. */
function lastById<T extends { id: string }>(items: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return [...map.values()];
}

describe("serialise", () => {
  it("Property 20: The files that commands write are canonical (reviews)", () => {
    // Feature: story-library, Property 20: The files that commands write are canonical
    fc.assert(
      fc.property(fc.array(reviewArb, { maxLength: 8 }), fc.nat(), (reviews, seed) => {
        const text = serialiseReviews(reviews);
        const rotated = reviews.length === 0 ? [] : [...reviews.slice(seed % reviews.length), ...reviews.slice(0, seed % reviews.length)];
        const reordered = serialiseReviews(rotated);
        // Rotation keeps the same records, but may change which of two records for one id is later.
        const distinct = new Set(reviews.map((r) => r.id)).size === reviews.length;
        if (distinct && reordered !== text) return false;
        const back = parse<Review>(text, "REVIEWS");
        const ids = back.map((r) => r.id);
        const sorted = [...ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
        const expected = lastById(reviews).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
        return (
          JSON.stringify(ids) === JSON.stringify(sorted) &&
          JSON.stringify(back) === JSON.stringify(expected) &&
          serialiseReviews(back) === text &&
          text.endsWith(";\n") &&
          !text.endsWith("\n\n")
        );
      }),
      { numRuns: 100 },
    );
  });

  it("Property 20: The files that commands write are canonical (rejections)", () => {
    // Feature: story-library, Property 20: The files that commands write are canonical
    fc.assert(
      fc.property(fc.array(rejectionArb, { maxLength: 8 }), (rejections) => {
        const text = serialiseRejections(rejections);
        const back = parse<Rejection>(text, "REJECTIONS");
        const expected = lastById(rejections).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
        return JSON.stringify(back) === JSON.stringify(expected) && serialiseRejections(back) === text && text.endsWith(";\n");
      }),
      { numRuns: 100 },
    );
  });
});
