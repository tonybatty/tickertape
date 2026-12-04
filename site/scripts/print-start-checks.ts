// Checks and pictures for the start of a print (morning fix 1d, front-exit-printer spec, requirement 5): during the first 600 ms after
// Print exactly one paper holds canvases, no finished receipt shows before the feed, and nothing else looks like a second receipt (the
// blank tongue under the printer). Also the second print after a first. Three pages, 1920 by 1080 and 390 wide, light and dark.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/print-start-checks.ts [outDir] [label]
// Every animation frame is logged inside the page; a cropped picture of the printer is taken in a burst of about every 20 ms.
// Pictures: <outDir>/<site|story|paper>-<desktop|phone>-<light|dark>-<label>-<first|second>-<nn>.png. With label "after" a failed check exits 1.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/morning-1d/start");
const label = process.argv[3] ?? "after";
const only = process.argv[4] ?? "";
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");
const SIZES = [
  { name: "desktop", viewport: { width: 1920, height: 1080 } },
  { name: "phone", viewport: { width: 390, height: 844 } },
] as const;
const APPS = [
  { name: "site", config: "../vite.config.ts", pre: null, start: null },
  { name: "story", config: "../../apps/stories/vite.config.ts", pre: (page: Page) => page.getByRole("button", { name: "Choose a 5 minute story" }), start: (page: Page) => page.getByRole("button", { name: "Print story" }) },
  { name: "paper", config: "../../apps/brief/vite.config.ts", pre: null, start: (page: Page) => page.locator('[data-testid="print-button"] button') },
] as const;

interface Frame {
  t: number;
  papers: number;
  canvases: number;
  /** Paper box height, and the height of its canvases that lie inside the box (what shows). */
  paperH: number;
  shown: number;
  reveal: boolean;
  /** The tongue (the body's ::before): drawn, moving (animated, shifted or faded), and how far below the paper's bottom it reaches. */
  tongue: boolean;
  tongueMoves: boolean;
  tongueBelow: number;
  /** Screen printers and loose canvases anywhere on the page. */
  printers: number;
  looseCanvases: number;
}

