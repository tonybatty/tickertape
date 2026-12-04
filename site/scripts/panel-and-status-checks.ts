// Checks and pictures for spec panel-and-status: the Story dispenser's panel on a wide screen, and the status line on all three pages.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/panel-and-status-checks.ts [outDir] [label]
// Pictures: <outDir>/<site|story|paper>-<1920|390>-<light|dark>-<label>-<idle|during|done>.png (story at 1440 and 1366 too, light).
// With label "after" a failed check exits 1.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { build, preview } from "vite";
import { SCREEN_TEXT as KIT } from "../../kit/web/src/text.js";
import { OVERRIDES } from "../../apps/stories/src/text.js";

const outDir = resolve(process.argv[2] ?? "records/images/morning-1c/ui");
const label = process.argv[3] ?? "after";
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");

const APPS = [
  { name: "site", config: "../vite.config.ts", pre: null, start: null, own: {} },
  { name: "story", config: "../../apps/stories/vite.config.ts", pre: (page: Page) => page.getByRole("radio", { name: "1 minute" }), start: (page: Page) => page.getByRole("button", { name: "Print story" }), own: OVERRIDES },
  { name: "paper", config: "../../apps/brief/vite.config.ts", pre: null, start: (page: Page) => page.locator('[data-testid="print-button"] button'), own: {} },
] as const;

/** Every line the status row can show, from the screen text (kit text, and the Story dispenser's own lines). */
const messagesOf = (own: Record<string, string>): string[] => {
  const t = { ...KIT, ...own };
  const out = [t.statusIdle, t.statusDrawing, t.statusDone, t.statusFailed, t.statusNoPrinter, t.connectHint];
  for (const percent of [0, 50, 100]) out.push(t.statusPrinting.replace("{percent}", String(percent)));
  return [...new Set(out)];
};

const probe = (): Record<string, any> => {
  const rect = (selector: string) => {
    const b = document.querySelector(selector)?.getBoundingClientRect();
    return b === undefined ? null : { left: b.left, right: b.right, top: b.top + scrollY, bottom: b.bottom + scrollY, width: b.width, height: b.height };
  };
  const status = document.querySelector<HTMLElement>(".tt-row .tt-status");
  const style = status === null ? null : getComputedStyle(status);
  return {
    dock: rect('[data-testid="dock"]'),
    body: rect(".tt-press-body"),
    status: rect(".tt-row .tt-status"),
    buttons: rect(".tt-row__printer"),
    row: rect(".tt-row"),
    gear: rect('.tt-row [data-testid="printer-settings"]'),
    gearName: document.querySelector('.tt-row [data-testid="printer-settings"]')?.getAttribute("aria-label") ?? "",
    gearSvgHidden: document.querySelector('.tt-row [data-testid="printer-settings"] svg')?.getAttribute("aria-hidden") ?? "",
    rowText: (document.querySelector(".tt-row__main") as HTMLElement | null)?.innerText ?? "",
    text: status?.textContent ?? "",
    scrollWidth: status?.scrollWidth ?? 0,
    clientWidth: status?.clientWidth ?? 0,
    scrollHeight: status?.scrollHeight ?? 0,
    clientHeight: status?.clientHeight ?? 0,
    textOverflow: style?.textOverflow ?? "",
    lineClamp: style?.getPropertyValue("-webkit-line-clamp") ?? "",
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    innerHeight: innerHeight,
    dockFixed: document.querySelector('[data-testid="dock"]') === null ? null : getComputedStyle(document.querySelector('[data-testid="dock"]')!).position,
  };
};

const same = (a: any, b: any): boolean => a !== null && b !== null && ["left", "top", "width", "height"].every((k) => Math.abs(a[k] - b[k]) < 0.5);
const overlap = (a: any, b: any): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const scratch = mkdtempSync(join(tmpdir(), "panel-status-"));
const browser = await chromium.launch({ headless: true });
const servers: { close(): Promise<void> }[] = [];
const problems: string[] = [];
const runs: unknown[] = [];

