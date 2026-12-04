// Draws a Morning Paper with a news line that has a year, an "On this day" line with a caption word, and a story with digits,
// at 80 mm and 58 mm, for the before and after pictures of round 3 fixes 2. No network.
// Run: node --import ./kit/core/scripts/register.mjs apps/brief/scripts/digit-pictures.ts <outDir> <tag>
import { PROFILE_58MM, PROFILE_80MM, inkReport, pngDriver, render, validateDeviceProfile } from "@tickertape/core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { realKit } from "../src/kit.js";
import { buildPaper } from "../src/receipt/build.js";
import { detectCapabilities } from "../src/receipt/capabilities.js";
import { CITIES } from "../src/receipt/cities.js";
import type { PaperInput } from "../src/receipt/types.js";

const [outArg, tag] = process.argv.slice(2);
if (outArg === undefined || tag === undefined) throw new Error("Usage: digit-pictures.ts <outDir> <tag>");
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });

const NOW = Date.UTC(2026, 11, 1, 9, 0);
const news = {
  headlines: ["In 1945 the war ends, 11 days after the vote of 1 May.", "Prices rise 3.5 per cent in 2026.", "A third headline about 19 ships."],
  onThisDay: { year: 1945, text: "Soldiers (pictured) raise a flag over the island." },
};

for (const [name, profile] of [["80mm", PROFILE_80MM], ["58mm", PROFILE_58MM]] as const) {
  const input: PaperInput = {
    date: "2026-12-01",
    place: CITIES[0]!,
    haunt: false,
    todos: [],
    note: "",
    weather: null,
    news: { data: news, fetchedAtMs: NOW },
    storiesAddress: null,
    budgetCm: 35,
    partialCut: false,
    nowMs: NOW,
  };
  const paper = buildPaper(input, profile, realKit, detectCapabilities(realKit, profile));
  if (!paper.ok) throw new Error(`${name}: ${paper.message}`);
  const drawn = render(paper.page, profile.printer);
  if (!drawn.ok) throw new Error(`${name}: ${drawn.error.message}`);
  const device = validateDeviceProfile(profile);
  if (!device.ok) throw new Error("profile");
  const png = pngDriver.encode({ receipts: [drawn.bitmap] }, device.profile);
  if (!png.ok) throw new Error("png");
  writeFileSync(join(outDir, `${tag}-${name}.png`), png.outputs[0]!);
  const ink = inkReport(drawn.bitmap);
  console.log(JSON.stringify({ file: `${tag}-${name}.png`, lengthCm: paper.lengthCm, inkShare: Math.round(ink.inkShare * 1000) / 10, withinLimit: ink.withinLimit }));
}
