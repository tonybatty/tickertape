// Pictures of the three pages for the night 2 record (spec: newspaper-pages): the site, the Story dispenser and the
// Morning Paper, at laptop and phone width, on first load and after a print. Weather and news come from fixtures.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/page-shots.ts <before|after> [outDir]
// Pictures: <outDir>/<site|stories|brief>-<laptop|phone>-<first|printed>-<before|after>.png
// (default records/images/night2/job7). The whole page is taken. No other host is reachable.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright";
import { build, preview } from "vite";

const [phase, outArg] = process.argv.slice(2);
if (phase !== "before" && phase !== "after") throw new Error("Usage: page-shots.ts <before|after> [outDir]");
const outDir = resolve(outArg ?? "records/images/night2/job7");
mkdirSync(outDir, { recursive: true });

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");

const SIZES = [
  { name: "laptop", viewport: { width: 1366, height: 768 }, scale: 1 },
  { name: "phone", viewport: { width: 390, height: 844 }, scale: 2 },
] as const;

async function serve(configFile: string): Promise<{ url: string; stop(): Promise<void> }> {
  const scratch = mkdtempSync(join(tmpdir(), "page-shots-"));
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

const site = await serve(here("../vite.config.ts"));
const stories = await serve(here("../../apps/stories/vite.config.ts"));
const brief = await serve(here("../../apps/brief/vite.config.ts"));
const browser: Browser = await chromium.launch({ headless: true });
try {
  for (const size of SIZES) {
    const context = await browser.newContext({ viewport: size.viewport, deviceScaleFactor: size.scale, serviceWorkers: "block" });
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
    const shot = (page: Awaited<ReturnType<typeof context.newPage>>, app: string, kind: string) =>
      page.screenshot({ path: join(outDir, `${app}-${size.name}-${kind}-${phase}.png`), fullPage: true });

    // The site: the sample receipt is drawn on load; a tap finishes the feed.
    let page = await context.newPage();
    await page.goto(site.url);
    await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 15_000 });
    await shot(page, "site", "first");
    await page.click("[data-hello-paper] .tt-paper");
    await page.waitForTimeout(1200);
    await shot(page, "site", "printed");
    await page.close();

    // The Story dispenser: the first picture is the waiting machine, the second is the story printed.
    page = await context.newPage();
    await page.goto(stories.url);
    await page.waitForSelector(".shelf-button");
    await shot(page, "stories", "first");
    await page.locator(".shelf-button").first().click();
    await page.waitForSelector('[data-testid="receipt"] canvas', { timeout: 15_000 });
    await page.click('[data-testid="receipt"] .tt-paper').catch(() => undefined);
    await page.waitForTimeout(2500);
    await shot(page, "stories", "printed");
    await page.close();

    // The Morning Paper.
    page = await context.newPage();
    await page.goto(brief.url);
    await page.waitForSelector('[data-testid="screen-paper"] canvas', { timeout: 20_000 });
    await page.waitForTimeout(1200);
    await shot(page, "brief", "first");
    await page.locator('[data-testid="print-button"] button').click();
    await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
    await page.waitForTimeout(500);
    await shot(page, "brief", "printed");
    await page.close();

    // The Morning Paper with the Daily Haunt on. A release build opens with it on; a local build opens with it off,
    // so the switch is turned on here and the picture is the same either way.
    page = await context.newPage();
    await page.goto(brief.url);
    await page.waitForSelector('[data-testid="screen-paper"] canvas', { timeout: 20_000 });
    const haunt = page.getByRole("switch", { name: /Daily Haunt/ });
    if ((await haunt.getAttribute("aria-checked")) !== "true") await haunt.click();
    await page.waitForTimeout(1200);
    await shot(page, "brief-haunt", "first");
    await page.locator('[data-testid="print-button"] button').click();
    await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
    await page.waitForTimeout(500);
    await shot(page, "brief-haunt", "printed");
    await page.close();
    await context.close();
  }
} finally {
  await browser.close();
  await site.stop();
  await stories.stop();
  await brief.stop();
}
console.log(`Pictures (${phase}) are in ${outDir}`);
process.exit(0);
