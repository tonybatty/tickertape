// Feature: paper-broadsheet. The look of the everyday Morning Paper and the Daily Haunt at 80 mm and 58 mm.
import { PROFILE_58MM, PROFILE_80MM, getDot, inkReport, render, type Bitmap, type DeviceProfile } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { namePlate, dressFor, weatherKind } from "../../src/receipt/broadsheet/pictures.js";
import { headlineOf } from "../../src/receipt/broadsheet/compose.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { baseInput, NOW_MS } from "../support.js";
import { FAKE_STORIES } from "../fakes/stories.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");

const input = (haunt: boolean) =>
  baseInput({
    haunt,
    budgetCm: 35,
    note: "Be kind, the post is late.",
    weather: { data: weather.day, fetchedAtMs: NOW_MS },
    news: { data: news.day, fetchedAtMs: NOW_MS },
    stories: [...FAKE_STORIES],
    storiesAddress: "https://tonybatty.github.io/tickertape/stories/",
  });

const paperAt = (profile: DeviceProfile, haunt: boolean) => {
  const r = buildPaper(input(haunt), profile, realKit, detectCapabilities(realKit, profile));
  if (!r.ok) throw new Error(r.message);
  const drawn = render(r.page, profile.printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  return { r, bitmap: drawn.bitmap };
};

// Tear lines are perforations across the whole sheet, so their rows are not margin tests.
const inkColumns = (b: Bitmap, skip: (y: number) => boolean): { first: number; last: number } => {
  let first = b.width;
  let last = -1;
  for (let y = 0; y < b.height; y++) {
    if (skip(y)) continue;
    for (let x = 0; x < b.width; x++) {
      if (getDot(b, x, y) === 1) {
        first = Math.min(first, x);
        last = Math.max(last, x);
      }
    }
  }
  return { first, last };
};

describe("the broadsheet at both widths, everyday and Haunt", () => {
  for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const) {
    for (const haunt of [false, true]) {
      it(`${name} ${haunt ? "Haunt" : "everyday"}: under 35 cm, inside the ink limit, with margins`, () => {
        const { r, bitmap } = paperAt(profile, haunt);
        expect(r.lengthCm).toBeLessThanOrEqual(35);
        expect(r.overBudget).toBeNull();
        expect(inkReport(bitmap).withinLimit).toBe(true);
        const { first, last } = inkColumns(bitmap, (y) => r.page.placedItems.some((i) => i.kind === "cut" && y >= i.y && y < i.y + i.height));
        expect(first).toBeGreaterThanOrEqual(8);
        expect(bitmap.width - 1 - last).toBeGreaterThanOrEqual(8);
        // The QR code is drawn beside the imprint line, so no `qr` item stands alone.
        expect(r.qr).toBe("https://tonybatty.github.io/tickertape/stories/");
        expect(r.text).toContain(haunt ? "The Daily Haunt" : "The Morning Paper");
      });
    }
  }

  it("keeps the to-do stubs last, after the sudoku", () => {
    const { r } = paperAt(PROFILE_58MM, false);
    const text = r.text.replace(/\s+/g, "");
    // The first to-do is at the very foot, so it tears off first.
    expect(text.indexOf("Sudoku")).toBeLessThan(text.lastIndexOf("Buymilk"));
    expect(text.lastIndexOf("Buymilk")).toBeLessThan(text.lastIndexOf("Phonethedentist"));
  });
});

describe("the name plate", () => {
  it("stays inside the ink limit and the width, at both widths and both looks", () => {
    for (const contentWidth of [552, 360]) {
      for (const haunt of [false, true]) {
        const d = dressFor(contentWidth, haunt);
        const plate = namePlate(d, haunt ? "The Daily Haunt" : "The Morning Paper", d.width);
        expect(plate.width).toBeLessThanOrEqual(d.width);
        expect(inkReport(plate).withinLimit).toBe(true);
      }
    }
  });

  it("gets smaller until it passes when the ink limit is tight", () => {
    const d = dressFor(552, true);
    const big = namePlate(d, "The Daily Haunt", d.width, 84);
    const small = namePlate(d, "The Daily Haunt", d.width, 30);
    expect(small.height).toBeLessThan(big.height);
  });
});

describe("headlines and weather pictures", () => {
  it("cuts a short headline from a news sentence", () => {
    expect(headlineOf("British actor Sir Michael Caine dies at the age of 93.")).toBe("British actor Sir Michael Caine dies");
    expect(headlineOf("A short one.")).toBe("A short one");
  });

  it("maps weather codes to fog, rain, cloud or sun", () => {
    expect([0, 3, 45, 53, 75, 95].map(weatherKind)).toEqual(["sun", "cloud", "fog", "rain", "cloud", "rain"]);
  });
});
