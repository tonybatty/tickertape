// Builds the page mockups and takes their pictures. Mockups only: nothing here is part of an app or the site.
// Run from the repo root:
//   node --import ./kit/core/scripts/register.mjs explore/page-design/shoot.ts [paper|site|gallery ...]
// VERSIONS=before,A,B (default) picks which versions to build. before = the real page, A and B = the copies here.
// Each page is built, served by `vite preview` on the loopback address and photographed in headless Chromium
// at laptop 1366x768 and phone 390x844. The Morning Paper's weather and news are answered from the test fixtures.
// Every other outside request is refused.
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { build, preview, type InlineConfig } from "vite";

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const OUT = here("shots/");
const BUILD = here(".build/");
mkdirSync(OUT, { recursive: true });

const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");

type PageName = "paper" | "site" | "gallery";
type Version = "before" | "A" | "B";

function configFor(page: PageName, version: Version): { config: InlineConfig; path: string } {
  const outDir = join(BUILD, `${page}-${version}`);
  const path = page === "paper" ? (version === "before" ? "paper/" : "") : page === "site" ? "" : "gallery/";
  // The real Morning Paper has its own config. Everything else is built by vite.page.config.ts, which reads these.
  process.env["PAGE"] = page;
  process.env["VERSION"] = version;
  process.env["OUTDIR"] = outDir;
  const configFile = version === "before" && page === "paper" ? here("../../apps/brief/vite.config.ts") : here("vite.page.config.ts");
  return { config: { configFile, logLevel: "silent", build: { outDir, emptyOutDir: true } }, path };
}

const SIZES = [
  { name: "laptop", viewport: { width: 1366, height: 768 }, scale: 1 },
  { name: "phone", viewport: { width: 390, height: 844 }, scale: 2 },
] as const;

const browser = await chromium.launch({ headless: true });
const requested = process.argv.slice(2);
const pages = (requested.length > 0 ? requested : ["paper", "site", "gallery"]) as PageName[];
const report: string[] = [];

try {
  for (const page of pages) {
    for (const version of (process.env["VERSIONS"] ?? "before,A,B").split(",") as Version[]) {
      const { config, path } = configFor(page, version);
      await build(config);
      const server = await preview({ ...config, preview: { host: "127.0.0.1", port: 0, open: false } });
      const local = server.resolvedUrls?.local[0];
      if (local === undefined) throw new Error("The preview server gave no address.");
      const url = new URL(path, new URL(server.config.base, local)).href;
      for (const size of SIZES) {
        const context = await browser.newContext({ viewport: size.viewport, deviceScaleFactor: size.scale, reducedMotion: "reduce", serviceWorkers: "block" });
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
        const tab = await context.newPage();
        await tab.goto(url);
        await settle(tab, page);
        const name = (kind: "first" | "full") => join(OUT, `${page}-${version}-${size.name}-${kind}.png`);
        await tab.screenshot({ path: name("first") });
        report.push(`${page}-${version}-${size.name}: ${await measure(tab, page, size.viewport.height)}`);
        await tab.screenshot({ path: name("full"), fullPage: true });
        await context.close();
      }
      await new Promise<void>((done) => server.httpServer.close(() => done()));
    }
  }
} finally {
  await browser.close();
}
console.log(report.join("\n"));
console.log(`Pictures written to ${resolve(OUT)}`);

/** Waits until the page has drawn what it shows, in the judge look (Daily Haunt on) for the paper. */
async function settle(tab: Page, page: PageName): Promise<void> {
  if (page === "paper") {
    await tab.waitForSelector('[data-testid="screen-paper"] canvas', { timeout: 20_000 });
    // A folded form hides the switch: open the folds, switch the look on, then fold them as they were.
    const folded = await tab.evaluate(() => [...document.querySelectorAll("details")].map((d) => !d.open));
    await tab.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    await tab.getByRole("switch", { name: /Daily Haunt/ }).setChecked(true);
    await tab.evaluate((was) => document.querySelectorAll("details").forEach((d, i) => (d.open = !was[i])), folded);
    await tab.evaluate(() => {
      window.scrollTo(0, 0);
      document.querySelectorAll(".machine-paper").forEach((el) => (el.scrollTop = 0));
    });
    await tab.waitForTimeout(1500);
  } else if (page === "site") {
    await tab.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 10_000 });
    await tab.click("[data-hello-paper] .tt-paper");
    await tab.waitForTimeout(900);
    await tab.evaluate(() => window.scrollTo(0, 0));
  } else {
    await tab.waitForSelector('canvas[data-drawn="true"]', { state: "attached", timeout: 10_000 });
    await tab.waitForTimeout(500);
  }
}

/** Facts about the first screen that the roadmap answers depend on. */
async function measure(tab: Page, page: PageName, height: number): Promise<string> {
  return tab.evaluate(
    ({ page, height }) => {
      const box = (selector: string) => {
        const el = document.querySelector(selector);
        if (el === null) return "missing";
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return `${Math.round(r.top)}..${Math.round(r.bottom)}${style.position === "fixed" ? " fixed" : ""}`;
      };
      const sideways = document.documentElement.scrollWidth > window.innerWidth ? "SIDEWAYS SCROLL" : "no sideways scroll";
      if (page === "paper") return `viewport h ${height}; print ${box('[data-testid="print-button"] button')}; paper ${box('[data-testid="screen-paper"] canvas')}; ${sideways}`;
      if (page === "site") return `viewport h ${height}; h1 ${box("h1")}; cards ${[...document.querySelectorAll(".app-card")].map((c) => Math.round(c.getBoundingClientRect().bottom)).join(",")}; code ${box(".code")}; ${sideways}`;
      return `viewport h ${height}; page h ${document.documentElement.scrollHeight}; ${sideways}`;
    },
    { page, height },
  );
}
