// Feature: two-columns. The story of the Morning Paper in two columns at 80 mm. The tests set the choice themselves,
// so they hold whatever TWO_COLUMNS_ON says.
import { PROFILE_58MM, PROFILE_80MM, columnWidth, columnsFit, inkReport, render, type DeviceProfile } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { addDays } from "../../src/receipt/date.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { pickStory, storyLines } from "../../src/receipt/story.js";
import { loadPaperStories } from "../../src/stories.js";
import { baseInput, NOW_MS, PROFILES, squash } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
const stories = loadPaperStories((load) => load({ release: false }));

const input = (haunt: boolean, date: string, twoColumns: boolean) =>
  baseInput({
    date,
    haunt,
    twoColumns,
    budgetCm: 35,
    note: "Be kind, the post is late.",
    weather: { data: weather.day, fetchedAtMs: NOW_MS },
    news: { data: news.day, fetchedAtMs: NOW_MS },
    stories: [...stories],
    storiesAddress: "https://tonybatty.github.io/tickertape/stories/",
  });

const paperAt = (profile: DeviceProfile, haunt: boolean, date: string, twoColumns: boolean) => {
  const r = buildPaper(input(haunt, date, twoColumns), profile, realKit, detectCapabilities(realKit, profile));
  if (!r.ok) throw new Error(r.message);
  return r;
};
const DATES = Array.from({ length: 12 }, (_, i) => addDays("2026-12-01", i * 5));

describe("the Morning Paper story in two columns", () => {
  // Feature: two-columns, Property 4: Same words. Validates: Requirements 1.5, 7.1
  it("Property 4: the words of the paper are the same in one and two columns", () => {
    for (const date of DATES) {
      const one = paperAt(PROFILE_80MM, false, date, false);
      const two = paperAt(PROFILE_80MM, false, date, true);
      expect(squash(two.text), date).toBe(squash(one.text));
      const story = pickStory(date, stories)!;
      for (const p of storyLines(story).paragraphs) expect(squash(two.text)).toContain(squash(p).slice(0, 40));
    }
  }, 120_000);

  it("the two columns change the picture of the story at 80 mm", () => {
    const date = DATES[0]!;
    const one = paperAt(PROFILE_80MM, false, date, false);
    const two = paperAt(PROFILE_80MM, false, date, true);
    expect(JSON.stringify(two.document)).not.toBe(JSON.stringify(one.document));
  });

  // Feature: two-columns, Property 7: 58 mm is one column. Validates: Requirement 5.1
  it("Property 7: 58 mm and 72 mm paper are the same with the choice on or off", () => {
    for (const profile of [PROFILES[0]!, PROFILES[1]!]) {
      const one = paperAt(profile, false, DATES[0]!, false);
      const two = paperAt(profile, false, DATES[0]!, true);
      expect(JSON.stringify(two.document)).toBe(JSON.stringify(one.document));
    }
  });

  // Feature: two-columns, Property 9: Limits. Validates: Requirements 2.2, 6.1
  it("Property 9: 80 mm paper in two columns is at most 35 cm, inside the ink limit, and keeps every section it kept", () => {
    for (const date of DATES) {
      for (const haunt of [false, true]) {
        const one = paperAt(PROFILE_80MM, haunt, date, false);
        const two = paperAt(PROFILE_80MM, haunt, date, true);
        expect(two.lengthCm, `${date} ${haunt}`).toBeLessThanOrEqual(35);
        const cut = (r: typeof one, extras: boolean): string[] => r.fits.filter((f) => f.state !== "full" && (f.part === "riddle" || f.part === "tarot" || f.part === "saying") === extras).map((f) => f.part);
        expect(cut(two, false)).toEqual(cut(one, false));
        // The riddle and tarot go first (spec paper-extras), and two columns are shorter, so they may stay where one column cut them.
        for (const part of cut(two, true)) expect(cut(one, true)).toContain(part);
        const drawn = render(two.page, PROFILE_80MM.printer);
        if (!drawn.ok) throw new Error(drawn.error.message);
        expect(inkReport(drawn.bitmap).withinLimit, `${date} ${haunt}`).toBe(true);
      }
    }
  }, 120_000);

  // Feature: two-columns, Property 8: Legibility. Validates: Requirements 4.1, 4.3
  it("Property 8: a column of the paper holds 28 characters at 80 mm, and 72 mm paper would not", () => {
    expect(columnsFit("serif", 19, 552)).toBe(true);
    expect(columnWidth(552)).toBeGreaterThan(250);
    expect(columnsFit("serif", 19, 352)).toBe(false);
  });
});
