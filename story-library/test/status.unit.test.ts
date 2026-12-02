import { describe, expect, it } from "vitest";
import { SLUR_LIST } from "../src/data/slurs.js";
import { statusReport } from "../src/status.js";
import type { Rejection, Review, StoryRecord } from "../src/types.js";
import { fakeRecord, textOfWords } from "./fakes/records.js";

const SLUR_NOTICE_TEXT =
  "The slur list has not been read. Read story-library/src/data/slurs.ts, then fill in reviewedBy and reviewedOn.";

const small = (id: string, over: Partial<StoryRecord> = {}): StoryRecord =>
  fakeRecord({ id, title: `Story ${id.toUpperCase()}`, text: textOfWords(10, id), ...over });

function dataSet(): { records: StoryRecord[]; reviews: Review[]; rejections: Rejection[] } {
  const a = small("a", { order: 1 });
  const base = fakeRecord();
  const d = small("d", { order: 4, facts: { ...base.facts, editionYear: { ...base.facts.editionYear, value: 1950 } } });
  const s3 = fakeRecord({ id: "s3", title: "Story S3", text: textOfWords(260, "s3"), mark: "ghost", markReason: "Yes. A ghost." });
  const records = [
    a,
    small("b", { order: 2 }),
    small("c", { order: 3 }),
    d,
    small("e", { order: 5 }),
    small("r1", { order: 1, selection: "reserve" }),
    small("r2", { order: 2, selection: "reserve" }),
    s3,
  ];
  const reviews: Review[] = [
    { id: "a", reviewer: "Tony", date: "2026-12-02", textHash: a.textHash, mark: a.mark, markReason: a.markReason },
    { id: "s3", reviewer: "Tony", date: "2026-12-02", textHash: s3.textHash, mark: "neither", markReason: s3.markReason },
  ];
  const rejections: Rejection[] = [{ id: "c", reviewer: "Tony", date: "2026-12-03", reason: "Too grim." }];
  return { records, reviews, rejections };
}

describe("statusReport example", () => {
  it("matches the expected text exactly", () => {
    const expected = [
      "Story library status",
      "",
      "s3 | Story S3 | shelf 3 | 260 words | first choice | mark ghost | awaiting review (review lapsed: mark changed)",
      "a | Story A | shelf 1 | 10 words | first choice | mark neither | reviewed (Tony, 2026-12-02)",
      "b | Story B | shelf 1 | 10 words | first choice | mark neither | awaiting review",
      "c | Story C | shelf 1 | 10 words | first choice | mark neither | rejected (Tony, 2026-12-03: Too grim.)",
      "d | Story D | shelf 1 | 10 words | first choice | mark neither | held back (edition year is 1931 or later)",
      "e | Story E | shelf 1 | 10 words | first choice | mark neither | awaiting review",
      "r1 | Story R1 | shelf 1 | 10 words | reserve | mark neither | awaiting review",
      "r2 | Story R2 | shelf 1 | 10 words | reserve | mark neither | awaiting review",
      "",
      "Shelf counts",
      "Shelf 1 (1 minute): 1 reviewed, 4 awaiting review, 1 rejected, 1 held back, 0 in reserve",
      "Shelf 3 (3 minutes): 0 reviewed, 1 awaiting review, 0 rejected, 0 held back, 0 in reserve",
      "Shelf 5 (5 minutes): 0 reviewed, 0 awaiting review, 0 rejected, 0 held back, 0 in reserve",
      "",
      "Shelf 1 (1 minute) is thin: 5 active stories, 10 wanted.",
      "Shelf 3 (3 minutes) is thin: 1 active story, 10 wanted.",
      "Shelf 5 (5 minutes) is thin: 0 active stories, 10 wanted.",
      "Shelf 1 (1 minute) has no ghost story.",
      "Shelf 5 (5 minutes) has no ghost story.",
      "Shelf 1 (1 minute) has 0 dark tales, 4 wanted.",
      "Shelf 3 (3 minutes) has 1 dark tale, 4 wanted.",
      "Shelf 5 (5 minutes) has 0 dark tales, 4 wanted.",
      SLUR_NOTICE_TEXT,
      "",
    ].join("\n");
    const data = dataSet();
    expect(statusReport(data, SLUR_LIST)).toBe(expected);
    expect(statusReport(data, SLUR_LIST)).toBe(expected);
  });

  it("names the author in the reasons of a held-back story, and drops the slur notice once the list is read", () => {
    const base = fakeRecord({ id: "g", text: textOfWords(10, "g") });
    const held = {
      ...base,
      facts: { ...base.facts, authors: [{ ...(base.facts.authors[0] as (typeof base.facts.authors)[number]), name: "Wilhelm Grimm", died: 1956 }] },
    };
    const text = statusReport({ records: [held], reviews: [], rejections: [] }, { ...SLUR_LIST, reviewedBy: "Tony", reviewedOn: "2026-12-02" });
    expect(text).toContain("held back (author death year (Wilhelm Grimm) is 1956 or later)");
    expect(text).not.toContain("slur list");
  });
});
