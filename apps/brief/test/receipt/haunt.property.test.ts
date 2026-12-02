// Feature: morning-paper, Property 20: The Daily Haunt changes only what it should
import { PROFILE_58MM } from "@tickertape/core";
import { readFileSync, readdirSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import type { PaperResult, SectionId } from "../../src/receipt/types.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { inputArb } from "../support.js";

const SAME: readonly SectionId[] = ["weather", "news", "onThisDay", "sudoku", "storyStub", "note", "todos"];

/** The words of each top-level Section, by id, read from the document's text runs. */
function words(r: PaperResult): Map<string, string> {
  const out = new Map<string, string>();
  if (!r.ok) return out;
  const texts = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.flatMap(texts)
      : typeof v === "object" && v !== null
        ? Object.entries(v).flatMap(([k, x]) => (k === "text" && typeof x === "string" ? [x] : k === "image" || k === "variants" ? [] : texts(x)))
        : [];
  // A run made only of a skin's marks (rules, perforations) is the skin, not words.
  const MARKS_ONLY = /^[\s\-=#*x~^/\\{}]*$/;
  r.fits
    .filter((f) => f.state !== "left-out")
    .forEach((f, i) =>
      out.set(
        f.part,
        texts(r.document.parts[i])
          .filter((t) => !MARKS_ONLY.test(t))
          .join(" ")
          .toLowerCase(),
      ),
    );
  return out;
}

describe("Property 20: The Daily Haunt changes only what it should", () => {
  it("keeps the other Sections' words and changes the title, the sky, the moon, the countdown and the story rule", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const off = buildPaper({ ...input, haunt: false, budgetCm: 500 }, PROFILE_58MM, realKit, CAPS_NONE);
        const on = buildPaper({ ...input, haunt: true, budgetCm: 500 }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(off.ok && on.ok).toBe(true);
        if (!off.ok || !on.ok) return;
        const a = words(off);
        const b = words(on);
        for (const id of SAME) expect(b.get(id), id).toBe(a.get(id));
        expect(off.page.plainText).not.toContain("The Dark Hours");
        expect(off.page.plainText).not.toMatch(/nights? until|Tonight is/);
        expect(off.fits.find((f) => f.part === "moon")).toEqual({ part: "moon", state: "left-out", reason: "Only in the Daily Haunt." });
        // The Halloween skin sets titles in capitals, so compare without case.
        expect(on.page.plainText.toLowerCase()).toContain("the daily haunt");
        expect(on.page.plainText.toLowerCase()).toContain("the dark hours");
        expect(on.page.plainText).toMatch(/nights? until|Tonight is/);
        expect(on.fits.find((f) => f.part === "moon")!.state).toBe("full");
        if (!input.stories.some((s) => s.shelf === 1 && s.mark === "ghost")) {
          expect(on.fits.find((f) => f.part === "story")).toEqual({ part: "story", state: "left-out", reason: "No one-minute ghost story." });
        }
      }),
      { numRuns: 100 },
    );
  });

  it("never tests a skin's id in the app", () => {
    const dir = new URL("../../src/", import.meta.url);
    const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(/skin\??\.id|\.id\s*===\s*["'](everyday|halloween)/.test(readFileSync(new URL(f, dir), "utf8")), f).toBe(false);
  });
});
