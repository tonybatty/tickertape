// Checks and pictures for spec front-exit-printer: the slot in the front face, the paper coming out of it with no tear bar, and the
// connect prompt above the printer. Three pages (site, Story dispenser, Morning Paper), light and dark, 1920 by 1080 and 390 wide,
// with a fake navigator.usb so the browser counts as USB-capable. Pictures before, during and after a print.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/front-exit-checks.ts [outDir] [label]
// Pictures: <outDir>/<site|story|paper>-<desktop|phone>-<light|dark>-<label>-<idle|during|done>.png. With label "after" a failed check exits 1.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/morning-1b/press");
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
  { name: "site", config: "../vite.config.ts", pre: null, start: null },
  { name: "story", config: "../../apps/stories/vite.config.ts", pre: (page: Page) => page.getByRole("button", { name: "Choose a 5 minute story" }), start: (page: Page) => page.getByRole("button", { name: "Print story" }) },
  { name: "paper", config: "../../apps/brief/vite.config.ts", pre: null, start: (page: Page) => page.locator('[data-testid="print-button"] button') },
] as const;

/** Rectangles and colours the checks need, read inside the page. */
const probe = (): Record<string, any> => {
  const rect = (selector: string) => {
    const b = document.querySelector(selector)?.getBoundingClientRect();
    return b === undefined ? null : { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
  };
  const paper = document.querySelector(".tt-press > .tt-paper");
  return {
    body: rect(".tt-press-body"),
    slot: rect(".tt-press-slot"),
    lip: document.querySelector(".tt-press-lip") !== null,
    band: (() => {
      // Nothing but the paper (and what is inside it) may lie over the paper in a band 4 to 16 px under the slot.
      const slot = document.querySelector(".tt-press-slot")?.getBoundingClientRect();
      const p = document.querySelector(".tt-press > .tt-paper");
      const b = p?.getBoundingClientRect();
      if (!slot || !p || !b) return { others: [] as string[], paperColour: "" };
      const others = new Set<string>();
      for (const dy of [4, 8, 12, 16]) for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        for (const el of document.elementsFromPoint(b.left + b.width * f, slot.bottom + dy)) {
          if (el === p || p.contains(el)) break;
          others.add(el.className ? String(el.className) : el.tagName);
        }
      }
      return { others: [...others], paperColour: getComputedStyle(p).backgroundColor };
    })(),
    paper: paper !== null && paper.querySelector("canvas") !== null ? rect(".tt-press > .tt-paper") : null,
    status: rect(".tt-row .tt-status"),
    statusText: document.querySelector(".tt-row .tt-status")?.textContent ?? "",
    connect: rect(".tt-row [data-testid=connect]"),
    connected: rect(".tt-row [data-testid=connected]"),
    scrollY: window.scrollY,
    innerHeight: window.innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  };
};

const luma = (rgb: number[]): number => 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
const scratch = mkdtempSync(join(tmpdir(), "front-exit-"));
const browser = await chromium.launch({ headless: true });
const servers: { close(): Promise<void> }[] = [];
const problems: string[] = [];
const runs: unknown[] = [];

