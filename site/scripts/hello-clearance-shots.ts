// Pictures of the site's printer and hello receipt after the feed, for spec readme-hero-and-titles (Requirement 6).
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/hello-clearance-shots.ts <outDir> <label>
// Writes <outDir>/site-<1440|1920>-<light|dark>-<label>.png
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/morning-1c/docs");
const label = process.argv[3] ?? "after";
mkdirSync(outDir, { recursive: true });
const configFile = fileURLToPath(new URL("../vite.config.ts", import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), "hello-shots-"));
const browser = await chromium.launch({ headless: true });
try {
  await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
  const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, open: false } });
  const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
  for (const [width, height] of [[1440, 900], [1920, 1080]] as const) {
    for (const scheme of ["light", "dark"] as const) {
      const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block", colorScheme: scheme });
      const page = await context.newPage();
      await page.goto(url);
      await page.waitForSelector("#hello-paper .tt-press:not([data-feeding]) .tt-paper canvas", { timeout: 20_000 });
      await page.waitForTimeout(1000);
      await page.screenshot({ path: join(outDir, `site-${width}-${scheme}-${label}.png`) });
      await context.close();
    }
  }
  await new Promise<void>((done) => server.httpServer.close(() => done()));
} finally {
  await browser.close();
  rmSync(scratch, { recursive: true, force: true });
}
