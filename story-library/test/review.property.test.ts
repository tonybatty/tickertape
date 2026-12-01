import fc from "fast-check";
import { describe, it } from "vitest";
import { reviewIsValid } from "../src/select.js";
import type { Review, StoryRecord } from "../src/types.js";
import { otherMark, recordArbitrary } from "./arbitraries.js";
import { fakeHash, fakeRecord } from "./fakes/records.js";

const reviewOf = (r: StoryRecord): Review => ({
  id: r.id,
  reviewer: "Tony",
  date: "2026-12-02",
  textHash: r.textHash,
  mark: r.mark,
  markReason: r.markReason,
});

describe("reviewIsValid", () => {
  it("Property 2: A review is tied to the exact text and the mark", () => {
    // Feature: story-library, Property 2: A review is tied to the exact text and the mark
    fc.assert(
      fc.property(recordArbitrary, recordArbitrary, fc.nat({ max: 50 }), (record, other, at) => {
        const review = reviewOf(record);
        if (!reviewIsValid(review, record)) return false;

        const i = at % record.text.length;
        const changedText = record.text.slice(0, i) + (record.text[i] === "Z" ? "Y" : "Z") + record.text.slice(i + 1);
        const edited = fakeRecord({ ...record, text: changedText, textHash: fakeHash(changedText) });
        if (reviewIsValid(review, edited)) return false;

        if (reviewIsValid(review, { ...record, mark: otherMark(record.mark) })) return false;
        if (reviewIsValid(review, { ...record, markReason: `${record.markReason} Changed.` })) return false;

        if (other.textHash !== record.textHash && reviewIsValid(reviewOf(other), record)) return false;
        if (reviewIsValid(undefined, record)) return false;
        return true;
      }),
      { numRuns: 100 },
    );
  });
});
