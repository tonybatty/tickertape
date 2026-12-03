// Pictures and recordings for round 7 (groups F, A and B): the site hello receipt, the Story dispenser and the Morning Paper,
// at 1920 by 1080 and 390 wide, in the light and the dark look: at rest, during the print and after it. A webm recording of one
// print per page and size (light look). The look is forced on the root. Weather and news come from fixtures.
// Run from the repo root of the tree to picture:
//   node --import ./kit/core/scripts/register.mjs site/scripts/round7-shots.ts <outDir>
// Pictures: <outDir>/<page>-<desktop|phone>-<light|dark>-<rest|during|after>.png. Recordings: <outDir>/<page>-<desktop|phone>.webm.
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/round7/x");
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");
const SIZES = [
  { name: "desktop", viewport: { width: 1920, height: 1080 } },
  { name: "phone", viewport: { width: 390, height: 844 } },
] as const;

async function serve(configFile: string): Promise<{ url: string; stop(): Promise<void> }> {
  const scratch = mkdtempSync(join(tmpdir(), "round7-shots-"));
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

interface Flow {
  name: string;
  url: string;
  /** Waits for the page to be ready and presses print. Hello prints by itself. */
  start(page: Page): Promise<void>;
  /** Waits until some paper is out. */
  during(page: Page): Promise<void>;
  /** Waits until the print has finished. */
  after(page: Page): Promise<void>;
}

const paperOut = async (page: Page): Promise<void> => void (await page.waitForSelector(".tt-paper canvas", { timeout: 30_000 }));
const settled = async (page: Page): Promise<void> => {
  await page.waitForSelector(".tt-screen-printer:not([data-feeding]):not([data-feeding]):not([data-cut])", { timeout: 60_000 });
  await page.waitForTimeout(500);
};

const sites = { site: await serve(here("../../site/vite.config.ts")), stories: await serve(here("../../apps/stories/vite.config.ts")), brief: await serve(here("../../apps/brief/vite.config.ts")) };
const flows: Flow[] = [
  {
    name: "site",
    url: sites.site.url,
    start: async () => undefined,
    during: async (page) => {
      await paperOut(page);
      await page.waitForTimeout(500);
    },
    after: async (page) => {
      await page.waitForTimeout(6000);
      await settled(page);
    },
  },
  {
    name: "stories",
    url: sites.stories.url,
    start: async (page) => {
      await page.waitForSelector(".shelf-button");
      await page.locator(".shelf-button").first().click();
    },
    during: async (page) => {
      await paperOut(page);
      await page.waitForTimeout(900);
    },
    after: settled,
  },
  {
    name: "brief",
    url: sites.brief.url,
    start: async (page) => {
      await page.waitForSelector('[data-testid="print-button"] button', { timeout: 20_000 });
      await page.waitForTimeout(600);
      await page.locator('[data-testid="print-button"] button').click();
    },
    during: async (page) => {
      await paperOut(page);
      await page.waitForTimeout(1200);
    },
    after: settled,
  },
];

const browser = await chromium.launch({ headless: true });
try {
  for (const flow of flows) {
    for (const size of SIZES) {
      for (const look of ["light", "dark"] as const) {
        const record = look === "light" ? { dir: mkdtempSync(join(tmpdir(), "round7-video-")), size: size.viewport } : undefined;
        const context = await browser.newContext({ viewport: size.viewport, serviceWorkers: "block", ...(record ? { recordVideo: record } : {}) });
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
        await context.addInitScript((value) => {
          try {
            localStorage.setItem("tickertape-look", value);
          } catch {
            // no storage
          }
        }, look);
        const page = await context.newPage();
        const shot = (kind: string) => page.screenshot({ path: join(outDir, `${flow.name}-${size.name}-${look}-${kind}.png`) });
        // The site prints by itself on load, so its rest picture is the first frame.
        await page.goto(flow.url);
        await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
        if (flow.name !== "site") {
          await page.waitForTimeout(800);
          await shot("rest");
        }
        await flow.start(page);
        await flow.during(page);
        await shot("during");
        await flow.after(page);
        await shot("after");
        await context.close();
        if (record !== undefined) {
          const video = page.video();
          if (video !== null) renameSync(await video.path(), join(outDir, `${flow.name}-${size.name}.webm`));
          rmSync(record.dir, { recursive: true, force: true });
        }
      }
    }
  }
} finally {
  await browser.close();
  await Promise.all(Object.values(sites).map((s) => s.stop()));
}
console.log(`Pictures and recordings are in ${outDir}`);
process.exit(0);
