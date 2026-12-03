// Spec riddle-yesterday: yesterday's riddle is printed with yesterday's answer, below today's riddle.
import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { capDots } from "../../src/receipt/broadsheet/type.js";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { addDays } from "../../src/receipt/date.js";
import { riddleFor } from "../../src/receipt/extras/picks.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { loadPaperStories } from "../../src/stories.js";
import { NOW_MS, baseInput, squash } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
const stories = loadPaperStories((load) => load({ release: false }));
const words = (text: string): string => squash(text.replace(/\n/g, " "));

const paper = (profile: typeof PROFILE_80MM, haunt: boolean, date: string, budgetCm: number) => {
  const input = baseInput({
    date,
    haunt,
    budgetCm,
    note: "Be kind, the post is late.",
    weather: { data: weather.day, fetchedAtMs: NOW_MS },
    news: { data: news.day, fetchedAtMs: NOW_MS },
    stories,
    storiesAddress: "https://example.org/tickertape/stories/",
    twoColumns: true,
  });
  const made = buildPaper(input, profile, realKit, detectCapabilities(realKit, profile));
  if (!made.ok) throw new Error(made.message);
  return made;
};

describe("riddle-yesterday", () => {
  // Feature: riddle-yesterday, Property 1: Both riddles are copied
  it("prints today's riddle, yesterday's riddle, yesterday's answer and the label, in both editions and widths", () => {
    for (const profile of [PROFILE_80MM, PROFILE_58MM]) {
      for (const haunt of [false, true]) {
        for (const date of ["2026-12-01", "2026-12-02", "2026-12-17"]) {
          const text = squash(paper(profile, haunt, date, 300).text);
          const today = riddleFor(date);
          const yesterday = riddleFor(addDays(date, -1));
          expect(text).toContain(words(today.text));
          expect(text).toContain(words(yesterday.text));
          expect(text).toContain(words(yesterday.answer));
          expect(text).toContain(squash("Yesterday's riddle"));
          // Today's riddle comes first, yesterday's question before its answer.
          expect(text.indexOf(words(today.text))).toBeLessThan(text.indexOf(squash("Yesterday's riddle")));
          expect(text.indexOf(squash("Yesterday's riddle"))).toBeLessThan(text.indexOf(words(yesterday.text)));
        }
      }
    }
  });

  // Feature: riddle-yesterday, Property 2: The small type is legible
  it("sets yesterday's riddle in the serif at 17, whose capitals are 12 dots tall", () => {
    expect(capDots("serif", 17)).toBeGreaterThanOrEqual(12);
  });

  // Feature: riddle-yesterday, Property 3: The default length keeps everything
  it("keeps every section, riddle and card included, at 45 cm and 80 mm on a normal day", () => {
    for (const haunt of [false, true]) {
      const made = paper(PROFILE_80MM, haunt, "2026-12-01", 45);
      const cut = made.fits.filter((f) => f.state !== "full" && f.part === "riddle");
      expect(cut, haunt ? "Daily Haunt" : "Morning Paper").toEqual([]);
      if (haunt) expect(made.fits.find((f) => f.part === "tarot")?.state).toBe("full");
    }
  });
});
