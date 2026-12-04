// Checks and pictures for spec printer-finish: slot and lip, phone gutters, tear buttons and tear edge, the front details, the tongue.
// Runs the site, the Story dispenser and the Morning Paper, light and dark, at 1920 by 1080 and 390 wide. Per run it prints one JSON line.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/press-finish-checks.ts [outDir] [label]
// Pictures: <outDir>/<site|story|paper>-<desktop|phone>-<light|dark>-<label>-<idle|done>.png (default records/images/polish2/press, label "after").
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/polish2/press");
const label = process.argv[3] ?? "after";
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");
const SIZES = [
  { name: "desktop", viewport: { width: 1920, height: 1080 } },
  { name: "phone", viewport: { width: 390, height: 844 } },
] as const;
const APPS = [
  { name: "site", config: "../vite.config.ts", start: null, pre: null },
  { name: "story", config: "../../apps/stories/vite.config.ts", pre: (page: Page) => page.getByRole("button", { name: "Choose a 5 minute story" }), start: (page: Page) => page.getByRole("button", { name: "Print story" }) },
  { name: "paper", config: "../../apps/brief/vite.config.ts", pre: null, start: (page: Page) => page.locator('[data-testid="print-button"] button') },
] as const;

/** Everything measured in one place, run inside the page. */
const probe = (): Record<string, unknown> => {
  const r = (el: Element | null) => {
    if (el === null) return null;
    const b = el.getBoundingClientRect();
    return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
  };
  const press = document.querySelector(".tt-press");
  const paper = document.querySelector(".tt-press > .tt-paper");
  const canvases = Array.from(document.querySelectorAll(".tt-press > .tt-paper canvas"));
  const pseudo = (el: Element | null, which: string, props: string[]) =>
    el === null ? null : Object.fromEntries(props.map((p) => [p, getComputedStyle(el, which).getPropertyValue(p)]));
  const css = (sel: string, props: string[]) => {
    const el = document.querySelector(sel);
    return el === null ? null : Object.fromEntries(props.map((p) => [p, getComputedStyle(el).getPropertyValue(p)]));
  };
  // Blank paper above the bottom edge: scan the last canvas that has ink from its bottom.
  let blankBelowInk: number | null = null;
  if (paper !== null) {
    const pb = paper.getBoundingClientRect();
    for (let i = canvases.length - 1; i >= 0; i -= 1) {
      const c = canvases[i] as HTMLCanvasElement;
      const data = c.getContext("2d")?.getImageData(0, 0, c.width, c.height).data;
      if (data === undefined) continue;
      let last = -1;
      for (let y = c.height - 1; y >= 0 && last < 0; y -= 1) {
        for (let x = 0; x < c.width; x += 1) {
          const o = (y * c.width + x) * 4;
          if (data[o + 3]! > 0 && (data[o]! < 200 || data[o + 1]! < 200 || data[o + 2]! < 200)) {
            last = y;
            break;
          }
        }
      }
      if (last >= 0) {
        const cb = c.getBoundingClientRect();
        blankBelowInk = pb.bottom - (cb.top + ((last + 1) * cb.height) / c.height);
        break;
      }
    }
  }
  // Blank paper above the first ink row, from the paper's top edge.
  let leadAboveInk: number | null = null;
  const first = canvases[0] as HTMLCanvasElement | undefined;
  if (paper !== null && first !== undefined) {
    const data = first.getContext("2d")?.getImageData(0, 0, first.width, first.height).data;
    if (data !== undefined) {
      for (let y = 0; y < first.height && leadAboveInk === null; y += 1) {
        for (let x = 0; x < first.width; x += 1) {
          const o = (y * first.width + x) * 4;
          if (data[o + 3]! > 0 && data[o]! < 200) {
            const cb = first.getBoundingClientRect();
            leadAboveInk = cb.top + (y * cb.height) / first.height - paper.getBoundingClientRect().top;
            break;
          }
        }
      }
    }
  }
  const buttons = Array.from(document.querySelectorAll(".tt-press button")).map((b) => ({ text: b.textContent, ...r(b)!, font: getComputedStyle(b).fontSize, radius: getComputedStyle(b).borderRadius, bg: getComputedStyle(b).backgroundColor }));
  return {
    look: document.documentElement.getAttribute("data-look"),
    scrollWidth: document.documentElement.scrollWidth,
    press: r(press),
    body: r(document.querySelector(".tt-press-body")),
    slot: r(document.querySelector(".tt-press-slot")),
    lip: r(document.querySelector(".tt-press-lip")),
    paper: r(paper),
    firstCanvas: r(canvases[0] ?? null),
    blankBelowInk,
    leadAboveInk,
    buttons,
    tongue: pseudo(press, "::before", ["content", "height", "width", "opacity", "visibility", "transform", "animation-name", "display"]),
    paperAfter: pseudo(paper, "::after", ["content", "height", "display"]),
    key: css(".tt-press-key", ["background-color", "border-top-color", "border-top-width"]),
    plate: css(".tt-press-plate", ["color", "background-color"]),
    lamp: pseudo(document.querySelector(".tt-press-lamp"), "::before", ["background-color", "box-shadow", "animation-name", "animation-duration"]),
  };
};

