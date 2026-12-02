import { describe, expect, it } from "vitest";
import { checkLibrary, checkReport } from "../src/check.js";
import { fakeDataSet } from "./fakes/dataset.js";
import { fakeHash } from "./fakes/records.js";

const font: ReadonlySet<string> = new Set([..."abcdefghijklmnopqrstuvwxyz0123456789 .,"]);
const options = (release: boolean) => ({ release, font, sha256: fakeHash });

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
  it("matches the expected text for --release", () => {
    const text = checkReport(checkLibrary(fakeDataSet(), options(true)));
    expect(text).toBe(
      [
        EMPTY_3,
        "",
        EMPTY_5,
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
    expect(checkReport(checkLibrary(fakeDataSet(), options(true)))).toBe(text);
  });

  it("gives only notices, and exit code 0, without --release", () => {
    const result = checkLibrary(fakeDataSet(), options(false));
    expect(result.exitCode).toBe(0);
    expect(checkReport(result)).toBe(
      [
        "The library is sound.",
        "",
        "Notices",
        "- Held back: d: edition year is 1931 or later",
        "- Awaiting review: b, e, r1, r2, s3",
        "",
      ].join("\n"),
    );
  });
});
