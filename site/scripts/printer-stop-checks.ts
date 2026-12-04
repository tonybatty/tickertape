// Checks and pictures for spec printer-stop: the tear lip sits above the paper, and the paper stops where it stays.
// Runs the Story dispenser and the Morning Paper, light and dark, at 1920 by 1080 and 390 wide. Per run it prints one JSON line:
//   lipGap   the paper's top edge minus the bottom of the lip and of the printer body (must be >= 0), before, during, after printing
//   covered  what is at the middle of the first drawn row after printing (must be the canvas, not the lip)
//   drift    largest change of the paper's bounding box in 50 ms samples from the last feed step to 1.5 s after it (must be 0)
//   knife    elements or generated content for a knife line (must be none)
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/printer-stop-checks.ts [outDir]
// Pictures (end of printing): <outDir>/<story|paper>-<desktop|phone>-<light|dark>.png (default records/images/printer-stop/after).
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/printer-stop/after");
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");
const SIZES = [
  { name: "desktop", viewport: { width: 1920, height: 1080 } },
  { name: "phone", viewport: { width: 390, height: 844 } },
] as const;
const APPS = [
  { name: "story", config: "../../apps/stories/vite.config.ts", start: (page: Page) => page.getByRole("button", { name: "Print a 5 minute story" }) },
  { name: "paper", config: "../../apps/brief/vite.config.ts", start: (page: Page) => page.locator('[data-testid="print-button"] button') },
] as const;

type Geometry = { paperTop: number; paperBottom: number; paperLeft: number; paperWidth: number; lipBottom: number; bodyBottom: number };
const geometry = (): Geometry | null => {
  const rect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect() ?? null;
  const paper = rect(".tt-press > .tt-paper");
  const lip = rect(".tt-press-lip");
  const body = rect(".tt-press-body");
  if (paper === null || lip === null || body === null) return null;
  return { paperTop: paper.top, paperBottom: paper.bottom, paperLeft: paper.left, paperWidth: paper.width, lipBottom: lip.bottom, bodyBottom: body.bottom };
};

const scratch = mkdtempSync(join(tmpdir(), "printer-stop-"));
const browser = await chromium.launch({ headless: true });
const servers: { close(): Promise<void> }[] = [];
const results: unknown[] = [];
try {
  for (const app of APPS) {
    const configFile = here(app.config);
    const dist = join(scratch, app.name);
    await build({ configFile, logLevel: "silent", build: { outDir: dist, emptyOutDir: true } });
    const server = await preview({ configFile, logLevel: "silent", build: { outDir: dist }, preview: { host: "127.0.0.1", port: 0, open: false } });
    servers.push({ close: () => new Promise<void>((done) => server.httpServer.close(() => done())) });
    const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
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
        await app.start(page).waitFor({ timeout: 20_000 });
        await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
        await page.waitForTimeout(500);
        const before = await page.evaluate(geometry);
        await app.start(page).click();
        await page.waitForSelector('[data-feeding="on"]', { timeout: 15_000 });
        await page.waitForTimeout(800);
        const during = await page.evaluate(geometry);
        // From the first sample of the cut window (the last feed step is done) for 1.5 s, every 50 ms.
        await page.waitForSelector('[data-cut="on"]', { timeout: 60_000 });
        const samples = await page.evaluate(async (source) => {
          const g = new Function(`return (${source})`)() as () => unknown;
          const out: unknown[] = [];
          for (let i = 0; i <= 30; i += 1) {
            out.push(g());
            await new Promise((done) => setTimeout(done, 50));
          }
          return out;
        }, geometry.toString());
        await page.waitForSelector('[data-feeding="on"]', { state: "detached", timeout: 10_000 });
        await page.waitForTimeout(300);
        const after = await page.evaluate(geometry);
        const covered = await page.evaluate(() => {
          const canvas = document.querySelector(".tt-press > .tt-paper canvas");
          if (canvas === null) return "no canvas";
          const r = canvas.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + 3);
          return hit === canvas ? "canvas" : `${hit?.tagName}.${hit instanceof Element ? hit.className : ""}`;
        });
        const knife = await page.evaluate(() => {
          const press = document.querySelector(".tt-press");
          const content = (pseudo: string) => (press === null ? "none" : getComputedStyle(press, pseudo).content);
          return { elements: document.querySelectorAll('[class*="knife"]').length, after: content("::after"), before: content("::before") };
        });
        await page.screenshot({ path: join(outDir, `${app.name}-${size.name}-${look}.png`) });
        const gaps = (g: Geometry | null) => (g === null ? null : Math.min(g.paperTop - g.lipBottom, g.paperTop - g.bodyBottom));
        const keys = ["paperTop", "paperBottom", "paperLeft", "paperWidth"] as const;
        const list = [...(samples as Geometry[]), ...(after === null ? [] : [after])];
        const drift = Math.max(...keys.map((k) => Math.max(...list.map((s) => Math.abs(s[k] - list[0]![k])))));
        results.push({ app: app.name, size: size.name, look, lipGap: { before: gaps(before), during: gaps(during), after: gaps(after) }, covered, drift, knife });
        await context.close();
      }
    }
  }
  for (const r of results) console.log(JSON.stringify(r));
} finally {
  await browser.close();
  for (const s of servers) await s.close();
  rmSync(scratch, { recursive: true, force: true });
}
process.exit(0);
