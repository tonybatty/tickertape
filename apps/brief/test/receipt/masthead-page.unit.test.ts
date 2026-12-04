// Spec masthead-on-page. The words in the masthead's price box must be on the paper the page prints, whole.
// The page does not use `mastheadBoxes`: it builds the document, lays it out and renders it with `runJob`. This test reads
// the bitmap `runJob` hands to the transport and looks for each word as it is drawn, so a letter cut off at the box's
// inner edge (which leaves clean paper beside it, and so passes a test that only measures space) fails here.
import { getDot, typeBitmap, type Bitmap } from "@tickertape/core";
import { GENERIC_58MM, MUNBYN_ITPP047, runJob, withPrintWidth, type WebDeviceProfile } from "@tickertape/web";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { NOW_MS, baseInput } from "../support.js";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
const weatherDay = weather.day;
const newsDay = news.day;

/** The bitmap the page would draw: the document of `buildPaper`, laid out and rendered by `runJob`, as `usePaper` does. */
async function pageBitmap(profile: WebDeviceProfile): Promise<Bitmap> {
  const input = baseInput({ date: "2026-12-04", budgetCm: 45, weather: { data: weatherDay, fetchedAtMs: NOW_MS }, news: { data: newsDay, fetchedAtMs: NOW_MS } });
  const built = buildPaper(input, profile, realKit, detectCapabilities(realKit, profile));
  if (!built.ok) throw new Error(built.message);
  let bitmap: Bitmap | undefined;
  const transport = { id: "memory", open: async () => ({ ok: false, reason: "draw-failed" }), send: async () => ({ ok: true }), close: async () => {} };
  await runJob({ document: built.document, profile, transport: transport as never, onState: () => {}, onReady: (ready) => { bitmap = ready.bitmap; } });
  if (bitmap === undefined) throw new Error("The page did not draw the paper.");
  return bitmap;
}

const near = (b: Bitmap, x: number, y: number): boolean =>
  [0, -1, 1].some((dx) => [0, -1, 1].some((dy) => x + dx >= 0 && y + dy >= 0 && x + dx < b.width && y + dy < b.height && getDot(b, x + dx, y + dy)));

/** The share of the word's ink dots that are black on the paper at the best place in the masthead, 0 to 1. */
function best(paper: Bitmap, word: string): number {
  const made = typeBitmap("serif", word, { size: 12, smallCaps: true });
  if (!made.ok) throw new Error("The word could not be drawn.");
  const w = made.bitmap;
  const ink: [number, number][] = [];
  for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) if (getDot(w, x, y)) ink.push([x, y]);
  let top = 0;
  for (let oy = 0; oy + w.height <= 120; oy++) {
    for (let ox = 0; ox + w.width <= paper.width; ox++) {
      let hit = 0;
      // A word set inside a line starts a fraction of a dot off, so a dot counts when ink is within one dot of it.
      for (const [x, y] of ink) if (near(paper, ox + x, oy + y)) hit++;
      top = Math.max(top, hit / ink.length);
      if (top === 1) return top;
    }
  }
  return top;
}

describe("the masthead price box on the page", () => {
  const profiles: [string, WebDeviceProfile][] = [
    ["80 mm, 576 dots", MUNBYN_ITPP047],
    ["80 mm, 512 dots", (() => { const r = withPrintWidth(MUNBYN_ITPP047, 512); if (!r.ok) throw new Error("width"); return r.profile; })()],
    ["58 mm", GENERIC_58MM],
  ];
  for (const [name, profile] of profiles) {
    it(`${name}: PRICE, ONE and PENNY are each drawn whole`, async () => {
      const paper = await pageBitmap(profile);
      for (const word of ["PRICE", "ONE", "PENNY"]) expect(best(paper, word), word).toBeGreaterThanOrEqual(0.97);
    });
  }
});
