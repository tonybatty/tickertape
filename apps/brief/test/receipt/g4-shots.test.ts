// Writes the Group 4 receipt pictures when G4_SHOTS is `before` or `after`. Skipped in a normal run. No network.
import { PROFILE_58MM, PROFILE_80MM, pngDriver, render, validateDeviceProfile } from "@tickertape/core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { parseNews } from "../../src/receipt/news.js";
import { parseWeather } from "../../src/receipt/weather.js";
import { loadPaperStories } from "../../src/stories.js";
import { NOW_MS, baseInput } from "../support.js";

const tag = process.env["G4_SHOTS"];
const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));

describe.skipIf(tag === undefined)("Group 4 pictures", () => {
  it("writes the Morning Paper at 80 and 58 mm", () => {
    const weather = parseWeather(fixture("open-meteo-london-2026-12-01.json"), "2026-12-01");
    const news = parseNews(fixture("wikipedia-featured-2026-12-01.json"));
    if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
    const stories = loadPaperStories((load) => load({ release: false }));
    const out = resolve(import.meta.dirname, "../../../../records/images/polish/g4");
    mkdirSync(out, { recursive: true });
    for (const [name, profile] of [["80mm", PROFILE_80MM], ["58mm", PROFILE_58MM]] as const) {
      // Code 63 is rain, so the picture shows the cloud and the rain.
      const rainy = { ...weather.day, code: 63 };
      const paper = buildPaper(
        baseInput({ budgetCm: 35, note: "Be kind, the post is late.", weather: { data: rainy, fetchedAtMs: NOW_MS }, news: { data: news.day, fetchedAtMs: NOW_MS }, stories: [...stories], storiesAddress: "https://tonybatty.github.io/tickertape/stories/" }),
        profile,
        realKit,
        detectCapabilities(realKit, profile),
      );
      if (!paper.ok) throw new Error(paper.message);
      const drawn = render(paper.page, profile.printer);
      if (!drawn.ok) throw new Error(drawn.error.message);
      const device = validateDeviceProfile(profile);
      if (!device.ok) throw new Error("profile");
      const png = pngDriver.encode({ receipts: [drawn.bitmap] }, device.profile);
      if (!png.ok) throw new Error("png");
      writeFileSync(resolve(out, `${tag}-paper-${name}.png`), png.outputs[0]!);
      expect(paper.overBudget).not.toBe(true);
    }
  });
});
