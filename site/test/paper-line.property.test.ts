import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { PAPER_CLAIMS, paperLineFor } from "../src/copy";

// Feature: site, Property 19: The Morning Paper line claims only what the app has
// Validates: Requirements 2.2, 2.5, 2.6
const OTHER_IDS = ["masthead", "onThisDay", "sky", "moon", "storyStub", "note", "haunt"];
const ALL = [...PAPER_CLAIMS.map((claim) => claim.id), ...OTHER_IDS];

describe("Property 19: the Morning Paper line claims only what the app has", () => {
  test("a claim word appears only for an id in the subset, in order, joined as a, b and c", () => {
    fc.assert(
      fc.property(fc.subarray(ALL), (subset) => {
        const line = paperLineFor(subset);
        const claimed = PAPER_CLAIMS.filter((claim) => subset.includes(claim.id));
        if (claimed.length === 0) {
          expect(line.ok).toBe(false);
          return;
        }
        expect(line.ok).toBe(true);
        if (!line.ok) return;
        for (const claim of PAPER_CLAIMS) expect(line.text.includes(claim.words)).toBe(subset.includes(claim.id));
        const words = claimed.map((claim) => claim.words);
        const list = words.length === 1 ? words[0]! : `${words.slice(0, -1).join(", ")} and ${words.at(-1)!}`;
        expect(line.text).toContain(`with ${list}.`);
        const positions = words.map((word) => line.text.indexOf(word));
        expect([...positions].sort((a, b) => a - b)).toEqual(positions);
      }),
      { numRuns: 100 },
    );
  });

  test("an empty set gives an error", () => {
    expect(paperLineFor([]).ok).toBe(false);
    expect(paperLineFor(["masthead", "sky"]).ok).toBe(false);
  });
});
