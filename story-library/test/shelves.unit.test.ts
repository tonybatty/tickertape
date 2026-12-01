import { describe, expect, it } from "vitest";
import { SLUR_LIST } from "../src/data/slurs.js";
import { shelfReport } from "../src/shelves.js";
import { SLUR_NOTICE_TEXT, fakeDataSet } from "./fakes/dataset.js";

describe("shelfReport example", () => {
  it("matches the expected text exactly", () => {
    const expected = [
      "Shelf report",
      "",
      "Shelf 1 (1 minute), up to 250 words",
      "  Active: 4 of 4 wanted",
      "  Release build: 1 reviewed",
      "  Local build only: 3 awaiting review",
      "  Rejected: 1. Held back: 1. In reserve: 1.",
      "  Ghost stories: no ghost story on this shelf",
      "",
      "Shelf 3 (3 minutes), 251 to 750 words",
      "  Active: 1 of 4 wanted",
      "  Release build: this shelf would be empty in the release build",
      "  Local build only: 1 awaiting review",
      "  Rejected: 0. Held back: 0. In reserve: 0.",
      "  Ghost stories: s3",
      "  Thin: 1 active story, 4 wanted",
      "",
      "Shelf 5 (5 minutes), 751 to 1,250 words",
      "  Active: 0 of 4 wanted",
      "  Release build: this shelf would be empty in the release build",
      "  Local build only: 0 awaiting review",
      "  Rejected: 0. Held back: 0. In reserve: 0.",
      "  Ghost stories: no ghost story on this shelf",
      "  Thin: 0 active stories, 4 wanted",
      "",
      "Held back",
      "  d: edition year is 1931 or later",
      "",
      "Review next, in the order the release build needs them",
      "  b (shelf 1)",
      "  e (shelf 1)",
      "  r1 (shelf 1)",
      "  s3 (shelf 3)",
      "",
      SLUR_NOTICE_TEXT,
      "",
    ].join("\n");
    const data = fakeDataSet();
    expect(shelfReport(data, SLUR_LIST)).toBe(expected);
    expect(shelfReport(data, SLUR_LIST)).toBe(expected);
  });
});
