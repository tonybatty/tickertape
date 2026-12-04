import { PROFILE_58MM, PROFILE_80MM, pngDriver, render, validateDeviceProfile } from "@tickertape/core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { afterAll, beforeAll, describe, it } from "vitest";
import { realKit } from "../../apps/brief/src/kit.js";
import { buildPaper } from "../../apps/brief/src/receipt/build.js";
import { detectCapabilities } from "../../apps/brief/src/receipt/capabilities.js";
import { CITIES } from "../../apps/brief/src/receipt/cities.js";
import { parseNews } from "../../apps/brief/src/receipt/news.js";
import { parseWeather } from "../../apps/brief/src/receipt/weather.js";
import type { PaperInput } from "../../apps/brief/src/receipt/types.js";
import { loadPaperStories } from "../../apps/brief/src/stories.js";
import { storiesAddress } from "../../apps/brief/src/site.js";
import { startApp as startBrief } from "../../apps/brief/test/e2e/harness.js";
import { buildApp as buildStories } from "../../apps/stories/test/helpers/build.js";
import { startPreview as previewStories } from "../../apps/stories/test/helpers/browser.js";

// Makes the Group 3 pictures of the polish record (records/2026-12-03-polish.md). Off unless G3_SHOTS is set:
//   G3_SHOTS=before pnpm exec vitest run site/test/g3-shots.browser.test.ts
// The network is blocked: the weather and news answer from the fixtures in apps/brief/test/fixtures.

const MODE = process.env["G3_SHOTS"];
const OUT = process.env["G3_OUT"] ?? join(fileURLToPath(new URL("../../records/images/polish/g3", import.meta.url)));
const fixture = (name: string): string => readFileSync(new URL(`../../apps/brief/test/fixtures/${name}`, import.meta.url), "utf8");
const WEATHER = JSON.parse(fixture("open-meteo-london-2026-12-01.json"));
const NEWS = fixture("wikipedia-featured-2026-12-01.json");

let browser: Browser;

async function context(width: number, height: number): Promise<BrowserContext> {
  const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block", reducedMotion: "no-preference" });
  await ctx.route("**/*", async (route) => {
    const url = route.request().url();
    const host = new URL(url).hostname;
    if (host === "127.0.0.1") return route.continue();
    if (host === "api.open-meteo.com") {
      const date = new URL(url).searchParams.get("start_date") ?? "";
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ ...WEATHER, daily: { ...WEATHER.daily, time: [date] } }) });
    }
    if (host === "api.wikimedia.org") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: NEWS });
    return route.abort();
  });
  return ctx;
}

const shot = (page: Page, name: string): Promise<Buffer> => page.screenshot({ path: join(OUT, `${MODE}-${name}.png`) });

beforeAll(async () => {
  mkdirSync(OUT, { recursive: true });
  browser = await chromium.launch({ headless: true });
}, 60_000);
afterAll(async () => {
  await browser?.close();
});

describe.skipIf(MODE === undefined)("Group 3 pictures", () => {
  it("the receipts", () => {
    const DATE = "2026-12-01";
    const NOW = Date.UTC(2026, 11, 1, 9, 0);
    const weather = parseWeather(JSON.parse(fixture("open-meteo-london-2026-12-01.json")), DATE);
    const news = parseNews(JSON.parse(NEWS));
    if (!weather.ok || !news.ok) throw new Error("The sample data did not parse.");
    const stories = loadPaperStories((load) => load({ release: false }));
    for (const haunt of [false, true]) {
      const input: PaperInput = {
        date: DATE, place: CITIES[0]!, haunt, todos: ["Phone the dentist", "Buy milk"], note: "Be kind, the post is late.",
        weather: { data: weather.day, fetchedAtMs: NOW }, news: { data: news.day, fetchedAtMs: NOW }, stories,
        storiesAddress: storiesAddress(), budgetCm: 35, partialCut: false, nowMs: NOW,
      };
      for (const [name, profile] of [["80mm", PROFILE_80MM], ["58mm", PROFILE_58MM]] as const) {
        const paper = buildPaper(input, profile, realKit, detectCapabilities(realKit, profile));
        if (!paper.ok) throw new Error(paper.message);
        const drawn = render(paper.page, profile.printer);
        if (!drawn.ok) throw new Error(drawn.error.message);
        const device = validateDeviceProfile(profile);
        if (!device.ok) throw new Error("profile");
        const png = pngDriver.encode({ receipts: [drawn.bitmap] }, device.profile);
        if (!png.ok) throw new Error("png");
        writeFileSync(join(OUT, `${MODE}-${haunt ? "haunt" : "paper"}-${name}.png`), png.outputs[0]!);
      }
    }
  }, 120_000);

  it("the Morning Paper page and the Daily Haunt switch", async () => {
    const app = await startBrief();
    try {
      for (const [label, w, h] of [["1920", 1920, 1080], ["1366", 1366, 768], ["2560", 2560, 1080], ["390", 390, 844]] as const) {
        const ctx = await context(w, h);
        const page = await ctx.newPage();
        await page.goto(app.url);
        await page.waitForTimeout(1200);
        const sw = page.getByRole("switch");
        await sw.scrollIntoViewIfNeeded();
        if (label === "1920") await shot(page, `switch-off-${label}`);
        await sw.press("Space");
        await page.waitForTimeout(500);
        await page.evaluate(() => window.scrollTo(0, 0));
        await shot(page, `haunt-${label}`);
        if (label === "1920" || label === "390") {
          await sw.scrollIntoViewIfNeeded();
          await shot(page, `switch-on-${label}`);
        }
        await ctx.close();
      }
    } finally {
      await app.stop();
    }
  }, 180_000);

  it("the Story dispenser waiting", async () => {
    const app = await buildStories({});
    const server = await previewStories(app.outDir);
    try {
      for (const [label, w, h] of [["1920", 1920, 1080], ["1366", 1366, 768], ["390", 390, 844]] as const) {
        const ctx = await context(w, h);
        const page = await ctx.newPage();
        await page.goto(server.url);
        await page.waitForTimeout(1200);
        await shot(page, `stories-${label}-waiting`);
        await page.getByRole("button", { name: "Choose a 5 minute story" }).click();
        await page.getByRole("button", { name: "Print story" }).click();
        await page.getByText("Your story is ready to read.").waitFor({ timeout: 40_000 });
        await page.waitForTimeout(800);
        await shot(page, `stories-${label}-end`);
        await ctx.close();
      }
    } finally {
      await server.close();
      await app.remove();
    }
  }, 240_000);
});
