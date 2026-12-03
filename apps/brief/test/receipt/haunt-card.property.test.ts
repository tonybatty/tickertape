// Feature: haunt-card-priority, Property 1: The card is the last cuttable Section to go in the Daily Haunt
import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { addDays } from "../../src/receipt/date.js";
import { parseNews } from "../../src/receipt/news.js";
import { CUT_ORDER } from "../../src/receipt/sections.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { FAKE_STORIES } from "../fakes/stories.js";
import { NOW_MS, baseInput } from "../support.js";

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(read("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(read("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");

const day = fc.integer({ min: 0, max: 36000 }).map((n) => addDays("2000-01-01", n));
const input = (date: string, haunt: boolean) =>
  baseInput({
    date,
    haunt,
    note: "Be kind, the post is late.",
    weather: { data: weather.day, fetchedAtMs: NOW_MS },
    news: { data: news.day, fetchedAtMs: NOW_MS },
    stories: FAKE_STORIES,
    budgetCm: 35,
  });
const state = (r: ReturnType<typeof buildPaper>, part: string) => (r.ok ? r.fits.find((f) => f.part === part)?.state : undefined);

describe("Property 1: the card is the last cuttable Section to go in the Daily Haunt", () => {
  it("prints the card at 80 mm within 35 cm on any day with the sample weather and news (requirement 1)", () => {
    fc.assert(
      fc.property(day, (date) => {
        const r = buildPaper(input(date, true), PROFILE_80MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(state(r, "tarot"), date).not.toBe("left-out");
        expect(r.lengthCm, date).toBeLessThanOrEqual(35);
        expect(r.overBudget).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it("keeps the card whenever any other cuttable Section is kept, at both widths (requirement 2)", () => {
    fc.assert(
      fc.property(day, fc.constantFrom(PROFILE_58MM, PROFILE_80MM), fc.constantFrom(20, 25, 30, 35, 40), (date, profile, budgetCm) => {
        const r = buildPaper({ ...input(date, true), budgetCm }, profile, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const kept = (id: string) => {
          const s = state(r, id);
          return s !== undefined && s !== "left-out";
        };
        if (!kept("tarot")) for (const id of CUT_ORDER) if (id !== "tarot") expect(kept(id), `${date} ${id}`).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it("cuts the riddle before the card at 58 mm (requirement 3)", () => {
    // Since polish-layout the news headlines are smaller, so at 35 cm the riddle fits too. A shorter paper still cuts the riddle first.
    const at = (budgetCm: number) => buildPaper({ ...input("2026-12-01", true), budgetCm }, PROFILE_58MM, realKit, CAPS_NONE);
    expect(state(at(35), "tarot")).not.toBe("left-out");
    const shorter = [30, 25].map(at).filter((r) => state(r, "riddle") === "left-out");
    expect(shorter.length).toBeGreaterThan(0);
    for (const r of shorter) expect(state(r, "tarot")).not.toBe("left-out");
    // With the short fake stories On this day still fits; with the real library it goes too (records/2026-12-03-polish.md).
  });

  it("leaves the everyday cut order alone: no card, the saying goes first (requirement 4)", () => {
    expect(CUT_ORDER.slice(0, 4)).toEqual(["onThisDay", "saying", "tarot", "riddle"]);
    const r = buildPaper(input("2026-12-01", false), PROFILE_80MM, realKit, CAPS_NONE);
    expect(state(r, "tarot")).toBe("left-out");
  });
});
