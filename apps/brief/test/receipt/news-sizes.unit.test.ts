// Feature: polish-layout, Properties 1 to 3. The name plate is the largest lettering and news headlines are two lines.
import { PROFILE_58MM, PROFILE_80MM, inkReport, render } from "@tickertape/core";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { headlineOf, newsHeadline } from "../../src/receipt/broadsheet/compose.js";
import { dressFor, namePlateSize } from "../../src/receipt/broadsheet/pictures.js";
import { capDots } from "../../src/receipt/broadsheet/type.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { WORDS } from "../../src/receipt/words.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { FAKE_STORIES } from "../fakes/stories.js";
import { baseInput, NOW_MS } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
if (!news.ok || !weather.ok) throw new Error("The sample data did not parse.");

// The content widths of the paper the app prints on: 80 mm, 72 mm and 58 mm.
const WIDTHS = [552, 488, 360] as const;

/** The name plate's cap height, as the masthead sets it: between two ears on wide paper, the whole width on narrow. */
function plateCap(width: number, haunt: boolean): number {
  const d = dressFor(width, haunt);
  const title = haunt ? WORDS.hauntTitle : WORDS.paperTitle;
  const plateWidth = d.wide ? d.width - 2 * 96 - 16 : d.width;
  const size = namePlateSize(d, title, plateWidth);
  return capDots(haunt ? "blackletter-heavy" : "blackletter", size);
}

const sentenceArb = fc
  .array(fc.stringMatching(/^[A-Za-z]{1,14}$/), { minLength: 1, maxLength: 40 })
  .map((words) => words.join(" "));

describe("news headlines under the name plate", () => {
  for (const width of WIDTHS) {
    for (const haunt of [false, true]) {
      const d = dressFor(width, haunt);
      it(`${width} dots, ${haunt ? "Haunt" : "everyday"}: the sample headlines are smaller than the plate, two lines at most, lead largest`, () => {
        const plate = plateCap(width, haunt);
        expect(plate).toBeGreaterThan(0);
        const made = news.day.headlines.map((h, i) => newsHeadline(d, h, i === 0));
        for (const m of made) {
          expect(capDots("headline", m.size)).toBeLessThan(plate);
          expect(m.lines.length).toBeLessThanOrEqual(2);
        }
        for (const m of made.slice(1)) expect(made[0]!.size).toBeGreaterThanOrEqual(m.size);
      });

      it(`${width} dots, ${haunt ? "Haunt" : "everyday"}: any sentence gives a headline under the plate in two lines`, () => {
        const plate = plateCap(width, haunt);
        fc.assert(
          fc.property(sentenceArb, fc.boolean(), (sentence, lead) => {
            const m = newsHeadline(d, sentence, lead);
            expect(capDots("headline", m.size)).toBeLessThan(plate);
            expect(m.lines.length).toBeLessThanOrEqual(2);
            expect(headlineOf(sentence).length).toBeGreaterThan(0);
          }),
          { numRuns: 100 },
        );
      });
    }
  }

  for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const) {
    for (const haunt of [false, true]) {
      it(`${name} ${haunt ? "Haunt" : "everyday"}: the paper keeps 35 cm and the ink limit`, () => {
        const input = baseInput({
          haunt,
          budgetCm: 35,
          weather: { data: weather.day, fetchedAtMs: NOW_MS },
          news: { data: news.day, fetchedAtMs: NOW_MS },
          stories: [...FAKE_STORIES],
        });
        const r = buildPaper(input, profile, realKit, detectCapabilities(realKit, profile));
        if (!r.ok) throw new Error(r.message);
        expect(r.lengthCm).toBeLessThanOrEqual(35);
        const drawn = render(r.page, profile.printer);
        if (!drawn.ok) throw new Error(drawn.error.message);
        expect(inkReport(drawn.bitmap).withinLimit).toBe(true);
      });
    }
  }
});
