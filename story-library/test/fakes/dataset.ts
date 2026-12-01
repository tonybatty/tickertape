import type { Rejection, Review, StoryRecord } from "../../src/types.js";
import { fakeRecord, textOfWords } from "./records.js";

export interface FakeDataSet {
  records: StoryRecord[];
  reviews: Review[];
  rejections: Rejection[];
}

const small = (id: string, over: Partial<StoryRecord> = {}): StoryRecord =>
  fakeRecord({ id, title: `Story ${id.toUpperCase()}`, text: textOfWords(10, id), ...over });

/**
 * A small data set for the report tests. Shelf 1: a reviewed, b and e waiting, c rejected, d held back,
 * r1 a reserve that moves up, r2 a reserve that stays out. Shelf 3: s3, a ghost story whose review lapsed.
 */
export function fakeDataSet(): FakeDataSet {
  const a = small("a", { order: 1 });
  const base = fakeRecord();
  const d = small("d", { order: 4, facts: { ...base.facts, editionYear: { ...base.facts.editionYear, value: 1950 } } });
  const s3 = fakeRecord({ id: "s3", title: "Story S3", text: textOfWords(260, "s3"), ghost: true, ghostReason: "Yes. A ghost." });
  return {
    records: [
      a,
      small("b", { order: 2 }),
      small("c", { order: 3 }),
      d,
      small("e", { order: 5 }),
      small("r1", { order: 1, selection: "reserve" }),
      small("r2", { order: 2, selection: "reserve" }),
      s3,
    ],
    reviews: [
      { id: "a", reviewer: "Tony", date: "2026-12-02", textHash: a.textHash, ghost: a.ghost, ghostReason: a.ghostReason },
      { id: "s3", reviewer: "Tony", date: "2026-12-02", textHash: s3.textHash, ghost: false, ghostReason: s3.ghostReason },
    ],
    rejections: [{ id: "c", reviewer: "Tony", date: "2026-12-03", reason: "Too grim." }],
  };
}

export const SLUR_NOTICE_TEXT =
  "The slur list has not been read. Read story-library/src/data/slurs.ts, then fill in reviewedBy and reviewedOn.";
