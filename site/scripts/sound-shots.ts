// Pictures of the sound plate (spec: printer-sound): the Morning Paper at 1920 by 1080, light and dark, with the plate off and
// on, at rest and while printing. The look is forced on the root. Weather and news come from fixtures.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/sound-shots.ts [outDir]
// Pictures: <outDir>/<light|dark>-<off|on>-<rest|printing>.png (default records/images/round6/sound).
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/round6/sound");
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");
const viewport = { width: 1920, height: 1080 };
const scratch = mkdtempSync(join(tmpdir(), "sound-shots-"));
const configFile = here("../../apps/brief/vite.config.ts");
await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, open: false } });
const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
const browser = await chromium.launch({ headless: true });
try {
  for (const look of ["light", "dark"] as const) {
    for (const sound of ["off", "on"] as const) {
      const context = await browser.newContext({ viewport, serviceWorkers: "block" });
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
      if (sound === "on") await page.locator(".tt-press-sound").click();
      const shot = (kind: string) => page.screenshot({ path: join(outDir, `${look}-${sound}-${kind}.png`) });
      await page.waitForTimeout(600);
      await shot("rest");
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector('[data-window="on"]', { timeout: 10_000 });
      await page.waitForTimeout(1200);
      await shot("printing");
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
