// Pictures of the site front page for round 6 (spec: machine-site): 1920 by 1080 and 390 wide, light and dark.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/round6-shots.ts <before|after> [outDir]
// Pictures: <outDir>/<phase>-<1920|390>-<light|dark>.png, whole page, taken after the hello receipt has printed.
// Dark is forced by setting data-look on the page root, because the site has no Dark tales state of its own.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";

const [phase, outArg] = process.argv.slice(2);
if (phase !== "before" && phase !== "after") throw new Error("Usage: round6-shots.ts <before|after> [outDir]");
const outDir = resolve(outArg ?? "records/images/round6/site");
mkdirSync(outDir, { recursive: true });

const configFile = fileURLToPath(new URL("../vite.config.ts", import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), "round6-site-"));
await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false } });
const local = server.resolvedUrls?.local[0];
if (local === undefined) throw new Error("The preview server gave no address.");
const url = new URL(server.config.base, local).href;

const browser = await chromium.launch({ headless: true });
try {
  for (const size of [
    { name: "1920", viewport: { width: 1920, height: 1080 }, scale: 1 },
    { name: "390", viewport: { width: 390, height: 844 }, scale: 2 },
  ]) {
    for (const look of ["light", "dark"]) {
      const context = await browser.newContext({ viewport: size.viewport, deviceScaleFactor: size.scale, serviceWorkers: "block" });
      const page = await context.newPage();
      await page.goto(url);
      await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 15_000 });
      await page.click("[data-hello-paper] .tt-paper");
      await page.waitForTimeout(1500);
      if (look === "dark") await page.evaluate(() => document.documentElement.setAttribute("data-look", "dark"));
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(outDir, `${phase}-${size.name}-${look}.png`), fullPage: true });
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise<void>((done) => server.httpServer.close(() => done()));
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`Pictures (${phase}) are in ${outDir}`);
process.exit(0);
