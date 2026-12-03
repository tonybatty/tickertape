// Round 7, groups C and D: pictures, recordings and the two measurements, before or after the change.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs tools/prove/scripts/round7-cd.ts <before|after>
// Writes records/images/round7/c/<phase>-walk-<look>.webm and <phase>-<page>-<1920|390>-<look>.png, and
// records/images/round7/d/<phase>-first-load-<page>.webm. Prints the flash and pop numbers as JSON.
import { mkdirSync, mkdtempSync, rmSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { buildArtifact } from "../src/build-artifact.js";
import { excursions, playwrightFfmpeg, recordWalk } from "../src/flash.js";
import { pops, samplePage } from "../src/pop.js";
import { servePages } from "../src/pages-server.js";

const phase = process.argv[2];
if (phase !== "before" && phase !== "after") throw new Error("Usage: round7-cd.ts <before|after>");
const BASE = "/tickertape/";
const PAGES = [
  { name: "site", path: BASE },
  { name: "stories", path: `${BASE}stories/` },
  { name: "paper", path: `${BASE}paper/` },
] as const;
const outC = resolve("records/images/round7/c");
const outD = resolve("records/images/round7/d");
mkdirSync(outC, { recursive: true });
mkdirSync(outD, { recursive: true });

const ffmpeg = playwrightFfmpeg();
if (ffmpeg === undefined) throw new Error("No ffmpeg from Playwright.");
const scratch = mkdtempSync(join(tmpdir(), "round7-cd-"));
const pages = await buildArtifact(scratch);
const server = await servePages(pages, BASE);
const browser = await chromium.launch({ headless: true });
const report: Record<string, unknown> = {};
try {
  for (const look of ["light", "dark"] as const) {
    const walk = await recordWalk(browser, server.origin, BASE, look, ffmpeg, false, join(outC, `${phase}-walk-${look}.webm`));
    report[`flash-${look}`] = excursions(walk).map((e) => ({ ...e, from: Math.round(e.from), to: Math.round(e.to), overshoot: Math.round(e.overshoot) }));
  }
  const popReport: Record<string, unknown> = {};
  for (const p of PAGES) {
    for (const size of [{ n: "1920", w: 1920, h: 1080 }, { n: "390", w: 390, h: 844 }]) {
      const dir = mkdtempSync(join(scratch, "vid-"));
      const context = await browser.newContext({ viewport: { width: size.w, height: size.h }, serviceWorkers: "block", recordVideo: { dir, size: { width: size.w, height: size.h } } });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      const frames = await samplePage(page, server.origin + p.path);
      popReport[`${p.name}-${size.n}`] = pops(frames).map((x) => `${x.what}: "${x.text.slice(0, 30)}" ${x.detail}`);
      const video = page.video();
      await context.close();
      if (size.n === "1920") copyFileSync(await video!.path(), join(outD, `${phase}-first-load-${p.name}.webm`));
    }
  }
  report["pop"] = popReport;
  for (const p of PAGES) {
    for (const size of [{ n: "1920", w: 1920, h: 1080, s: 1 }, { n: "390", w: 390, h: 844, s: 2 }]) {
      for (const look of ["light", "dark"] as const) {
        const context = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: size.s, serviceWorkers: "block" });
        await context.addInitScript(
          ([dark]) => {
            localStorage.setItem("stories.settings", JSON.stringify({ darkTales: dark }));
            localStorage.setItem("paper.haunt", JSON.stringify(dark));
          },
          [look === "dark"] as const,
        );
        const page = await context.newPage();
        await page.goto(server.origin + p.path);
        await page.waitForSelector(".tt-header .tt-brand");
        if (p.name === "site") await page.evaluate((v) => document.documentElement.setAttribute("data-look", v), look);
        await page.waitForTimeout(1200);
        const name = `${phase}-${p.name}-${size.n}-${look}.png`;
        await page.screenshot({ path: join(outC, name) });
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
  rmSync(scratch, { recursive: true, force: true });
}
console.log(JSON.stringify(report, null, 1));
process.exit(0);
