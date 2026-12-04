// Pictures for the finish-up round (spec: finish-pages-readme), all at 1920 by 1080 from the real apps.
//   readme: the README pictures, written to docs/images/ (site-first.png, morning-paper-printing.png, daily-haunt-printing.png, story-dispenser-story-out.png).
//   before | after: the Morning Paper in the Daily Haunt, on first load (the waiting line) and the switch close up, written to
//   <outDir>/haunt-waiting-<phase>.png and <outDir>/haunt-switch-<phase>.png (default records/images/finish/g34).
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/readme-shots.ts <readme|before|after> [outDir]
// Weather and news come from fixtures. No other host is reachable. Model: site/scripts/page-shots.ts.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright";
import { build, preview } from "vite";

const [phase, outArg] = process.argv.slice(2);
if (phase !== "readme" && phase !== "before" && phase !== "after") throw new Error("Usage: readme-shots.ts <readme|before|after> [outDir]");
const outDir = resolve(outArg ?? (phase === "readme" ? "docs/images" : "records/images/finish/g34"));
mkdirSync(outDir, { recursive: true });

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");

async function serve(configFile: string): Promise<{ url: string; stop(): Promise<void> }> {
  const scratch = mkdtempSync(join(tmpdir(), "readme-shots-"));
  await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
  const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false } });
  const local = server.resolvedUrls?.local[0];
  if (local === undefined) throw new Error("The preview server gave no address.");
  return {
    url: new URL(server.config.base, local).href,
    stop: async () => {
      await new Promise<void>((resolveClose) => server.httpServer.close(() => resolveClose()));
      rmSync(scratch, { recursive: true, force: true });
    },
  };
}

const brief = await serve(here("../../apps/brief/vite.config.ts"));
const stories = phase === "readme" ? await serve(here("../../apps/stories/vite.config.ts")) : null;
const site = phase === "readme" ? await serve(here("../vite.config.ts")) : null;
const browser: Browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, serviceWorkers: "block" });
  await context.route("**/*", async (route) => {
    const request = route.request().url();
    const parsed = new URL(request);
    const cors = { "access-control-allow-origin": "*" };
    if (parsed.hostname === "127.0.0.1") await route.continue();
    else if (request.startsWith("https://api.open-meteo.com/v1/forecast")) {
      const date = parsed.searchParams.get("start_date") ?? "";
      await route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify({ ...WEATHER, daily: { ...WEATHER.daily, time: [date] } }) });
    } else if (request.startsWith("https://api.wikimedia.org/feed/v1/")) {
      await route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: NEWS });
    } else await route.abort();
  });

  if (phase === "readme") {
    // The Morning Paper a moment after Print paper is pressed, with the paper part way out of the press.
    let page = await context.newPage();
    await page.goto(brief.url);
    await page.waitForSelector('[data-testid="machine-waiting"]', { timeout: 20_000 });
    await page.locator('[data-testid="print-button"] button').click();
    await page.waitForSelector('.tt-paper canvas', { timeout: 30_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(outDir, "morning-paper-printing.png") });
    await page.close();

    // The Daily Haunt a moment after Print paper is pressed. A local build opens with it off, so the switch is turned on first.
    page = await context.newPage();
    await page.goto(brief.url);
    const haunt = page.getByRole("switch", { name: /Daily Haunt/ });
    await haunt.waitFor();
    if ((await haunt.getAttribute("aria-checked")) !== "true") await haunt.click();
    await page.waitForSelector(".desk.haunt");
    await page.waitForSelector('[data-testid="machine-waiting"]', { timeout: 20_000 });
    await page.locator('[data-testid="print-button"] button').click();
    await page.waitForSelector('.tt-paper canvas', { timeout: 30_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(outDir, "daily-haunt-printing.png") });
    await page.close();

    // The Story dispenser part way through a print: the paper is still coming down out of the slot, so nobody taps it to finish.
    page = await context.newPage();
    await page.goto(stories!.url);
    await page.waitForSelector(".shelf-button");
    await page.locator(".shelf-button").first().click();
    await page.getByRole("button", { name: "Print story" }).click();
    await page.waitForSelector('.tt-paper canvas', { timeout: 15_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(outDir, "story-dispenser-story-out.png") });
    await page.close();

    // The site on first load.
    page = await context.newPage();
    await page.goto(site!.url);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(outDir, "site-first.png") });
    await page.close();
  } else {
    // The Morning Paper with the Daily Haunt on, before anything has printed. A local build opens with it off, so the switch is turned on.
    const page = await context.newPage();
    await page.goto(brief.url);
    const haunt = page.getByRole("switch", { name: /Daily Haunt/ });
    await haunt.waitFor();
    if ((await haunt.getAttribute("aria-checked")) !== "true") await haunt.click();
    await page.waitForSelector(".desk.haunt");
    await page.waitForSelector('[data-testid="machine-waiting"]', { timeout: 20_000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(outDir, `haunt-waiting-${phase}.png`) });
    await haunt.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(outDir, `haunt-switch-${phase}.png`) });
    await page.close();
  }
  await context.close();
} finally {
  await browser.close();
  await brief.stop();
  await stories?.stop();
  await site?.stop();
}
console.log(`Pictures (${phase}) are in ${outDir}`);
process.exit(0);
