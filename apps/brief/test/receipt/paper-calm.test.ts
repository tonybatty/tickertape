// Spec paper-calm: one spacing rhythm, clear paper round every rule and tear line, quiet credits, 45 cm default.
import { riddleFor } from "../../src/receipt/extras/picks.js";
import { PROFILE_58MM, PROFILE_80MM, getDot, inkReport, render, type Bitmap, type DeviceProfile } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MARGIN } from "../../src/receipt/broadsheet/pictures.js";
import { CREDIT_SIZE, RULE_PAD, SECTION_GAP, STUB_CLEAR, STUB_PAD, U } from "../../src/receipt/broadsheet/rhythm.js";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { CUT_ORDER, HAUNT_PRIORITY, PRIORITY } from "../../src/receipt/sections.js";
import { BUDGET_CHOICES, DEFAULT_BUDGET_CM, loadSettings } from "../../src/receipt/store.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { NOW_MS, baseInput } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");

const input = (haunt: boolean, budgetCm: number) =>
  baseInput({
    haunt,
    budgetCm,
    note: "Be kind, the post is late.",
    weather: { data: weather.day, fetchedAtMs: NOW_MS },
    news: { data: news.day, fetchedAtMs: NOW_MS },
    storiesAddress: "https://example.org/tickertape/stories/",
  });

