import { createHash } from "node:crypto";
import { bodyFont } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { checkLibrary } from "../src/check.js";
import { STORIES } from "../src/data/index.js";
import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { SLUR_LIST } from "../src/data/slurs.js";
import { selectStories } from "../src/select.js";
import { statusOf } from "../src/status.js";
import { countWords, shelfFor } from "../src/words.js";
import { FIRST_CHOICE } from "./fakes/real-lists.js";

// These tests never assert how many reviews or rejections are committed, so they keep passing after Tony
// records some. Tests of what is chosen use empty lists passed in as arguments.
const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");
const options = (release: boolean) => ({ release, font: bodyFont.characters, sha256 });
const EMPTY = { records: STORIES, reviews: [], rejections: [] };

describe("the real library", () => {
  it("(a) has nothing in the release build and 30 awaiting stories locally, in the order of dark-tales Requirement 4.1", () => {
    expect(selectStories(EMPTY, { release: true })).toEqual([]);
    const local = selectStories(EMPTY, { release: false });
    expect(local).toHaveLength(30);
    expect(local.every((s) => s.status === "awaiting-review")).toBe(true);
    for (const shelf of [1, 3, 5]) expect(local.filter((s) => s.shelf === shelf)).toHaveLength(10);
    // Shelf 1, 3, 5; inside a shelf ghost, dark, neither; then first choice (all ten are first choice) by `order`.
    const rank = { ghost: 0, dark: 1, neither: 2 } as const;
    const expected = ([1, 3, 5] as const).flatMap((shelf) =>
      STORIES.filter((r) => r.selection === "first" && shelfFor(countWords(r.text)) === shelf)
        .sort((x, y) => rank[x.mark] - rank[y.mark] || x.order - y.order)
        .map((r) => r.id),
    );
    expect(local.map((s) => s.id)).toEqual(expected);
    expect(new Set(local.map((s) => s.id))).toEqual(new Set(([1, 3, 5] as const).flatMap((shelf) => FIRST_CHOICE[shelf])));
  });

  it("(b) fails the release check with empty reviews and names shelves 1, 3 and 5", () => {
    const result = checkLibrary(EMPTY, SLUR_LIST, options(true));
    expect(result.exitCode).toBe(1);
    expect(result.emptyShelves).toEqual([1, 3, 5]);
  });

  it("(c) passes the local check on the committed data", () => {
    const result = checkLibrary({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }, SLUR_LIST, options(false));
    expect(result.problems).toEqual([]);
    expect(result.exitCode).toBe(0);
  });

  it("(d) keeps the release result inside the local result, all reviewed", () => {
    const data = { records: STORIES, reviews: REVIEWS, rejections: REJECTIONS };
    const release = selectStories(data, { release: true });
    const local = selectStories(data, { release: false });
    for (const story of release) {
      expect(local.find((s) => s.id === story.id)).toEqual(story);
      const record = STORIES.find((r) => r.id === story.id);
      expect(record && statusOf(record, data).kind).toBe("reviewed");
      expect(story.status).toBe("reviewed");
    }
  });
});