/** Installed before the page loads: logs one record per animation frame from `window.__log.start()` for `ms`. */
function installLogger(): void {
  const w = window as unknown as { __log: { frames: Frame[]; clickT: number; start(ms: number): void } };
  const log = { frames: [] as Frame[], clickT: -1, start(ms: number): void {
    log.clickT = -1;
    const t00 = performance.now();
    document.addEventListener("click", () => { if (log.clickT < 0) log.clickT = performance.now() - t00; }, { capture: true, once: true });
    log.frames = [];
    const t0 = performance.now();
    const tick = (): void => {
      const t = performance.now() - t0;
      const printers = document.querySelectorAll(".tt-screen-printer");
      const papers = [...document.querySelectorAll(".tt-press > .tt-paper")];
      const paper = papers[0];
      const pr = paper?.getBoundingClientRect();
      let canvases = 0;
      let shown = 0;
      for (const p of papers) {
        const r = p.getBoundingClientRect();
        for (const c of p.querySelectorAll("canvas")) {
          canvases += 1;
          const cr = c.getBoundingClientRect();
          shown += Math.max(0, Math.min(cr.bottom, r.bottom) - Math.max(cr.top, r.top));
        }
      }
      const press = document.querySelector(".tt-press");
      const before = press ? getComputedStyle(press, "::before") : null;
      const tongue = before !== null && before.visibility !== "hidden" && Number.parseFloat(before.opacity) > 0.05;
      let tongueBelow = 0;
      if (press !== null && before !== null && tongue) {
        const pb = press.getBoundingClientRect();
        const top = pb.top + Number.parseFloat(before.top) + (new DOMMatrix(before.transform === "none" ? undefined : before.transform).m42);
        tongueBelow = top + Number.parseFloat(before.height) - (pr ? pr.bottom : pb.top + Number.parseFloat(before.top));
      }
      log.frames.push({
        t, papers: papers.length, canvases, paperH: pr ? pr.height : 0, shown,
        reveal: paper?.hasAttribute("data-reveal") ?? false, tongue, tongueMoves: tongue && (before!.animationName !== "none" || before!.opacity !== "1" || before!.transform !== "none"), tongueBelow,
        printers: printers.length,
        looseCanvases: [...document.querySelectorAll("canvas")].filter((c) => !c.closest(".tt-paper")).length,
      });
      if (t < ms) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } };
  w.__log = log;
}

const scratch = mkdtempSync(join(tmpdir(), "print-start-"));
const browser = await chromium.launch({ headless: true });
const servers: { close(): Promise<void> }[] = [];
const problems: string[] = [];
const summary: unknown[] = [];

try {
  for (const app of APPS) {
    if (only !== "" && only !== app.name) continue;
    const configFile = here(app.config);
    const dist = join(scratch, app.name);
    await build({ configFile, logLevel: "silent", build: { outDir: dist, emptyOutDir: true } });
    const server = await preview({ configFile, logLevel: "silent", build: { outDir: dist }, preview: { host: "127.0.0.1", port: 0, open: false } });
    servers.push({ close: () => new Promise<void>((done) => server.httpServer.close(() => done())) });
    const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
    for (const size of SIZES) {
      for (const look of ["light", "dark"] as const) {
        const slug = `${app.name}-${size.name}-${look}`;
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
        await page.addInitScript(installLogger);
        // The site prints by itself when it mounts, so its log starts with the page.
        if (app.start === null) await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => (window as unknown as { __log: { start(ms: number): void } }).__log.start(5000)));
        await page.goto(url);
        await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
        if (app.name === "paper") {
          await page.locator('[data-testid="print-button"] button').waitFor({ timeout: 20_000 });
          for (const box of await page.locator('.section-switch input[role="switch"]').all()) {
            if ((await box.getAttribute("aria-checked")) !== "true") await box.click({ force: true });
          }
        }
        if (app.pre !== null) await app.pre(page).click();
        if (app.start !== null) await app.start(page).waitFor({ timeout: 20_000 });
        await page.waitForSelector(".tt-press-slot", { timeout: 20_000 });
        if (app.start !== null) await page.waitForTimeout(500);

        for (const round of app.start === null ? (["first"] as const) : (["first", "second"] as const)) {
          const fail = (text: string): number => problems.push(`${slug} ${round}: ${text}`);
          const printer = page.locator(".tt-screen-printer").first();
          await printer.scrollIntoViewIfNeeded();
          const box = (await printer.boundingBox())!;
          const clip = { x: Math.max(0, box.x - 20), y: Math.max(0, box.y), width: Math.min(size.viewport.width - Math.max(0, box.x - 20), box.width + 40), height: Math.min(size.viewport.height - Math.max(0, box.y), 700) };
          if (app.start !== null) await page.evaluate(() => (window as unknown as { __log: { start(ms: number): void } }).__log.start(600));
          const t0 = Date.now();
          if (app.start !== null) await app.start(page).click();
          let n = 0;
          while (app.start !== null && Date.now() - t0 < 640 && n < 40) {
            await page.screenshot({ path: join(outDir, `${slug}-${label}-${round}-${String(n).padStart(2, "0")}.jpg`), clip, type: "jpeg", quality: 60 });
            n += 1;
          }
          if (app.start === null) await page.waitForTimeout(5000);
          let frames = (await page.evaluate(() => (window as unknown as { __log: { frames: Frame[] } }).__log.frames)) as Frame[];
          // The window is the 600 ms from the first paper (the site prints on mount).
          const clickT = await page.evaluate(() => (window as unknown as { __log: { clickT: number } }).__log.clickT);
          const from = app.start === null ? (frames.find((f) => f.papers > 0 && f.canvases > 0)?.t ?? 0) : clickT;
          // From the click on: frames before it still show the last receipt, as they should.
          frames = frames.filter((f) => f.t >= from && f.t <= from + 600);
          // One paper stack: never two papers, two printers or a canvas outside the paper.
          const multi = frames.filter((f) => f.papers > 1 || f.printers > 1 || f.looseCanvases > 0);
          if (multi.length > 0) fail(`more than one paper stack in ${multi.length} frames, e.g. ${JSON.stringify(multi[0])}`);
          // A finished receipt never shows before the feed: while canvases exist the paper is in reveal mode, and the first frame with canvases
          // shows no more than the 30 px blank lead and a few rows. A receipt that lingered from the last print would show hundreds of px.
          const withCanvas = frames.filter((f) => f.canvases > 0);
          const first = withCanvas[0];
          const unrevealed = withCanvas.filter((f) => !f.reveal);
          if (unrevealed.length > 0) fail(`a receipt shows with no feed in ${unrevealed.length} frames, e.g. ${JSON.stringify(unrevealed[0])}`);
          if (first !== undefined && first.shown > 80) fail(`the first frame with canvases already shows ${first.shown} px: ${JSON.stringify(first)}`);
          const old = frames.filter((f) => f.shown > 600);
          if (old.length > 0) fail(`a long receipt shows in ${old.length} frames of the first 600 ms, e.g. ${JSON.stringify(old[0])}`);
          // A tongue that slides or fades under the short new paper reads as a second receipt.
          const ghost = frames.filter((f) => f.canvases > 0 && (f.tongueMoves || f.tongue));
          if (ghost.length > 0) fail(`the tongue shows or moves under the new paper in ${ghost.length} frames, e.g. ${JSON.stringify(ghost[0])}`);
          if (process.env['DUMP'] === round) for (const f of frames) console.log(`${slug} ${round} t=${f.t.toFixed(0)} papers=${f.papers} canv=${f.canvases} paperH=${f.paperH.toFixed(0)} shown=${f.shown.toFixed(0)} reveal=${f.reveal} tongue=${f.tongue} below=${f.tongueBelow.toFixed(0)}`);
          summary.push({ slug, round, frames: frames.length, shots: n, firstCanvas: first, ghost: ghost.length, multi: multi.length, unrevealed: unrevealed.length });
          await page.waitForSelector('[data-feeding="on"]', { state: "detached", timeout: 120_000 }).catch(() => undefined);
          await page.waitForTimeout(1000);
          if (round === "first" && app.name === "story") await app.pre!(page).click().catch(() => undefined);
        }
        await context.close();
      }
    }
  }
  for (const s of summary) console.log(JSON.stringify(s));
  console.log(problems.length === 0 ? "ALL CHECKS PASSED" : `PROBLEMS (${problems.length}):\n${problems.join("\n")}`);
} finally {
  await browser.close();
  for (const s of servers) await s.close();
  rmSync(scratch, { recursive: true, force: true });
}
process.exit(label === "after" && problems.length > 0 ? 1 : 0);
