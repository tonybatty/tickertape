// Spec polish-details (Group 4): the weather paragraph lines up with the name plate, and the rain sits under its cloud.
import { PROFILE_58MM, PROFILE_80MM, getDot, render, type Bitmap } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { dressFor, weatherPicture } from "../../src/receipt/broadsheet/pictures.js";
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

/** The leftmost and rightmost ink column of the rows `from` up to `to`, or null for no ink. */
function inkSpan(bitmap: Bitmap, from: number, to: number): { left: number; right: number } | null {
  let left = bitmap.width;
  let right = -1;
  for (let y = from; y < to; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      if (getDot(bitmap, x, y)) {
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  }
  return right < 0 ? null : { left, right };
}

describe("the weather paragraph lines up with the name plate", () => {
  // Feature: polish-details, Property 1: The opening paragraph's ink centre is the name plate's centre
  for (const haunt of [false, true]) {
    for (const [name, profile] of [["80 mm", PROFILE_80MM], ["58 mm", PROFILE_58MM]] as const) {
      it(`Property 1: ink centre within 2 dots of the plate centre (${haunt ? "Daily Haunt" : "Morning Paper"}, ${name})`, () => {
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
        const images = paper.page.placedItems.filter((item) => item.kind === "image");
        // Images in order: the masthead, the weather section bar, then the weather paragraph.
        const masthead = images[0]!;
        const paragraph = images[2]!;
        const plateCentre = (drawn.bitmap.width - 1) / 2;
        const mast = inkSpan(drawn.bitmap, masthead.y, masthead.y + masthead.height)!;
        expect((mast.left + mast.right) / 2, "the masthead is centred").toBeCloseTo(plateCentre, 0);
        const span = inkSpan(drawn.bitmap, paragraph.y, paragraph.y + paragraph.height)!;
        expect(Math.abs((span.left + span.right) / 2 - plateCentre), `ink ${span.left}..${span.right}, plate centre ${plateCentre}`).toBeLessThanOrEqual(2);
      });
    }
  }
});

describe("the rain sits under its cloud", () => {
  // Feature: polish-details, Property 2: The rain's ink is inside the cloud's horizontal extent
  const boxes = [
    { name: "paper 80 mm", content: 552, box: { width: Math.floor(552 * 0.42), height: 96 } },
    { name: "paper 58 mm", content: 360, box: { width: Math.floor(360 * 0.42), height: 84 } },
    { name: "ear 80 mm", content: 552, box: { width: 86, height: 66 } },
    { name: "ear 58 mm", content: 360, box: { width: 166, height: 34 } },
  ];
  const codes = [51, 55, 63, 65, 80, 95, 99];
  for (const { name, content, box } of boxes) {
    it(`Property 2: rain, drizzle and storm codes keep the rain inside the cloud (${name})`, () => {
      for (const code of codes) {
        const picture = weatherPicture(dressFor(content, false), code, box);
        const cloudHeight = Math.round(box.height * 0.42);
        const cloud = inkSpan(picture, 0, cloudHeight)!;
        const rain = inkSpan(picture, cloudHeight + 2, picture.height);
        expect(rain, `code ${code} has rain`).not.toBeNull();
        expect(rain!.left, `code ${code}: rain ${rain!.left}..${rain!.right}, cloud ${cloud.left}..${cloud.right}`).toBeGreaterThanOrEqual(cloud.left);
        expect(rain!.right, `code ${code}`).toBeLessThanOrEqual(cloud.right);
      }
    });
  }
});
