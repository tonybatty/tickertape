import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkLibrary } from "../src/check.js";
import { SLUR_LIST } from "../src/data/slurs.js";
import type { StoryRecord } from "../src/types.js";
import { fakeHash, fakeRecord } from "./fakes/records.js";

const font: ReadonlySet<string> = new Set([..."abcdefghijklmnopqrstuvwxyz0123456789 .,"]);
const options = { release: false, font, sha256: fakeHash };
const problemsFor = (record: StoryRecord): string[] =>
  checkLibrary({ records: [record], reviews: [], rejections: [] }, SLUR_LIST, options).problems;

describe("the mark of a story", () => {
  it("Property 1: A mark is always valid", () => {
    // Feature: dark-tales, Property 1: A mark is always valid
    const marks = fc.oneof(fc.constantFrom("ghost", "dark", "neither"), fc.constantFrom("Ghost", "yes", "", "ghost "), fc.string({ maxLength: 6 }));
    const reasons = fc.oneof(
      fc.constantFrom("Yes. A ghost.", "Dark. A grave.", "", "   ", "two\nlines", "one\rline", "x".repeat(200), "x".repeat(201)),
      fc.string({ maxLength: 30 }),
    );
    fc.assert(
      fc.property(marks, reasons, (mark, reason) => {
        const record = fakeRecord({ id: "m", mark: mark as StoryRecord["mark"], markReason: reason });
        const problems = problemsFor(record).filter((p) => p.startsWith("Story m:"));
        const markOk = mark === "ghost" || mark === "dark" || mark === "neither";
        const reasonOk = reason.trim() !== "" && !/[\r\n]/.test(reason) && reason.length <= 200;
        const markProblems = problems.filter((p) => p.includes("the mark \""));
        const reasonProblems = problems.filter((p) => p.includes("the mark line must be one"));
        return (markOk ? markProblems.length === 0 : markProblems.length === 1) && (reasonOk ? reasonProblems.length === 0 : reasonProblems.length === 1);
      }),
      { numRuns: 200 },
    );
  });

  it("names the story and the field in the message", () => {
    const problems = problemsFor(fakeRecord({ id: "bad-one", mark: "spooky" as StoryRecord["mark"], markReason: "x" }));
    expect(problems.join("\n")).toContain("Story bad-one: the mark \"spooky\" is not ghost, dark or neither. Fix mark in picks.ts");
    const reason = problemsFor(fakeRecord({ id: "bad-two", mark: "dark", markReason: "" }));
    expect(reason.join("\n")).toContain("Story bad-two: the mark line must be one non-empty line of at most 200 characters. Fix markReason in picks.ts");
  });

  it("accepts all three marks with a good line", () => {
    for (const mark of ["ghost", "dark", "neither"] as const) {
      expect(problemsFor(fakeRecord({ id: "ok", mark, markReason: "A fine reason." }))).toEqual([]);
    }
  });
});
