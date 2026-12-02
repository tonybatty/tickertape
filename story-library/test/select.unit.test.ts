import { describe, expect, it } from "vitest";
import { activeStories, selectStories } from "../src/select.js";
import type { Rejection, Review, StoryRecord } from "../src/types.js";
import { fakeHash, fakeRecord, textOfWords } from "./fakes/records.js";

const reject = (id: string): Rejection => ({ id, reviewer: "Tony", date: "2026-12-02", reason: "No." });
const reviewOf = (r: StoryRecord): Review => ({
  id: r.id,
  reviewer: "Tony",
  date: "2026-12-02",
  textHash: r.textHash,
  mark: r.mark,
  markReason: r.markReason,
});

// Shelf 1: ten first choice (f1..f10) and two reserve (r1, r2).
function shelfOne(): StoryRecord[] {
  const text = (tag: string): string => textOfWords(10, tag);
  return [
    ...Array.from({ length: 10 }, (_, i) => fakeRecord({ id: `f${i + 1}`, order: i + 1, text: text(`f${i + 1}`) })),
    fakeRecord({ id: "r1", order: 1, selection: "reserve", text: text("r1") }),
    fakeRecord({ id: "r2", order: 2, selection: "reserve", text: text("r2") }),
  ];
}
const ids = (records: readonly { id: string }[]): string[] => records.map((r) => r.id);
const firsts = (from: number, to: number): string[] => Array.from({ length: to - from + 1 }, (_, i) => `f${from + i}`);

describe("activeStories examples", () => {
  it("keeps the first choices and no reserve when all ten are eligible", () => {
    expect(ids(activeStories(shelfOne(), []))).toEqual(firsts(1, 10));
  });

  it("moves reserves up, in order, as first choices are rejected", () => {
    expect(ids(activeStories(shelfOne(), [reject("f2")]))).toEqual(["f1", ...firsts(3, 10), "r1"]);
    expect(ids(activeStories(shelfOne(), [reject("f2"), reject("f3")]))).toEqual(["f1", ...firsts(4, 10), "r1", "r2"]);
  });

  it("leaves nine stories when three are rejected and the reserves are used", () => {
    expect(ids(activeStories(shelfOne(), [reject("f1"), reject("f2"), reject("f3")]))).toEqual([...firsts(4, 10), "r1", "r2"]);
  });

  it("replaces a held-back first choice", () => {
    const records = shelfOne();
    const held = fakeRecord({ ...records[0] as StoryRecord, unprintable: ["U+2603"] });
    expect(ids(activeStories([held, ...records.slice(1)], []))).toEqual([...firsts(2, 10), "r1"]);
  });
});

describe("selectStories examples", () => {
  it("keeps a reviewed reserve out while ten first choices are eligible", () => {
    const records = shelfOne();
    const reviews = [reviewOf(records[10] as StoryRecord)];
    const stories = selectStories({ records, reviews, rejections: [] }, { release: false });
    expect(ids(stories)).toEqual(firsts(1, 10));
    expect(selectStories({ records, reviews, rejections: [] }, { release: true })).toEqual([]);
  });

  it("returns awaiting-review when the text changed after a review", () => {
    const records = shelfOne();
    const review = reviewOf(records[0] as StoryRecord);
    const text = `${records[0]?.text} more`;
    const edited = [{ ...(records[0] as StoryRecord), text, textHash: fakeHash(text) }, ...records.slice(1)];
    const stories = selectStories({ records: edited, reviews: [review], rejections: [] }, { release: false });
    expect(stories.find((s) => s.id === "f1")?.status).toBe("awaiting-review");
  });

  it("orders shelf, then ghost, dark, neither, then first before reserve, then order", () => {
    const three = (id: string, over: Partial<StoryRecord>): StoryRecord =>
      fakeRecord({ id, text: textOfWords(260, id), ...over });
    const records = [
      three("c", { order: 2 }),
      three("b", { order: 1 }),
      three("g", { order: 3, mark: "ghost", markReason: "Yes. A ghost." }),
      three("d", { order: 4, mark: "dark", markReason: "Dark. A grave." }),
      fakeRecord({ id: "a", order: 1, text: textOfWords(10, "a") }),
      three("r", { order: 1, selection: "reserve" }),
    ];
    const stories = selectStories({ records, reviews: [], rejections: [] }, { release: false });
    expect(ids(stories)).toEqual(["a", "g", "d", "b", "c", "r"]);
    expect(stories.map((s) => s.shelf)).toEqual([1, 3, 3, 3, 3, 3]);
  });
});
