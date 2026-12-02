import { describe, expect, it } from "vitest";
import { checkLibrary, checkReport } from "../src/check.js";
import { SLUR_LIST, type SlurList } from "../src/data/slurs.js";
import { SLUR_NOTICE_TEXT, fakeDataSet } from "./fakes/dataset.js";
import { fakeHash, fakeRecord } from "./fakes/records.js";

const font: ReadonlySet<string> = new Set([..."abcdefghijklmnopqrstuvwxyz0123456789 .,"]);
const options = (release: boolean) => ({ release, font, sha256: fakeHash });
const read: SlurList = { ...SLUR_LIST, reviewedBy: "Tony", reviewedOn: "2026-12-02" };

const EMPTY_3 = [
  "Shelf 3 (3 minutes) would be empty in the release build.",
  "  1. Read one of these in the local build: s3.",
  "  2. Run `pnpm stories:review <id>` for each story you have read.",
].join("\n");
const EMPTY_5 = [
  "Shelf 5 (5 minutes) would be empty in the release build.",
  "  1. No story on this shelf is waiting for review. Add a story with pnpm stories:fetch, or take one off the rejected list in story-library/src/data/rejections.ts.",
  "  2. Run `pnpm stories:review <id>` for each story you have read.",
].join("\n");

describe("checkReport examples", () => {
  it("matches the expected text for --release, shelf messages before the slur message", () => {
    const text = checkReport(checkLibrary(fakeDataSet(), SLUR_LIST, options(true)));
    expect(text).toBe(
      [
        EMPTY_3,
        "",
        EMPTY_5,
        "",
        SLUR_NOTICE_TEXT,
        "",
        "Notices",
        "- Held back: d: edition year is 1931 or later",
        "- Awaiting review: b, e, r1, r2, s3",
        "- Shelf 1 (1 minute) has no ghost story in the release build.",
        "- Shelf 3 (3 minutes) has no ghost story in the release build.",
        "- Shelf 5 (5 minutes) has no ghost story in the release build.",
        "- Shelf 1 (1 minute) has 0 dark tales in the release build, 4 wanted.",
        "- Shelf 3 (3 minutes) has 0 dark tales in the release build, 4 wanted.",
        "- Shelf 5 (5 minutes) has 0 dark tales in the release build, 4 wanted.",
        "",
      ].join("\n"),
    );
    expect(checkReport(checkLibrary(fakeDataSet(), SLUR_LIST, options(true)))).toBe(text);
  });

  it("gives only notices, and exit code 0, without --release", () => {
    const result = checkLibrary(fakeDataSet(), SLUR_LIST, options(false));
    expect(result.exitCode).toBe(0);
    expect(checkReport(result)).toBe(
      [
        "The library is sound.",
        "",
        "Notices",
        "- Held back: d: edition year is 1931 or later",
        "- Awaiting review: b, e, r1, r2, s3",
        `- ${SLUR_NOTICE_TEXT}`,
        "",
      ].join("\n"),
    );
  });

  it("fails --release with the slur message when reviewedBy is null", () => {
    const result = checkLibrary(fakeDataSet(), SLUR_LIST, options(true));
    expect(result.exitCode).toBe(1);
    expect(result.problems).toContain(SLUR_NOTICE_TEXT);
    expect(checkLibrary(fakeDataSet(), read, options(true)).problems).not.toContain(SLUR_NOTICE_TEXT);
  });

  it("passes a screening hit that is in exceptions, and lists it", () => {
    const record = fakeRecord({ id: "g", text: "one zzorp two" });
    const slurs: SlurList = {
      ...read,
      terms: ["zzorp"],
      exceptions: [{ id: "g", term: "zzorp", reason: "A harmless word here.", approvedBy: "Tony" }],
    };
    const result = checkLibrary({ records: [record], reviews: [], rejections: [] }, slurs, options(false));
    expect(result.exitCode).toBe(0);
    expect(result.notices).toContain('Screening exception: g, "zzorp": A harmless word here. (approved by Tony)');
  });

  it("names the story, the word and the line of a screening hit, and says the text is unchanged", () => {
    const record = fakeRecord({ id: "g", text: "one\ntwo zzorp" });
    const result = checkLibrary({ records: [record], reviews: [], rejections: [] }, { ...read, terms: ["zzorp"] }, options(false));
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toContain("Story g: line 2");
    expect(result.problems[0]).toContain("The text has not been changed.");
  });
});
