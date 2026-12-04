// Feature: morning-paper, Property 18: The budget cuts in Tony's order and keeps what must stay (second half)
import { PROFILE_58MM } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { count, inputArb, squash } from "../support.js";

describe("Property 18: The budget cuts in Tony's order and keeps what must stay", () => {
  it("keeps protected Sections, removes nothing within budget and reports the overrun", () => {
    fc.assert(
      fc.property(inputArb, fc.integer({ min: 1, max: 120 }), (input, budgetCm) => {
        const r = buildPaper({ ...input, budgetCm }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.text);
        expect(text).toContain(squash(input.haunt ? "The Daily Haunt" : "The Morning Paper"));
        expect(text).toContain(squash("Fancy a story?"));
        for (const todo of input.todos) expect(text).toContain(squash(todo));
        if (input.weather !== null) expect(text).toContain(squash("Weather data by Open-Meteo.com"));
        if (input.news !== null) expect(text).toContain(squash("News from Wikipedia"));
        // onThisDay is the first the budget removes: when anything was removed, it was removed first.
        const removed = r.fits.filter((f) => f.reason === "Over the length budget.").map((f) => f.part);
        // The riddle and the tarot card go before onThisDay (spec paper-extras), so they do not count here.
        const older = removed.filter((part) => part !== "riddle" && part !== "tarot" && part !== "saying");
        if (older.length > 0 && input.news?.data.onThisDay) expect(removed).toContain("onThisDay");
        if (removed.includes("onThisDay")) {
          // A short text can sit inside other words ("er." in "december."), so compare with the paper built without it.
          const news = input.news!;
          const without = buildPaper({ ...input, news: { ...news, data: { ...news.data, onThisDay: null } }, budgetCm: 10000 }, PROFILE_58MM, realKit, CAPS_NONE);
          const needle = squash(news.data.onThisDay!.text);
          expect(without.ok).toBe(true);
          if (without.ok) expect(count(text, needle)).toBeLessThanOrEqual(count(squash(without.text), needle));
        }
        if (input.note.trim() !== "") expect(text).toContain(squash(input.note.trim()));
        const unreduced = buildPaper({ ...input, budgetCm: 10000 }, PROFILE_58MM, realKit, CAPS_NONE);
        // Exact millimetres, as the builder measures: lengthCm is rounded to 0.1 cm and can read as fitting when it does not.
        if (unreduced.ok && unreduced.page.totalLengthMm <= budgetCm * 10) {
          expect(r.fits.every((f) => f.reason !== "Over the length budget.")).toBe(true);
        }
        if (r.lengthCm <= budgetCm) expect(r.overBudget).toBeNull();
        else expect(r.overBudget).toBe(Math.round((r.lengthCm - budgetCm) * 10) / 10);
        expect(buildPaper({ ...input, budgetCm }, PROFILE_58MM, realKit, CAPS_NONE)).toEqual(r);
      }),
      { numRuns: 100 },
    );
    // 100 full paper builds took 10.7 s once under a full parallel run; the 5 s default is too tight.
  }, 60_000);
});
