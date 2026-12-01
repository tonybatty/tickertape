import fc from "fast-check";
import type { Mark, Rejection, Review, Shelf, StoryRecord } from "../src/types.js";
import { fakeHash, fakeRecord, textOfWords } from "./fakes/records.js";

/** Word counts that sit inside each shelf. Padded texts keep the generated data small. */
const WORDS_FOR: Record<Shelf, [number, number]> = { 1: [3, 40], 3: [251, 256], 5: [751, 756] };

export interface ArbData {
  records: StoryRecord[];
  reviews: Review[];
  rejections: Rejection[];
}

/** A mark that is not the given one. */
export const otherMark = (mark: Mark): Mark => (mark === "ghost" ? "dark" : mark === "dark" ? "neither" : "ghost");

const shelfArb: fc.Arbitrary<Shelf> = fc.constantFrom<Shelf>(1, 3, 5);

interface RecordSpec {
  shelf: Shelf;
  extra: number;
  selection: "first" | "reserve";
  mark: Mark;
  held: boolean;
  tag: string;
}

const specArb: fc.Arbitrary<RecordSpec> = fc.record({
  shelf: shelfArb,
  extra: fc.nat({ max: 5 }),
  selection: fc.constantFrom<"first" | "reserve">("first", "reserve"),
  mark: fc.constantFrom<Mark>("ghost", "dark", "neither"),
  held: fc.integer({ min: 0, max: 5 }).map((n) => n === 0),
  tag: fc.constantFrom("a", "b", "c"),
});

function buildRecord(spec: RecordSpec, index: number): StoryRecord {
  const [low, high] = WORDS_FOR[spec.shelf];
  const words = Math.min(high, low + spec.extra);
  const base = fakeRecord({
    id: `story-${index}`,
    order: index + 1,
    selection: spec.selection,
    mark: spec.mark,
    markReason: spec.mark === "ghost" ? "Yes. The dead speak." : spec.mark === "dark" ? "Dark. A grave." : "No. Nothing haunts.",
    text: textOfWords(words, `${spec.tag}${index}x`),
  });
  if (!spec.held) return base;
  return { ...base, facts: { ...base.facts, editionYear: { ...base.facts.editionYear, value: 1950 } } };
}

/** One record, with an id and order that the caller may override. */
export const recordArbitrary: fc.Arbitrary<StoryRecord> = fc
  .tuple(specArb, fc.nat({ max: 30 }))
  .map(([spec, index]) => buildRecord(spec, index));

/** Records with unique ids, and reviews (valid, lapsed, for unknown ids) and rejections (known and unknown ids). */
export const dataArbitrary: fc.Arbitrary<ArbData> = fc
  .array(specArb, { minLength: 0, maxLength: 14 })
  .chain((specs) => {
    const records = specs.map(buildRecord);
    const reviewArb = fc.record({
      pick: fc.nat({ max: Math.max(0, records.length - 1) }),
      kind: fc.constantFrom("valid", "valid", "text", "mark", "unknown"),
    });
    const rejectArb = fc.record({
      pick: fc.nat({ max: Math.max(0, records.length - 1) }),
      known: fc.boolean(),
    });
    return fc.tuple(fc.array(reviewArb, { maxLength: 14 }), fc.array(rejectArb, { maxLength: 4 })).map(([rs, js]) => {
      const reviews: Review[] = [];
      for (const r of rs) {
        const record = records[r.pick];
        if (record === undefined) continue;
        const review: Review = {
          id: r.kind === "unknown" ? "no-such-story" : record.id,
          reviewer: "Tony",
          date: "2026-12-02",
          textHash: r.kind === "text" ? fakeHash("another text") : record.textHash,
          mark: r.kind === "mark" ? otherMark(record.mark) : record.mark,
          markReason: record.markReason,
        };
        reviews.push(review);
      }
      const rejections: Rejection[] = [];
      for (const j of js) {
        const record = records[j.pick];
        rejections.push({
          id: j.known && record !== undefined ? record.id : "no-such-story",
          reviewer: "Tony",
          date: "2026-12-02",
          reason: "Not for me.",
        });
      }
      return { records, reviews, rejections };
    });
  });
