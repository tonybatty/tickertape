import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { reviewOrder } from "../src/select.js";
import type { Mark, StoryRecord } from "../src/types.js";
import { countWords, isDark } from "../src/words.js";
import { fakeRecord, textOfWords } from "./fakes/records.js";

const recordsArb = fc
  .array(
    fc.record({ mark: fc.constantFrom<Mark>("ghost", "dark", "neither"), words: fc.integer({ min: 1, max: 40 }) }),
    { maxLength: 20 },
  )
  .map((specs) =>
    specs.map((s, i) =>
      fakeRecord({ id: `s${String(i).padStart(2, "0")}`, mark: s.mark, text: textOfWords(s.words, `t${i}`) }),
    ),
  );

const shuffledArb = recordsArb.chain((records) =>
  fc.shuffledSubarray(records, { minLength: records.length, maxLength: records.length }).map((shuffled) => ({ records, shuffled })),
);

describe("reviewOrder", () => {
  it("Property 7: Review order is dark first, shortest first", () => {
    // Feature: dark-tales, Property 7: Review order is dark first, shortest first
    fc.assert(
      fc.property(shuffledArb, ({ records, shuffled }) => {
        const before = JSON.stringify(shuffled);
        const ordered = reviewOrder(shuffled);
        if (JSON.stringify(shuffled) !== before) return false;
        if (ordered.length !== records.length) return false;
        if (new Set(ordered.map((r) => r.id)).size !== records.length) return false;
        for (let i = 1; i < ordered.length; i += 1) {
          const a = ordered[i - 1] as StoryRecord;
          const b = ordered[i] as StoryRecord;
          if (!isDark(a.mark) && isDark(b.mark)) return false;
          if (isDark(a.mark) === isDark(b.mark)) {
            const wa = countWords(a.text);
            const wb = countWords(b.text);
            if (wa > wb) return false;
            if (wa === wb && a.id > b.id) return false;
          }
        }
        // The same set in any input order gives the same list.
        return JSON.stringify(reviewOrder(records).map((r) => r.id)) === JSON.stringify(ordered.map((r) => r.id));
      }),
      { numRuns: 100 },
    );
  });

  it("puts a long ghost story before a short story that is neither", () => {
    const longGhost = fakeRecord({ id: "g", mark: "ghost", text: textOfWords(30, "g") });
    const shortPlain = fakeRecord({ id: "p", mark: "neither", text: textOfWords(3, "p") });
    const shortDark = fakeRecord({ id: "d", mark: "dark", text: textOfWords(5, "d") });
    expect(reviewOrder([shortPlain, longGhost, shortDark]).map((r) => r.id)).toEqual(["d", "g", "p"]);
  });
});
