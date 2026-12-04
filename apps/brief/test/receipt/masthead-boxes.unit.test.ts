// Feature: paper-page-finish, Properties 3 and 4. Every word in the masthead boxes shows in full, with room round it.
import { PROFILE_58MM, PROFILE_80MM, getDot, inkReport, render, type Bitmap, type DeviceProfile } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { dressFor } from "../../src/receipt/broadsheet/pictures.js";
import { mastheadBoxes, type BroadsheetEnv } from "../../src/receipt/broadsheet/compose.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { PROFILES, baseInput, NOW_MS } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");

/** Dots of clear paper between the box line and the ink inside it, on each side. The unit is dots on the paper. */
const MIN_SPACE = 4;

const inkBox = (b: Bitmap): { left: number; right: number; top: number; bottom: number } => {
  let left = b.width;
  let right = -1;
  let top = b.height;
  let bottom = -1;
  // The box line is one dot thick, so the inside starts one dot in.
  for (let y = 1; y < b.height - 1; y++) {
    for (let x = 1; x < b.width - 1; x++) {
      if (getDot(b, x, y)) {
        left = Math.min(left, x - 1);
        right = Math.max(right, x);
        top = Math.min(top, y - 1);
        bottom = Math.max(bottom, y);
      }
    }
  }
  return { left, right: b.width - 2 - right, top, bottom: b.height - 2 - bottom };
};

describe("the masthead boxes", () => {
  for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM], ["512 dots", PROFILES[1]!]] as const) {
    for (const haunt of [false, true]) {
      it(`${name} ${haunt ? "Haunt" : "everyday"}: the text keeps ${MIN_SPACE} dots from the box line on every side`, () => {
        const env: BroadsheetEnv = {
          dress: dressFor((profile.printer.contentWidth ?? profile.printer.paperWidth) - 24, haunt),
          profile,
          words: new Map(),
          qr: { data: null },
        };
        const input = baseInput({ date: "2026-12-04", haunt, weather: { data: weather.day, fetchedAtMs: NOW_MS }, news: { data: news.day, fetchedAtMs: NOW_MS } });
        const { left, right } = mastheadBoxes(input, env);
        for (const [box, bitmap] of [["left", left], ["right", right]] as const) {
          const ink = inkBox(bitmap);
          expect(ink.left, `${box} box, left`).toBeGreaterThanOrEqual(MIN_SPACE);
          expect(ink.right, `${box} box, right`).toBeGreaterThanOrEqual(MIN_SPACE);
          expect(ink.top, `${box} box, top`).toBeGreaterThanOrEqual(MIN_SPACE);
          expect(ink.bottom, `${box} box, bottom`).toBeGreaterThanOrEqual(MIN_SPACE);
        }
      });
    }
  }

  const widest = (profile: DeviceProfile, haunt: boolean) => {
    const input = baseInput({ haunt, budgetCm: 45, weather: { data: weather.day, fetchedAtMs: NOW_MS }, news: { data: news.day, fetchedAtMs: NOW_MS } });
    const r = buildPaper(input, profile, realKit, detectCapabilities(realKit, profile));
    if (!r.ok) throw new Error(r.message);
    const drawn = render(r.page, profile.printer);
    if (!drawn.ok) throw new Error(drawn.error.message);
    return { r, bitmap: drawn.bitmap };
  };
  for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const) {
    it(`${name}: the ink limit and the 45 cm fit still hold`, () => {
      for (const haunt of [false, true]) {
        const { r, bitmap } = widest(profile, haunt);
        expect(inkReport(bitmap).withinLimit).toBe(true);
        expect(r.overBudget).toBeNull();
      }
    });
  }
});
