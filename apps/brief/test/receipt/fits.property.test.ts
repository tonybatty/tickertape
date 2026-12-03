// Feature: morning-paper, Property 19: The Fits tell the truth
import { PROFILE_58MM } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { dateInWords } from "../../src/receipt/date.js";
import { riddleFor, sayingFor } from "../../src/receipt/extras/picks.js";
import { pickStory } from "../../src/receipt/story.js";
import type { PaperInput, SectionId } from "../../src/receipt/types.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { inputArb, squash } from "../support.js";

/** A piece of text that only that Section prints. */
const marker: Partial<Record<SectionId, (i: PaperInput) => string | null>> = {
  masthead: (i) => dateInWords(i.date),
  weather: (i) => (i.weather === null ? null : "Weather data by Open-Meteo.com"),
  news: (i) => (i.news === null ? null : "News from Wikipedia"),
  onThisDay: (i) => (i.news?.data.onThisDay ? `On this day in ${i.news.data.onThisDay.year}:` : null),
  sky: (i) => (i.haunt ? "The Dark Hours" : "The Sky"),
  moon: () => "percent lit",
  tarot: (i) => (i.haunt ? "For amusement only." : null),
  riddle: (i) => riddleFor(i.date).text.split("\n")[0] ?? null,
  saying: (i) => (i.haunt ? null : sayingFor(i.date).text),
  sudoku: () => "Sudoku",
  story: (i) => pickStory(i.date, i.stories)?.text ?? null,
  storyStub: () => "Another story?",
  note: (i) => (i.note.trim() === "" ? null : i.note.trim()),
  todos: (i) => i.todos[0] ?? null,
};

describe("Property 19: The Fits tell the truth", () => {
  it("is left-out exactly when the Section's text is missing", () => {
    fc.assert(
      fc.property(inputArb, fc.integer({ min: 1, max: 120 }), (input, budgetCm) => {
        const r = buildPaper({ ...input, budgetCm }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.text);
        for (const fit of r.fits) {
          const m = marker[fit.part]?.(input);
          const present = m === null || m === undefined ? false : text.includes(squash(m));
          expect(fit.state === "left-out", fit.part).toBe(!present);
          if (fit.state !== "full") expect(fit.reason).toMatch(/\S/);
        }
      }),
      { numRuns: 100 },
    );
  });
});
