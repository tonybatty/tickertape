// Draws the Morning Paper and the Daily Haunt at 80 mm and 58 mm as PNG files, and prints their length and ink.
// Fixed inputs: London, 2026-12-01, the sample weather and news in test/fixtures, the real story library, the two example to-dos.
// Run: node --import ./kit/core/scripts/register.mjs apps/brief/scripts/paper-pictures.ts <outDir> <tag>
// A third argument `columns` sets the story in two columns at 80 mm (spec two-columns).
// Writes <outDir>/<tag>-<paper|haunt>-<80mm|58mm>.png and prints one JSON line per picture.
import { PROFILE_58MM, PROFILE_80MM, inkReport, pngDriver, render, validateDeviceProfile } from "@tickertape/core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { realKit } from "../src/kit.js";
import { buildPaper } from "../src/receipt/build.js";
import { detectCapabilities } from "../src/receipt/capabilities.js";
import { CITIES } from "../src/receipt/cities.js";
import { parseNews } from "../src/receipt/news.js";
import { parseWeather } from "../src/receipt/weather.js";
import type { PaperInput } from "../src/receipt/types.js";
import { loadPaperStories } from "../src/stories.js";
import { storiesAddress } from "../src/site.js";

const [outArg, tag, columns] = process.argv.slice(2);
if (outArg === undefined || tag === undefined) throw new Error("Usage: paper-pictures.ts <outDir> <tag> [columns]");
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

const DATE = "2026-12-01";
const NOW = Date.UTC(2026, 11, 1, 9, 0);
const weather = parseWeather(JSON.parse(readFileSync(here("../test/fixtures/open-meteo-london-2026-12-01.json"), "utf8")), DATE);
const news = parseNews(JSON.parse(readFileSync(here("../test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8")));
if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
const stories = loadPaperStories((load) => load({ release: false }));

for (const haunt of [false, true]) {
  const input: PaperInput = {
    date: DATE,
    place: CITIES[0]!,
    haunt,
    todos: ["Phone the dentist", "Buy milk"],
    note: "Be kind, the post is late.",
    weather: { data: weather.day, fetchedAtMs: NOW },
    news: { data: news.day, fetchedAtMs: NOW },
    stories,
    storiesAddress: storiesAddress(),
    budgetCm: Number(process.env["BUDGET_CM"] ?? 35),
    partialCut: false,
    nowMs: NOW,
    ...(columns === "columns" ? { twoColumns: true } : {}),
  };
  for (const [name, profile] of [["80mm", PROFILE_80MM], ["58mm", PROFILE_58MM]] as const) {
    const caps = detectCapabilities(realKit, profile);
    const paper = buildPaper(input, profile, realKit, caps);
    if (!paper.ok) throw new Error(`${name}: ${paper.message}`);
    const drawn = render(paper.page, profile.printer);
    if (!drawn.ok) throw new Error(`${name}: ${drawn.error.message}`);
    const device = validateDeviceProfile(profile);
    if (!device.ok) throw new Error("profile");
    const png = pngDriver.encode({ receipts: [drawn.bitmap] }, device.profile);
    if (!png.ok) throw new Error("png");
    const file = `${tag}-${haunt ? "haunt" : "paper"}-${name}.png`;
    writeFileSync(join(outDir, file), png.outputs[0]!);
    const ink = inkReport(drawn.bitmap);
    console.log(
      JSON.stringify({
        file,
        lengthCm: paper.lengthCm,
        overBudget: paper.overBudget,
        inkShare: Math.round(ink.inkShare * 1000) / 10,
        withinLimit: ink.withinLimit,
        story: stories.length > 0 ? undefined : "none",
        cut: paper.fits.filter((f) => f.state !== "full").map((f) => `${f.part}:${f.state}`),
      }),
    );
  }
}
