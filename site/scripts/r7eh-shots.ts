// Pictures and recordings for round 7 groups E and H (specs print-controls, printer-settings, receipt-paper-size).
// The three pages at 1920 by 1080 and 390 by 844, light and dark: the first screen on load, during a print and after it.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/r7eh-shots.ts <label> [repoRoot]
// `repoRoot` lets the same script picture another checkout (the "before" pictures). Pictures go to
// records/images/round7/eh/<page>-<size>-<look>-<moment>-<label>.png; recordings to records-videos/round7/eh/ (git-ignored).
// Weather and news come from the test fixtures. No other host is reachable.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Page } from "playwright";
import { build, preview } from "vite";

const [label, rootArg] = process.argv.slice(2);
if (label === undefined) throw new Error("Usage: r7eh-shots.ts <label> [repoRoot]");
const root = resolve(rootArg ?? ".");
const outDir = resolve("records/images/round7/eh");
const videoDir = resolve("records-videos/round7/eh");
mkdirSync(outDir, { recursive: true });
mkdirSync(videoDir, { recursive: true });

const WEATHER = JSON.parse(readFileSync(join(root, "apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(join(root, "apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");

const SIZES = [
  { name: "1920", viewport: { width: 1920, height: 1080 } },
  { name: "390", viewport: { width: 390, height: 844 } },
] as const;

async function serve(configFile: string): Promise<{ url: string; stop(): Promise<void> }> {
  const scratch = mkdtempSync(join(tmpdir(), "r7eh-shots-"));
  await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
  const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false } });
  const local = server.resolvedUrls?.local[0];
  if (local === undefined) throw new Error("The preview server gave no address.");
  return {
    url: new URL(server.config.base, local).href,
    stop: async () => {
      await new Promise<void>((done) => server.httpServer.close(() => done()));
      rmSync(scratch, { recursive: true, force: true });
    },
  };
}

const apps = {
  site: await serve(join(root, "site/vite.config.ts")),
  stories: await serve(join(root, "apps/stories/vite.config.ts")),
  brief: await serve(join(root, "apps/brief/vite.config.ts")),
};

async function printStory(page: Page): Promise<void> {
  const print = page.getByRole("button", { name: "Print story" });
  if ((await print.count()) > 0) await print.click();
  else await page.locator(".shelf-button").last().click();
}

const browser = await chromium.launch({ headless: true });
try {
  for (const size of SIZES) {
    for (const look of ["light", "dark"] as const) {
      const context = await browser.newContext({
        viewport: size.viewport,
        colorScheme: look,
        serviceWorkers: "block",
        recordVideo: { dir: videoDir, size: { width: Math.min(size.viewport.width, 1280), height: Math.min(size.viewport.height, 720) } },
      });
      // The Story dispenser takes its look from Dark tales.
      await context.addInitScript((dark) => localStorage.setItem("stories.settings", JSON.stringify({ darkTales: dark })), look === "dark");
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
      const shot = (page: Page, app: string, moment: string) => page.screenshot({ path: join(outDir, `${app}-${size.name}-${look}-${moment}-${label}.png`) });

      let page = await context.newPage();
      await page.goto(apps.site.url);
      await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 15_000 });
      await page.waitForTimeout(3500);
      await shot(page, "site", "first");
      await page.close();

      page = await context.newPage();
      await page.goto(apps.stories.url);
      await page.waitForSelector(".shelf-button");
      await shot(page, "stories", "first");
      await printStory(page);
      await page.waitForTimeout(1500);
      await shot(page, "stories", "during");
      await page.click('[data-testid="receipt"] .tt-paper').catch(() => undefined);
      await page.waitForTimeout(1500);
      await shot(page, "stories", "after");
      await page.close();

      page = await context.newPage();
      await page.goto(apps.brief.url);
      await page.waitForSelector('[data-testid="screen-paper"]', { timeout: 20_000 });
      await page.waitForTimeout(1500);
      await shot(page, "brief", "first");
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForTimeout(1500);
      await shot(page, "brief", "during");
      await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 40_000 });
      await page.waitForTimeout(500);
      await shot(page, "brief", "after");
      await page.close();
      await context.close();
    }
  }
} finally {
  await browser.close();
  for (const app of Object.values(apps)) await app.stop();
}
console.log(`Pictures (${label}) are in ${outDir}`);
process.exit(0);
