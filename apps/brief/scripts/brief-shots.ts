// Pictures of the Morning Paper for round 6 part 5 (spec: machine-paper): waiting, mid-print and done, at 1920 by 1080 and
// 390 wide, in the light look and with the Daily Haunt on (the dark look). Weather and news come from fixtures.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs apps/brief/scripts/brief-shots.ts <vite config> <outDir>
// Pictures: <outDir>/<desktop|phone>-<light|dark>-<waiting|printing|done>.png
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { build, preview } from "vite";

const configFile = resolve(process.argv[2] ?? "apps/brief/vite.config.ts");
const outDir = resolve(process.argv[3] ?? "records/images/round6/brief");
mkdirSync(outDir, { recursive: true });
const fixtures = resolve("apps/brief/test/fixtures");
const WEATHER = JSON.parse(readFileSync(join(fixtures, "open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(join(fixtures, "wikipedia-featured-2026-12-01.json"), "utf8");
const SIZES = [
  { name: "desktop", viewport: { width: 1920, height: 1080 } },
  { name: "phone", viewport: { width: 390, height: 844 } },
] as const;

const scratch = mkdtempSync(join(tmpdir(), "brief-shots-"));
await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, open: false } });
const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
const browser = await chromium.launch({ headless: true });
try {
  for (const size of SIZES) {
    for (const look of ["light", "dark"] as const) {
      const context = await browser.newContext({ viewport: size.viewport, deviceScaleFactor: size.name === "phone" ? 2 : 1, serviceWorkers: "block" });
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
      const page = await context.newPage();
      await page.goto(url);
      await page.waitForSelector('[data-testid="print-button"] button', { timeout: 20_000 });
      if (look === "dark") await page.getByRole("switch").click();
      const shot = (kind: string) => page.screenshot({ path: join(outDir, `${size.name}-${look}-${kind}.png`) });
      await page.waitForTimeout(700);
      await shot("waiting");
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector('[data-feeding="on"]', { timeout: 10_000 });
      await page.waitForTimeout(1800);
      await shot("printing");
      await page.waitForSelector('[data-feeding="on"]', { state: "detached", timeout: 40_000 });
      await page.waitForTimeout(1300);
      // The visitor reads the finished paper by scrolling; the picture starts at the printer.
      await page.evaluate(() => document.querySelector(".machine-paper")!.scrollIntoView({ behavior: "auto", block: "start" }));
      await page.waitForTimeout(200);
      await shot("done");
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.httpServer.close();
}
