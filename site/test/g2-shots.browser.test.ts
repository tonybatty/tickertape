import { readFileSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { afterAll, beforeAll, describe, it } from "vitest";
import { startApp as startBrief } from "../../apps/brief/test/e2e/harness.js";
import { buildApp as buildStories } from "../../apps/stories/test/helpers/build.js";
import { startPreview as previewStories } from "../../apps/stories/test/helpers/browser.js";
import { buildSite, servePreview } from "./helpers/build-site";

// Makes the Group 2 pictures of the polish record (records/2026-12-03-polish.md). Off unless G2_SHOTS is set:
//   G2_SHOTS=before G2_OUT=/path pnpm exec vitest run site/test/g2-shots.browser.test.ts
// "before" waits a short time for the middle of a fast feed; "after" waits for the middle of the slow one.
// The network is blocked: the weather and news answer from the fixtures in apps/brief/test/fixtures.

const MODE = process.env["G2_SHOTS"];
const OUT = process.env["G2_OUT"] ?? join(fileURLToPath(new URL("../../records/images/polish/g2", import.meta.url)));
const SLOW = MODE === "after";
const WEATHER = JSON.parse(readFileSync(new URL("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json", import.meta.url), "utf8"));
const NEWS = readFileSync(new URL("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json", import.meta.url), "utf8");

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

describe.skipIf(MODE === undefined)("Group 2 pictures", () => {
  it("the Morning Paper", async () => {
    const app = await startBrief();
    try {
      for (const [label, w, h] of [["1920", 1920, 1080], ["390", 390, 844]] as const) {
        const ctx = await context(w, h);
        const page = await ctx.newPage();
        await page.goto(app.url);
        await page.waitForTimeout(1500);
        await shot(page, `paper-${label}-open`);
        await page.locator('[data-testid="print-button"] button').click();
        await page.waitForTimeout(SLOW ? 3500 : 350);
        await shot(page, `paper-${label}-mid`);
        await page.waitForFunction(() => document.querySelector(".tt-press-lamp")?.textContent === "READY", undefined, { timeout: 30_000 });
        await page.waitForTimeout(1200);
        await shot(page, `paper-${label}-end`);
        await ctx.close();
      }
    } finally {
      await app.stop();
    }
  }, 180_000);

  it("the site hello receipt", async () => {
    const built = await buildSite({ env: {} });
    const server = await servePreview(built.outDir);
    try {
      for (const [label, w, h] of [["1920", 1920, 1080], ["1366", 1366, 768], ["390", 390, 844]] as const) {
        const ctx = await context(w, h);
        const page = await ctx.newPage();
        await page.goto(server.url);
        await page.waitForTimeout(SLOW ? 1500 : 150);
        await shot(page, `site-${label}-mid`);
        await page.waitForTimeout(SLOW ? 6000 : 2500);
        await shot(page, `site-${label}-end`);
        await ctx.close();
      }
    } finally {
      await server.close();
      await built.remove();
    }
  }, 180_000);

  it("the Story dispenser", async () => {
    const app = await buildStories({});
    const server = await previewStories(app.outDir);
    try {
      for (const [label, w, h] of [["1920", 1920, 1080], ["390", 390, 844]] as const) {
        const ctx = await context(w, h);
        const page = await ctx.newPage();
        await page.goto(server.url);
        await page.waitForTimeout(1000);
        await shot(page, `stories-${label}-waiting`);
        await page.getByRole("button", { name: "Choose a 5 minute story" }).click();
        await page.getByRole("button", { name: "Print story" }).click();
        await page.waitForTimeout(SLOW ? 2500 : 500);
        await shot(page, `stories-${label}-mid`);
        await page.getByText("Your story is ready to read.").waitFor({ timeout: 40_000 });
        await page.waitForTimeout(1500);
        await shot(page, `stories-${label}-end`);
        await ctx.close();
      }
    } finally {
      await server.close();
      await app.remove();
    }
  }, 240_000);
});
