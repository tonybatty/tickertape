// Feature: morning-paper, Property 20: The Daily Haunt changes only what it should
import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { readFileSync, readdirSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import type { PaperResult, SectionId } from "../../src/receipt/types.js";
import { pickStory, storyLines } from "../../src/receipt/story.js";
import { WORDS } from "../../src/receipt/words.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { FAKE_STORIES } from "../fakes/stories.js";
import { baseInput, inputArb } from "../support.js";

const SAME: readonly SectionId[] = ["weather", "news", "onThisDay", "sudoku", "story", "storyStub", "note"];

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

/** The whole story section of a paper's text: from its heading to the end of its credit line, white space made single. */
function storySection(text: string): string {
  const flat = text.replace(/\s+/g, " ");
  const from = flat.indexOf(WORDS.storyHeading);
  const credit = flat.indexOf("Public domain.", from);
  expect(from, "the story heading").toBeGreaterThanOrEqual(0);
  expect(credit, "the story credit").toBeGreaterThan(from);
  return flat.slice(from, credit + "Public domain.".length);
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
        // The words set inside pictures are not in the document's text, and the Haunt sets the to-dos in coffin pictures.
        for (const todo of input.todos) {
          expect(off.text.toLowerCase()).toContain(todo.toLowerCase());
          expect(on.text.toLowerCase()).toContain(todo.toLowerCase());
        }
        // The same story, word for word, in both. A story is left out only when no one-minute story is stored.
        const left = off.fits.find((f) => f.part === "story")!.state === "left-out";
        expect(left).toBe(!input.stories.some((st) => st.shelf === 1));
        if (!left) expect(storySection(on.text)).toBe(storySection(off.text));
        expect(off.text).not.toContain("The Dark Hours");
        expect(off.text).not.toMatch(/nights? until|Tonight is/);
        expect(off.fits.find((f) => f.part === "moon")).toEqual({ part: "moon", state: "left-out", reason: "Only in the Daily Haunt." });
        // The Halloween skin sets titles in capitals, so compare without case.
        expect(on.text.toLowerCase()).toContain("the daily haunt");
        expect(on.text.toLowerCase()).toContain("the dark hours");
        expect(on.text).toMatch(/nights? until|Tonight is/);
        expect(on.fits.find((f) => f.part === "moon")!.state).toBe("full");
        // The Haunt never changes which story is chosen, or whether it fits.
        expect(on.fits.find((f) => f.part === "story")).toEqual(off.fits.find((f) => f.part === "story"));
      }),
      { numRuns: 100 },
    );
  });

  it("sets the same whole story in the Haunt and the everyday paper on fixed dates, at both widths", () => {
    const dates = ["2026-10-31", "2026-11-01", "2026-12-01", "2026-12-24", "2027-01-15", "2027-03-02", "2027-06-21", "2027-09-09"] as const;
    for (const date of dates) {
      for (const profile of [PROFILE_58MM, PROFILE_80MM]) {
        const input = baseInput({ date, stories: FAKE_STORIES, budgetCm: 500 });
        const off = buildPaper({ ...input, haunt: false }, profile, realKit, CAPS_NONE);
        const on = buildPaper({ ...input, haunt: true }, profile, realKit, CAPS_NONE);
        if (!off.ok || !on.ok) throw new Error(`${date}: the paper did not build`);
        const picked = pickStory(date, FAKE_STORIES)!;
        const section = storySection(off.text);
        expect(storySection(on.text), date).toBe(section);
        // Every paragraph of the chosen story is in it, whole.
        for (const paragraph of storyLines(picked).paragraphs) expect(section, date).toContain(paragraph);
        expect(section, date).toContain(picked.title);
      }
    }
  });

  it("never tests a skin's id in the app", () => {
    const dir = new URL("../../src/", import.meta.url);
    const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(/skin\??\.id|\.id\s*===\s*["'](everyday|halloween)/.test(readFileSync(new URL(f, dir), "utf8")), f).toBe(false);
  });
});