async function open(url: string, app: (typeof APPS)[number], viewport: { width: number; height: number }, look: string): Promise<{ page: Page; close: () => Promise<void> }> {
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
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "usb", {
      configurable: true,
      value: { getDevices: async () => [], requestDevice: async () => Promise.reject(new DOMException("none", "NotFoundError")), addEventListener() {}, removeEventListener() {} },
    });
    // Every frame once paper is out: the panel's box and the paper's box, in page coordinates.
    const frames: unknown[] = [];
    (window as unknown as { __frames: unknown[] }).__frames = frames;
    const box = (e: Element | null) => {
      if (e === null) return null;
      const b = e.getBoundingClientRect();
      return { left: b.left, right: b.right, top: b.top + scrollY, bottom: b.bottom + scrollY, width: b.width, height: b.height };
    };
    const tick = (): void => {
      const paper = document.querySelector(".tt-press > .tt-paper");
      if (paper !== null && paper.querySelector("canvas") !== null) frames.push({ dock: box(document.querySelector('[data-testid="dock"]')), paper: box(paper) });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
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
  await page.waitForTimeout(500);
  return { page, close: () => context.close() };
}

try {
  for (const app of APPS) {
    const configFile = here(app.config);
    const dist = join(scratch, app.name);
    await build({ configFile, logLevel: "silent", build: { outDir: dist, emptyOutDir: true } });
    const server = await preview({ configFile, logLevel: "silent", build: { outDir: dist }, preview: { host: "127.0.0.1", port: 0, open: false } });
    servers.push({ close: () => new Promise<void>((done) => server.httpServer.close(() => done())) });
    const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
    const sizes = [
      { w: 1920, h: 1080, looks: ["light", "dark"] },
      { w: 390, h: 844, looks: ["light", "dark"] },
      ...(app.name === "story" ? [{ w: 1440, h: 900, looks: ["light"] }, { w: 1366, h: 768, looks: ["light"] }, { w: 1280, h: 720, looks: ["light"] }, { w: 1000, h: 800, looks: ["light"] }] : []),
    ];
    for (const size of sizes) {
      for (const look of size.looks) {
        const slug = `${app.name}-${size.w}-${look}`;
        const fail = (text: string): number => problems.push(`${slug}: ${text}`);
        const { page, close } = await open(url, app, { width: size.w, height: size.h }, look);
        const wide = size.w >= 1280;
        const idle = await page.evaluate(probe);
        await page.screenshot({ path: join(outDir, `${slug}-${label}-idle.png`) });
        let during = idle;
        let done = idle;
        if (app.start !== null) {
          await app.start(page).click();
          await page.waitForSelector(".tt-press > .tt-paper canvas", { state: "attached", timeout: 20_000 });
          await page.waitForTimeout(700);
          during = await page.evaluate(probe);
          await page.screenshot({ path: join(outDir, `${slug}-${label}-during.png`) });
          await page.waitForSelector('[data-feeding="on"]', { state: "detached", timeout: 120_000 }).catch(() => undefined);
          await page.waitForTimeout(1500);
          done = await page.evaluate(probe);
          await page.screenshot({ path: join(outDir, `${slug}-${label}-done.png`) });
        }
        // The real status lines, in the three states.
        for (const [state, p] of [["idle", idle], ["during", during], ["done", done]] as const) {
          if (p.scrollWidth > p.clientWidth || p.scrollHeight > p.clientHeight) fail(`${state} status cut: "${p.text}" (${p.scrollWidth}x${p.scrollHeight} in ${p.clientWidth}x${p.clientHeight})`);
          if (p.textOverflow === "ellipsis" || p.lineClamp !== "none" && p.lineClamp !== "") fail(`${state} status has ellipsis or clamp (${p.textOverflow}, ${p.lineClamp})`);
          if (p.page > 0) fail(`${state}: page scrolls sideways`);
        }
        // Calm row (calm-row spec): edges, words, controls, fixed height.
        const edges = (state: string, p: any): void => {
          if (p.row === null || p.body === null) return void fail(`${state}: no row or no printer body`);
          if (Math.abs(p.row.left - p.body.left) > 1 || Math.abs(p.row.right - p.body.right) > 1) fail(`${state}: row ${p.row.left}-${p.row.right} but printer body ${p.body.left}-${p.body.right}`);
        };
        for (const [state, p] of [["idle", idle], ["during", during], ["done", done]] as const) {
          edges(state, p);
          if (/Connect a printer to print|Change|dots|Printer: /.test(p.rowText)) fail(`${state}: old words in the row: "${p.rowText}"`);
          if (p.gear === null) fail(`${state}: no settings button`);
          else if (p.gear.width < 44 || p.gear.height < 44) fail(`${state}: settings button ${p.gear.width}x${p.gear.height}`);
          if (p.gearName !== "Printer settings") fail(`${state}: settings button name "${p.gearName}"`);
          if (p.gearSvgHidden !== "true") fail(`${state}: gear svg is not aria-hidden`);
          if (Math.abs(p.row.height - idle.row.height) > 0.5) fail(`${state}: row height ${p.row.height}, was ${idle.row.height}`);
          if (size.w <= 600 && p.row.height > 44 + 20 + 8 + 1) fail(`${state}: phone row is ${p.row.height} px, more than two lines`);
        }
        if (done.text !== "" && app.name === "paper" && !done.text.startsWith("Printed on screen.")) fail(`done line is "${done.text}"`);
        // The paper size and width are inside Printer settings, in plain words; 58 mm changes the printer and the row follows.
        await page.locator('.tt-row [data-testid="printer-settings"]').click();
        const panel = await page.locator('[data-testid="printer-settings-panel"]').innerText();
        if (!panel.includes("58 mm paper") || !panel.includes("80 mm paper")) fail(`settings panel words: "${panel}"`);
        await page.locator('[data-testid="printer-settings-panel"] select').first().selectOption("58");
        await page.waitForTimeout(600);
        const small = await page.evaluate(probe);
        edges("58 mm", small);
        await page.screenshot({ path: join(outDir, `${slug}-${label}-settings58.png`) });
        await page.locator('[data-testid="printer-settings-panel"] select').first().selectOption("80");
        await page.keyboard.press("Escape");
        // The printer does not move between the three states (the page may scroll, so the boxes are in page coordinates).
        if (!same(idle.body, during.body) && during.body !== null) fail(`printer moved idle to during: ${JSON.stringify(idle.body)} then ${JSON.stringify(during.body)}`);
        if (!same(idle.body, done.body) && done.body !== null) fail(`printer moved idle to done: ${JSON.stringify(idle.body)} then ${JSON.stringify(done.body)}`);
        // Every message the row can show, set into the status line in turn. The printer's box must not move.
        const base = await page.evaluate(probe);
        for (const message of messagesOf(app.own as Record<string, string>)) {
          await page.evaluate((text) => void (document.querySelector(".tt-row .tt-status")!.textContent = text), message);
          const m = await page.evaluate(probe);
          if (m.text !== message) fail(`status text changed: "${m.text}"`);
          if (m.scrollWidth > m.clientWidth) fail(`cut sideways: "${message}" ${m.scrollWidth} > ${m.clientWidth}`);
          if (m.scrollHeight > m.clientHeight) fail(`cut below: "${message}" ${m.scrollHeight} > ${m.clientHeight}`);
          if (m.textOverflow === "ellipsis") fail(`text-overflow ellipsis on "${message}"`);
          if (m.lineClamp !== "none" && m.lineClamp !== "") fail(`line clamp ${m.lineClamp} on "${message}"`);
          if (m.buttons !== null && m.status.bottom > m.buttons.top + 0.5 && m.status.right > m.buttons.left + 0.5) fail(`status overlaps the buttons on "${message}"`);
          if (!same(base.body, m.body)) fail(`printer moved for "${message}"`);
        }
        if (app.name === "story") {
          const frames = (await page.evaluate(() => (window as any).__frames)) as { dock: any; paper: any }[];
          if (wide) {
            if (!same(idle.dock, during.dock) || !same(idle.dock, done.dock)) fail(`panel moved: idle ${JSON.stringify(idle.dock)}, during ${JSON.stringify(during.dock)}, done ${JSON.stringify(done.dock)}`);
            const hits = frames.filter((f) => f.dock !== null && overlap(f.dock, f.paper));
            if (frames.length === 0) fail("no frames sampled");
            if (hits.length > 0) fail(`panel overlaps the paper in ${hits.length} of ${frames.length} frames, e.g. ${JSON.stringify(hits[0])}`);
            if (idle.dock.right > size.w || idle.dock.left < 0) fail(`panel outside the window: ${JSON.stringify(idle.dock)}`);
          } else if (size.w <= 600) {
            // A phone: fixed at the foot after a print, as before.
            if (done.dockFixed !== "fixed") fail(`panel is ${done.dockFixed} after a print, want fixed`);
          } else {
            // 601 to 1279 px (story-panel-place spec): the panel stands above the printer, in the page, and never moves.
            if (done.dockFixed !== "static") fail(`panel is ${done.dockFixed} after a print, want static above the printer`);
            if (!same(idle.dock, during.dock) || !same(idle.dock, done.dock)) fail(`panel moved: idle ${JSON.stringify(idle.dock)}, done ${JSON.stringify(done.dock)}`);
          }
          runs.push({ slug, idle: idle.dock, during: during.dock, done: done.dock, frames: frames.length, position: done.dockFixed });
        } else runs.push({ slug, status: done.text });
        await close();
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
