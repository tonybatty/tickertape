// Story dispenser: does the key panel overlap the printer? Pictures and boxes at several widths, light and dark, before and after a print.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/story-panel-overlap.ts <before|after|check> (check takes no pictures)
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { storiesConfig } from "../../apps/stories/vite/plugin.js";

const label = process.argv[2] ?? "after";
const shots = `records/images/story-panel/${label}`;
const save = label !== "check";
if (save) mkdirSync(shots, { recursive: true });
const outDir = mkdtempSync(join(tmpdir(), "panel-overlap-"));
process.env["NODE_ENV"] = "production";
await build({ configFile: false, logLevel: "silent", ...storiesConfig({ env: {}, outDir }) });
const server = await preview({ configFile: false, logLevel: "silent", ...storiesConfig({ env: {}, outDir }), preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false, cors: false } });
const url = new URL(server.config.base, server.resolvedUrls?.local[0] ?? "").href;
const browser = await chromium.launch({ headless: true });
let problems = 0;
const overlap = (a: DOMRect | null, b: DOMRect | null): boolean => !!a && !!b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
for (const [width, height] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 800], [1024, 768], [390, 844]] as const) {
  for (const look of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block" });
    const page = await context.newPage();
    await page.goto(url);
    await page.locator('[data-testid="print-story"]').waitFor();
    await page.evaluate((v) => document.documentElement.setAttribute("data-look", v), look);
    for (const moment of ["before", "after"] as const) {
      if (moment === "after") {
        await page.locator('[data-testid="print-story"]').click();
        await page.waitForSelector(".tt-paper canvas", { timeout: 20_000 });
        await page.waitForFunction(() => !document.querySelector("[data-feeding]"), undefined, { timeout: 30_000 });
        await page.waitForTimeout(400);
      }
      const boxes = await page.evaluate(() => {
        const r = (s: string) => {
          const e = document.querySelector(s);
          return e ? (e.getBoundingClientRect().toJSON() as DOMRect) : null;
        };
        return { dock: r('[data-testid="dock"]'), press: r(".tt-press-body"), paper: r(".tt-paper"), row: r(".paper-area .tt-row") };
      });
      // On a phone the panel is fixed at the foot over the long paper by design; it must still never cover the printer body.
      const bad = overlap(boxes.dock, boxes.press) || overlap(boxes.dock, boxes.row) || (width > 600 && overlap(boxes.dock, boxes.paper));
      if (bad) problems += 1;
      const p = boxes.press, d = boxes.dock;
      console.log(`${width} ${look} ${moment}: press ${p ? `${Math.round(p.left)}-${Math.round(p.right)} x ${Math.round(p.top)}-${Math.round(p.bottom)}` : "none"} dock ${d ? `${Math.round(d.left)}-${Math.round(d.right)} x ${Math.round(d.top)}-${Math.round(d.bottom)}` : "none"}${bad ? " OVERLAP" : ""}`);
      if (save && (moment === "before" || width === 1920 || width === 390 || width === 1024)) await page.screenshot({ path: `${shots}/${width}-${look}-${moment}.png` });
    }
    await context.close();
  }
}
await browser.close();
await server.httpServer.close();
rmSync(outDir, { recursive: true, force: true });
console.log(problems === 0 ? "NO OVERLAP" : `${problems} overlaps`);
process.exit(problems === 0 ? 0 : 1);