/** The colour of one pixel of a screenshot taken at device scale 1. */
async function pixelReader(page: Page): Promise<(x: number, y: number) => Promise<number[]>> {
  const png = await page.screenshot();
  const data = await page.evaluate(async (b64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${b64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return { w: image.width, pixels: Array.from(context.getImageData(0, 0, image.width, image.height).data) };
  }, png.toString("base64"));
  return async (x, y) => {
    const o = (Math.round(y) * data.w + Math.round(x)) * 4;
    return [data.pixels[o]!, data.pixels[o + 1]!, data.pixels[o + 2]!];
  };
}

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
        const slug = `${app.name}-${size.name}-${look}`;
        const fail = (text: string): number => problems.push(`${slug}: ${text}`);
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
        // A browser that can print over USB, with no printer attached.
        await page.addInitScript(() => {
          Object.defineProperty(navigator, "usb", {
            configurable: true,
            value: { getDevices: async () => [], requestDevice: async () => Promise.reject(new DOMException("none", "NotFoundError")), addEventListener() {}, removeEventListener() {} },
          });
          // Every frame: how far the paper's top lies below the top of the slot, once the paper holds canvases.
          const frames: { offset: number; mask: number }[] = [];
          (window as unknown as { __frames: unknown }).__frames = frames;
          const tick = (): void => {
            const paper = document.querySelector(".tt-press > .tt-paper");
            const slot = document.querySelector(".tt-press-slot");
            if (paper !== null && slot !== null && paper.querySelector("canvas") !== null) {
              const mask = Number.parseFloat(getComputedStyle(slot, "::after").height);
              frames.push({ offset: paper.getBoundingClientRect().top - slot.getBoundingClientRect().top, mask });
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        await page.goto(url);
        await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
        if (app.name === "paper") {
          await page.locator('[data-testid="print-button"] button').waitFor({ timeout: 20_000 });
          // Every section on: the longest Morning Paper.
          for (const box of await page.locator('.section-switch input[role="switch"]').all()) {
            if ((await box.getAttribute("aria-checked")) !== "true") await box.click({ force: true });
          }
        }
        if (app.pre !== null) await app.pre(page).click();
        if (app.start !== null) await app.start(page).waitFor({ timeout: 20_000 });
        await page.waitForSelector(".tt-press-slot", { timeout: 20_000 });
        await page.waitForTimeout(500);
        await page.screenshot({ path: join(outDir, `${slug}-${label}-idle.png`) });
        if (app.start !== null) await app.start(page).click();
        await page.waitForSelector(".tt-press > .tt-paper canvas", { state: "attached", timeout: 20_000 });
        await page.waitForTimeout(700);
        // The page may scroll while it feeds: take the rectangles and the pixels at one scroll position.
        let during = await page.evaluate(probe);
        let read = await pixelReader(page);
        for (let attempt = 0; attempt < 8; attempt += 1) {
          during = await page.evaluate(probe);
          read = await pixelReader(page);
          if ((await page.evaluate(() => window.scrollY)) === during.scrollY) break;
        }
        await page.screenshot({ path: join(outDir, `${slug}-${label}-during.png`) });
        // The paper's top edge: dark just above and just under the top row, in the middle of the paper, and inside the slot.
        if (during.paper !== null && during.slot !== null) {
          const x = (during.paper.left + during.paper.right) / 2;
          // The cover over the top of the slot: every pixel from the slot's top to the paper's top is dark, so no top edge shows.
          const from = Math.ceil(during.slot.top) + 1;
          const to = Math.floor(during.paper.top);
          if (to < from - 1) fail(`paper top ${during.paper.top} above the slot top ${during.slot.top}`);
          for (let y = from; y <= to; y += 1) {
            const px = await read(x, y);
            if (luma(px) > 60) fail(`paper top edge visible (${px.join(",")} at y=${y}, slot top ${during.slot.top}, paper top ${during.paper.top})`);
          }
          // Body under the slot, on both sides of the paper: the face colour, as it is at the body's own edge.
          const y = during.slot.bottom + 10;
          const face = await read(during.body.left + 6, y);
          for (const side of [(during.body.left + during.paper.left) / 2, (during.paper.right + during.body.right) / 2]) {
            const px = await read(side, y);
            if (Math.abs(luma(px) - luma(face)) > 14) fail(`no body under the slot at x=${Math.round(side)} (${px.join(",")} vs ${face.join(",")})`);
          }
        } else fail("no paper or slot while printing");
        await page.waitForSelector('[data-feeding="on"]', { state: "detached", timeout: 120_000 }).catch(() => undefined);
        await page.waitForTimeout(1500);
        const done = await page.evaluate(probe);
        await page.screenshot({ path: join(outDir, `${slug}-${label}-done.png`) });
        const frames = (await page.evaluate(() => (window as unknown as { __frames: { offset: number; mask: number }[] }).__frames)) as { offset: number; mask: number }[];
        const bad = frames.filter((f) => !(f.offset >= 0.5 && f.offset <= f.mask - 0.5));
        if (frames.length === 0) fail("no frames sampled");
        if (bad.length > 0) fail(`paper top outside the slot mask in ${bad.length} of ${frames.length} frames, e.g. ${JSON.stringify(bad[0])}`);
        const slot = done.slot, body = done.body, paper = done.paper;
        const u = size.name === "phone" ? 0.7467 : 1;
        if (slot && body) {
          const above = body.bottom - slot.bottom;
          if (Math.abs(above - 28 * u) > 1.5) fail(`slot ${above.toFixed(1)} px above the body bottom, want ${28 * u}`);
          if (Math.abs(slot.height - 10 * u) > 1) fail(`slot ${slot.height} px tall, want ${10 * u}`);
          if (paper && Math.abs(paper.left - slot.left - 10 * u) > 2) fail(`slot ${(paper.left - slot.left).toFixed(1)} px wider than the paper on the left, want ${10 * u}`);
          if (paper && Math.abs(slot.right - paper.right - 10 * u) > 2) fail(`slot ${(slot.right - paper.right).toFixed(1)} px wider than the paper on the right`);
          if (paper && paper.bottom <= body.bottom) fail("paper does not hang past the body");
        } else fail("no slot or body");
        if (done.lip) fail("a tear bar element is in the page");
        if (slot && paper) {
          // Only the paper is on top below the slot: anything above it in the stack is a failure.
          const over = (done.band.others as string[]).filter((c) => c.length > 0);
          if (over.length > 0) fail(`elements over the paper below the slot: ${over.join(", ")}`);
          // The paper's pixels in the band are the blank lead, so they are the paper colour all across, with no strip, teeth or shadow.
          const want = (done.band.paperColour.match(/\d+/g) ?? []).slice(0, 3).map(Number);
          const read2 = await pixelReader(page);
          for (const dy of [3, 5, 8, 11, 14, 17]) {
            for (const f of [0.02, 0.2, 0.5, 0.8, 0.98]) {
              const px = await read2(paper.left + paper.width * f, slot.bottom + dy);
              if (want.length === 3 && px.some((c, i) => Math.abs(c - want[i]!) > 8)) fail(`paper pixel under the slot is ${px.join(",")}, not the paper ${want.join(",")} (dy ${dy}, at ${f})`);
            }
          }
        }
        if (done.scrollWidth > done.clientWidth) fail("page scrolls sideways");
        // The connect prompt: inside the first screen, one line, with the button.
        const inScreen = (r: { top: number; bottom: number } | null): boolean => r !== null && r.top >= 0 && r.bottom <= done.innerHeight;
        if (!done.statusText.startsWith("Printed on screen. Connect a printer to print it on paper.")) fail(`prompt line is "${done.statusText}"`);
        if (!inScreen(done.status) || !inScreen(done.connect)) fail(`connect prompt outside the first screen (scrollY ${done.scrollY}, status ${JSON.stringify(done.status)}, button ${JSON.stringify(done.connect)})`);
        if (done.connect && done.connect.height < 44) fail(`connect button ${done.connect.height} px tall`);
        runs.push({ slug, scrollY: done.scrollY, statusText: done.statusText, connect: done.connect, status: done.status, frames: frames.length });
        await context.close();
      }
    }
  }
  for (const r of runs) console.log(JSON.stringify(r));
  console.log(problems.length === 0 ? "ALL CHECKS PASSED" : `PROBLEMS (${problems.length}):\n${problems.join("\n")}`);
} finally {
  await browser.close();
  for (const s of servers) await s.close();
  rmSync(scratch, { recursive: true, force: true });
}
process.exit(label === "after" && problems.length > 0 ? 1 : 0);
