// Link-preview pictures: one 1200x630 screenshot of each finished page, written to site/public/previews/<page>.png.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs tools/prove/scripts/previews.ts
// Build, then screenshot, so each picture shows the page as it ships. Run it again after a change of look.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { buildArtifact } from "../src/build-artifact.js";
import { BASE, PAGES } from "../src/page-checks.js";
import { servePages } from "../src/pages-server.js";

const out = resolve("site/public/previews");
mkdirSync(out, { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), "previews-"));
const server = await servePages(await buildArtifact(scratch), BASE);
const browser = await chromium.launch({ headless: true });
try {
  for (const p of PAGES) {
    const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, serviceWorkers: "block", reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(server.origin + p.path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(out, `${p.name}.png`) });
    await context.close();
    console.log(`wrote ${p.name}.png`);
  }
} finally {
  await browser.close();
  await server.close();
  rmSync(scratch, { recursive: true, force: true });
}