const scratch = mkdtempSync(join(tmpdir(), "press-finish-"));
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
        for (const motion of ["no-preference", "reduce"] as const) {
          if (motion === "reduce" && look === "dark") continue;
          const context = await browser.newContext({ viewport: size.viewport, serviceWorkers: "block", reducedMotion: motion });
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
          // Samples taken every frame from the start: the paper's top edge, and the tongue's computed state.
          await page.addInitScript(() => {
            const frames: { t: number; paperTop: number | null; paperBottom: number | null; tongueOpacity: string; tongueVisibility: string; tongueTransform: string }[] = [];
            (window as unknown as { __frames: unknown }).__frames = frames;
            const tick = (): void => {
              const press = document.querySelector(".tt-press");
              const paper = document.querySelector(".tt-press > .tt-paper");
              const s = press === null ? null : getComputedStyle(press, "::before");
              const pr = paper?.getBoundingClientRect();
              const hasCanvas = paper?.querySelector("canvas") != null;
              frames.push({ t: performance.now(), paperTop: pr && hasCanvas ? pr.top : null, paperBottom: pr && hasCanvas ? pr.bottom : null, tongueOpacity: s?.opacity ?? "", tongueVisibility: s?.visibility ?? "", tongueTransform: s?.transform ?? "" });
              requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          });
          await page.goto(url);
          const slug = `${app.name}-${size.name}-${look}${motion === "reduce" ? "-reduced" : ""}`;
          let idle: Record<string, unknown> | null = null;
          if (app.start !== null) {
            await (app.pre ?? app.start)(page).waitFor({ timeout: 20_000 });
            await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
            await page.waitForTimeout(500);
            idle = await page.evaluate(probe);
            await page.screenshot({ path: join(outDir, `${slug}-${label}-idle.png`) });
            await page.evaluate(() => ((window as unknown as { __frames: unknown[] }).__frames.length = 0));
            if (app.pre !== null) {
              await app.pre(page).click();
              await app.start(page).waitFor({ timeout: 20_000 });
            }
            await app.start(page).click();
          } else {
            await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
          }
          await page.waitForSelector('.tt-press > .tt-paper canvas', { state: "attached", timeout: 15_000 });
          await page.waitForSelector('[data-feeding="on"]', { state: "detached", timeout: 90_000 }).catch(() => undefined);
          await page.waitForTimeout(1500);
          const done = await page.evaluate(probe);
          await page.screenshot({ path: join(outDir, `${slug}-${label}-done.png`) });
          // 80 mm paper on this page: the printer takes the whole column, and must still keep the gutters.
          await page.evaluate(() => document.querySelector<HTMLElement>(".tt-press")?.style.setProperty("--tt-natural-w", "440px"));
          await page.waitForTimeout(200);
          const wide = await page.evaluate(probe);
          const frames = (await page.evaluate(() => (window as unknown as { __frames: Record<string, unknown>[] }).__frames)) as { t: number; paperTop: number | null; tongueOpacity: string; tongueVisibility: string }[];
          const withPaper = frames.filter((f) => f.paperTop !== null);
          let jump = 0;
          for (let i = 1; i < withPaper.length; i += 1) jump = Math.max(jump, withPaper[i - 1]!.paperTop! - withPaper[i]!.paperTop!);
          const t0 = withPaper[0]?.t ?? 0;
          const gone = frames.find((f) => f.t >= t0 && f.tongueVisibility === "hidden")?.t ?? null;
          results.push({ app: app.name, size: size.name, look, motion, idle, done, wide: { body: wide["body"], paper: wide["paper"], press: wide["press"] }, paperTopJump: jump, tongueGoneMs: gone === null ? null : Math.round(gone - t0), frameCount: frames.length });
          await context.close();
        }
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
