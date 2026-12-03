// Spec fix-centre-paper: the Morning Paper sits in the middle of the paper, at 80 mm and 58 mm, in both editions.
import { PROFILE_58MM, PROFILE_80MM, getDot, render, type Bitmap } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { loadPaperStories } from "../../src/stories.js";
import { NOW_MS, baseInput } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
const stories = loadPaperStories((load) => load({ release: false }));

/** The blank dots left of the leftmost ink and right of the rightmost ink, over every row of the paper. */
export function inkMargins(bitmap: Bitmap, skip: ReadonlySet<number> = new Set()): { left: number; right: number } {
  let left = bitmap.width;
  let right = bitmap.width;
  for (let y = 0; y < bitmap.height; y++) {
    if (skip.has(y)) continue;
    for (let x = 0; x < bitmap.width; x++) {
      if (getDot(bitmap, x, y)) {
        left = Math.min(left, x);
        break;
      }
    }
    for (let x = bitmap.width - 1; x >= 0; x--) {
      if (getDot(bitmap, x, y)) {
        right = Math.min(right, bitmap.width - 1 - x);
        break;
      }
    }
  }
  return { left, right };
}

describe("the Morning Paper is centred", () => {
  // Spec fix-centre-paper, Property 1. Checks Requirements 1 and 2.
  for (const haunt of [false, true]) {
    for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const) {
      it(`Property 1: left and right ink margins are equal within one dot (${haunt ? "Daily Haunt" : "Morning Paper"}, ${name})`, () => {
        const paper = buildPaper(
          baseInput({
            haunt,
            budgetCm: 35,
            note: "Be kind, the post is late.",
            weather: { data: weather.day, fetchedAtMs: NOW_MS },
            news: { data: news.day, fetchedAtMs: NOW_MS },
            stories: [...stories],
            storiesAddress: "https://tonybatty.github.io/tickertape/stories/",
          }),
          profile,
          realKit,
          detectCapabilities(realKit, profile),
        );
        expect(paper.ok).toBe(true);
        if (!paper.ok) return;
        const drawn = render(paper.page, profile.printer);
        expect(drawn.ok).toBe(true);
        if (!drawn.ok) return;
        const { left, right } = inkMargins(drawn.bitmap);
        expect(Math.abs(left - right), `left ${left}, right ${right}`).toBeLessThanOrEqual(1);
        // Every row but the tear lines keeps one cell of paper each side.
        const tears = new Set<number>();
        for (const item of paper.page.placedItems) if (item.kind === "cut") for (let y = item.y; y < item.y + item.height; y++) tears.add(y);
        expect(tears.size, "the sample paper has tear lines").toBeGreaterThan(0);
        const body = inkMargins(drawn.bitmap, tears);
        expect(Math.min(body.left, body.right), `left ${body.left}, right ${body.right}`).toBeGreaterThanOrEqual(12);
      });
    }
  }
});