function paper(profile: DeviceProfile, haunt: boolean, budgetCm: number) {
  const made = buildPaper(input(haunt, budgetCm), profile, realKit, detectCapabilities(realKit, profile));
  if (!made.ok) throw new Error(made.message);
  const drawn = render(made.page, profile.printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return { made, bitmap: drawn.bitmap };
}

const rowInk = (b: Bitmap, y: number, from = 0, to = b.width): number => {
  let n = 0;
  for (let x = from; x < to; x++) if (getDot(b, x, y)) n++;
  return n;
};
/** Ink between the outer two dots of the content width, so the upright sides of a box (the epitaph frame) are not ink. */
const hasInk = (b: Bitmap, y: number): boolean => rowInk(b, y, MARGIN + 3, b.width - MARGIN - 3) > 0;

/** Rows of ink that run the whole content width: the rules and box lines of the paper. Merged when 2 dots or less apart. */
function ruleBands(b: Bitmap, art: ReadonlyArray<{ y: number; height: number }>): Array<{ top: number; bottom: number }> {
  const inArt = (y: number): boolean => art.some((a) => y >= a.y && y < a.y + a.height);
  const from = MARGIN;
  const to = b.width - MARGIN;
  const bands: Array<{ top: number; bottom: number }> = [];
  for (let y = 0; y < b.height; y++) {
    if (inArt(y) || rowInk(b, y, from, to) < (to - from) * 0.99) continue;
    const last = bands[bands.length - 1];
    if (last !== undefined && y - last.bottom <= 3) last.bottom = y;
    else bands.push({ top: y, bottom: y });
  }
  return bands;
}

const profiles: Array<[string, DeviceProfile]> = [
  ["80 mm", PROFILE_80MM],
  ["58 mm", PROFILE_58MM],
];

describe("one spacing rhythm", () => {
  it("is a set of multiples of one unit, in one module", () => {
    for (const v of [RULE_PAD, SECTION_GAP, STUB_PAD, STUB_CLEAR]) expect(v % U).toBe(0);
    expect(SECTION_GAP).toBe(2 * RULE_PAD);
  });
});

describe("clear paper round every rule", () => {
  for (const haunt of [false, true]) {
    for (const [name, profile] of profiles) {
      it(`${haunt ? "Daily Haunt" : "Morning Paper"} at ${name}: at least ${RULE_PAD} blank dots above and below every rule`, () => {
        const { made, bitmap } = paper(profile, haunt, 90);
        const bands = ruleBands(bitmap, made.art);
        expect(bands.length).toBeGreaterThan(5);
        for (const band of bands) {
          let above = 0;
          while (band.top - 1 - above >= 0 && !hasInk(bitmap, band.top - 1 - above)) above++;
          let below = 0;
          while (band.bottom + 1 + below < bitmap.height && !hasInk(bitmap, band.bottom + 1 + below)) below++;
          if (band.top > 0) expect(above, `above the rule at row ${band.top}`).toBeGreaterThanOrEqual(RULE_PAD);
          if (band.bottom < bitmap.height - 1) expect(below, `below the rule at row ${band.bottom}`).toBeGreaterThanOrEqual(RULE_PAD);
        }
      });
    }
  }
});

describe("to-do stubs", () => {
  for (const haunt of [false, true]) {
    for (const [name, profile] of profiles) {
      it(`${haunt ? "Haunt" : "everyday"} at ${name}: ${STUB_CLEAR} blank dots between each tear line and the words`, () => {
        const { made, bitmap } = paper(profile, haunt, 90);
        const cuts = made.page.placedItems.filter((i) => i.kind === "cut");
        expect(cuts.length).toBe(2);
        for (const cut of cuts) {
          const ink = [];
          for (let y = cut.y; y < cut.y + cut.height; y++) if (hasInk(bitmap, y)) ink.push(y);
          expect(ink.length).toBeGreaterThan(0);
          let above = 0;
          while (ink[0]! - 1 - above >= 0 && !hasInk(bitmap, ink[0]! - 1 - above)) above++;
          let below = 0;
          const end = ink[ink.length - 1]!;
          while (end + 1 + below < bitmap.height && !hasInk(bitmap, end + 1 + below)) below++;
          expect(above).toBeGreaterThanOrEqual(STUB_CLEAR);
          if (end < bitmap.height - 1) expect(below).toBeGreaterThanOrEqual(STUB_CLEAR);
        }
        expect(made.text).toContain("Phone the dentist");
      });
    }
  }
});

describe("credits and leftover lines", () => {
  it("keeps the weather and news credits, and drops the worked-out lines from the Dark Hours and the Moon", () => {
    for (const [, profile] of profiles) {
      const haunt = paper(profile, true, 90).made.text.replace(/\s+/g, " ");
      const day = paper(profile, false, 90).made.text.replace(/\s+/g, " ");
      for (const t of [haunt, day]) {
        expect(t).toContain("Open-Meteo.com");
        expect(t).toContain("Wikipedia");
      }
      expect(haunt).not.toContain("Worked out on this device");
    }
    expect(CREDIT_SIZE).toBeLessThan(19);
  });
});

describe("45 cm paper", () => {
  it("is the default, keeps 35 as a choice, and a saved choice still works", () => {
    expect(DEFAULT_BUDGET_CM).toBe(45);
    expect(BUDGET_CHOICES).toContain(35);
    const store = { getItem: (k: string) => (k.endsWith("budget") ? "35" : null), setItem: () => undefined };
    expect(loadSettings(store, false).budgetCm).toBe(35);
    expect(loadSettings({ getItem: () => null, setItem: () => undefined }, false).budgetCm).toBe(45);
  });

  for (const haunt of [false, true]) {
    it(`${haunt ? "Daily Haunt" : "Morning Paper"} at 80 mm keeps every section on a normal day`, () => {
      const { made, bitmap } = paper(PROFILE_80MM, haunt, 45);
      expect(made.fits.filter((f) => f.state !== "full" && f.reason !== null && !/^(Only in|Nothing typed|No data)/.test(f.reason))).toEqual([]);
      expect(made.fits.filter((f) => f.state === "shortened")).toEqual([]);
      expect(made.overBudget).toBeNull();
      expect(made.lengthCm).toBeLessThanOrEqual(45);
      expect(inkReport(bitmap).withinLimit).toBe(true);
      const text = made.text.replace(/\s+/g, " ");
      expect(text).toContain(riddleFor("2026-12-01").text);
      // Spec answer-and-stub-words: the answer is above the to-dos.
      expect(text.indexOf(riddleFor("2026-12-01").answer)).toBeGreaterThan(-1);
      expect(text.indexOf(riddleFor("2026-12-01").answer)).toBeLessThan(text.indexOf("Buy milk"));
      expect(text).toContain(haunt ? "The Last Judgment" : "Lost time is never found again");
    });
  }

  it("cuts On this day before anything else, at every width and budget", () => {
    expect(CUT_ORDER[0]).toBe("onThisDay");
    for (const priority of [PRIORITY, HAUNT_PRIORITY]) {
      const others = Object.entries(priority).filter(([id]) => id !== "onThisDay");
      for (const [, p] of others) expect(priority.onThisDay).toBeLessThan(p);
    }
    for (const haunt of [false, true]) {
      for (const [, profile] of profiles) {
        for (const budget of [30, 35, 45]) {
          const { made } = paper(profile, haunt, budget);
          const cut = made.fits.filter((f) => f.state === "left-out" && f.reason === "Over the length budget.").map((f) => f.part);
          if (cut.length > 0) expect(cut).toContain("onThisDay");
        }
      }
    }
  });

  it("keeps the 35 cm rule and the ink limit when the budget is 35", () => {
    for (const haunt of [false, true]) {
      for (const [, profile] of profiles) {
        const { made, bitmap } = paper(profile, haunt, 35);
        expect(made.overBudget).toBeNull();
        expect(inkReport(bitmap).withinLimit).toBe(true);
      }
    }
  });
});
