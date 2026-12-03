// Spec fix-pixel-font-leftovers: no line of the Morning Paper prints in the kit's pixel font.
import { PROFILE_58MM, PROFILE_80MM, inkReport, render } from "@tickertape/core";
import fc from "fast-check";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { loadPaperStories } from "../../src/stories.js";
import { NOW_MS, baseInput, squash, todoTextArb } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
const stories = loadPaperStories((load) => load({ release: false }));

const sample = (haunt: boolean, todos = ["Phone the dentist", "Buy milk"]) =>
  baseInput({
    haunt,
    todos,
    budgetCm: 45,
    note: "Be kind, the post is late.",
    weather: { data: weather.day, fetchedAtMs: NOW_MS },
    news: { data: news.day, fetchedAtMs: NOW_MS },
    stories: [...stories],
    storiesAddress: "https://tonybatty.github.io/tickertape/stories/",
  });

const EDITIONS = [false, true] as const;
const WIDTHS = [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const;

describe("no pixel font in the Morning Paper", () => {
  for (const haunt of EDITIONS) {
    for (const [name, profile] of WIDTHS) {
      const label = `${haunt ? "Daily Haunt" : "Morning Paper"}, ${name}`;
      // Spec fix-pixel-font-leftovers, Property 1 and Property 3.
      it(`Property 1 and 3: no text row, under 45 cm (the default, spec paper-calm) and inside the ink limit (${label})`, () => {
        const paper = buildPaper(sample(haunt), profile, realKit, detectCapabilities(realKit, profile));
        expect(paper.ok).toBe(true);
        if (!paper.ok) return;
        const rows = paper.page.placedItems.filter((item) => item.kind === "text").map((item) => item.text);
        expect(rows, label).toEqual([]);
        expect(paper.lengthCm).toBeLessThanOrEqual(45);
        const drawn = render(paper.page, profile.printer);
        expect(drawn.ok && inkReport(drawn.bitmap).withinLimit).toBe(true);
        for (const words of ["The Sick Kite", "by Aesop", "translated by George Fyler Townsend", "From an edition of 1867", "Tuesday 1 December 2026", "Yesterday's answer"]) {
          expect(squash(paper.text), words).toContain(squash(words));
        }
      });
    }
  }

  // Spec fix-pixel-font-leftovers, Property 2.
  it("Property 2: every to-do is kept whole, as a picture in the serif, or as kit text when the serif lacks a character", () => {
    fc.assert(
      fc.property(fc.array(todoTextArb, { minLength: 1, maxLength: 4 }), fc.constantFrom(PROFILE_80MM, PROFILE_58MM), (todos, profile) => {
        const paper = buildPaper(baseInput({ todos }), profile, realKit, detectCapabilities(realKit, profile));
        expect(paper.ok).toBe(true);
        if (!paper.ok) return;
        expect(paper.page.placedItems.filter((item) => item.kind === "text")).toEqual([]);
        const text = squash(paper.text);
        let from = text.length;
        for (const todo of todos) {
          const at = text.lastIndexOf(squash(todo), from);
          expect(at, todo).toBeGreaterThanOrEqual(0);
          from = at - 1;
        }
      }),
      { numRuns: 40 },
    );
    const odd = "Ring \u4e2d\u6587 school";
    const paper = buildPaper(baseInput({ todos: [odd] }), PROFILE_58MM, realKit, detectCapabilities(realKit, PROFILE_58MM));
    expect(paper.ok).toBe(true);
    if (paper.ok) expect(paper.page.placedItems.some((item) => item.kind === "text")).toBe(true);
  });
});
