// Pictures of the printer for round 6 part 2 (spec: machine-printer): the Morning Paper at rest (empty), mid-print, at the
// cut and finished, at 1920 by 1080 and 390 wide, in the light and the dark look. The look is forced on the root so the
// pictures show the printer's tokens whatever the page frame does. Weather and news come from fixtures.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/printer-shots.ts [outDir]
// Pictures: <outDir>/<desktop|phone>-<light|dark>-<rest|printing|cut|done>.png (default records/images/round6/p2).
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/round6/p2");
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");
const SIZES = [
  { name: "desktop", viewport: { width: 1920, height: 1080 } },
  { name: "phone", viewport: { width: 390, height: 844 } },
] as const;

const scratch = mkdtempSync(join(tmpdir(), "printer-shots-"));
const configFile = here("../../apps/brief/vite.config.ts");
await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, open: false } });
const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
const browser = await chromium.launch({ headless: true });
try {
  for (const size of SIZES) {
    for (const look of ["light", "dark"] as const) {
      const context = await browser.newContext({ viewport: size.viewport, serviceWorkers: "block" });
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
      await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
      const shot = (kind: string) => page.screenshot({ path: join(outDir, `${size.name}-${look}-${kind}.png`) });
      await page.waitForTimeout(600);
      await shot("rest");
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector('[data-feeding="on"]', { timeout: 10_000 });
      await page.waitForTimeout(1200);
      await shot("printing");
      await page.waitForSelector('[data-cut="on"]', { timeout: 40_000 });
      await page.waitForTimeout(300);
      await shot("cut");
      await page.waitForSelector('[data-feeding="on"]', { state: "detached", timeout: 10_000 });
      await page.waitForTimeout(300);
      await shot("done");
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise<void>((done) => server.httpServer.close(() => done()));
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`Pictures are in ${outDir}`);
process.exit(0);
