// Pictures for spec length-choice: the Story dispenser's key panel, 1920 by 1080 and 390 wide, light and dark.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/length-choice-shots.ts <before|after>
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { storiesConfig } from "../../apps/stories/vite/plugin.js";

const label = process.argv[2] ?? "after";
const outDir = mkdtempSync(join(tmpdir(), "length-shots-"));
process.env["NODE_ENV"] = "production";
await build({ configFile: false, logLevel: "silent", ...storiesConfig({ env: {}, outDir }) });
const server = await preview({ configFile: false, logLevel: "silent", ...storiesConfig({ env: {}, outDir }), preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false, cors: false } });
const url = new URL(server.config.base, server.resolvedUrls?.local[0] ?? "").href;
const browser = await chromium.launch({ headless: true });
for (const [width, height] of [[1920, 1080], [390, 844]] as const) {
  for (const look of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block" });
    const page = await context.newPage();
    await page.goto(url);
    await page.locator('[data-testid="print-story"]').waitFor();
    await page.evaluate((v) => document.documentElement.setAttribute("data-look", v), look);
    await page.locator('[data-testid="dock"]').screenshot({ path: `records/images/morning-1f/dock-${width}-${look}-${label}.png` });
    await page.screenshot({ path: `records/images/morning-1f/page-${width}-${look}-${label}.png` });
    await context.close();
  }
}
await browser.close();
await server.httpServer.close();
rmSync(outDir, { recursive: true, force: true });
