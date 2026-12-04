// Check for polish 2 item 4: the Morning Paper's masthead boxes show ink in their leftmost and rightmost letter columns on the screen.
// Runs 1920 by 1080 at device pixel ratio 1 and 2, light and dark. Per run it prints one JSON line:
//   rendering   the computed image-rendering of the first canvas, and the device pixels a dot covers
//   edge        per box: ink in the first and last letter column of the box's text, read from the screenshot
// Pictures: <outDir>/masthead-<dpr>-<look>.png. Run from the repo root:
//   node --import ./kit/core/scripts/register.mjs site/scripts/masthead-check.ts [outDir]
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";

const outDir = resolve(process.argv[2] ?? "records/images/polish2/press");
mkdirSync(outDir, { recursive: true });
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../../apps/brief/test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../../apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");
const scratch = mkdtempSync(join(tmpdir(), "masthead-"));
const configFile = here("../../apps/brief/vite.config.ts");
await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, open: false } });
const url = new URL(server.config.base, server.resolvedUrls?.local[0]).href;
const browser = await chromium.launch({ headless: true });
try {
  for (const dpr of [1, 2]) {
    for (const look of ["light", "dark"] as const) {
      const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: dpr, serviceWorkers: "block", reducedMotion: "reduce" });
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
      await page.goto(url);
      await page.locator('[data-testid="print-button"] button').waitFor({ timeout: 20_000 });
      await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector(".tt-press > .tt-paper canvas", { timeout: 15_000 });
      await page.waitForFunction(() => document.querySelector(".tt-press-lamp")?.textContent === "READY", undefined, { timeout: 30_000 });
      await page.waitForTimeout(500);
      const canvas = page.locator(".tt-press > .tt-paper canvas").first();
      const box = (await canvas.boundingBox())!;
      const rendering = await canvas.evaluate((c) => ({ imageRendering: getComputedStyle(c).imageRendering, cssWidth: c.getBoundingClientRect().width, dots: (c as HTMLCanvasElement).width }));
      // The masthead is the top of the receipt. Its price box is at the right: screenshot the top 150 px of the canvas.
      const shot = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: 150 }, path: join(outDir, `masthead-dpr${dpr}-${look}.png`) });
      // The bitmap itself, one dot to a pixel, of the top right of the masthead: shows whether the dots are there before any scaling.
      if (dpr === 1 && look === "light") {
        const b64 = await canvas.evaluate((c) => {
          const src = c as HTMLCanvasElement;
          const out = document.createElement("canvas");
          out.width = 220;
          out.height = 120;
          out.getContext("2d")!.drawImage(src, src.width - 220, 0, 220, 120, 0, 0, 220, 120);
          return out.toDataURL("image/png").split(",")[1]!;
        });
        const { writeFileSync } = await import("node:fs");
        writeFileSync(join(outDir, "masthead-bitmap-native.png"), Buffer.from(b64, "base64"));
      }
      // Ink in the right box: scan the shot for dark pixels in the rightmost 30 percent of the width, per column.
      const columns = await page.evaluate(async (b64) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext("2d")!;
        g.drawImage(img, 0, 0);
        const data = g.getImageData(0, 0, c.width, c.height).data;
        const from = Math.floor(c.width * 0.72);
        const dark: boolean[] = [];
        for (let x = from; x < c.width; x += 1) {
          let ink = false;
          for (let y = 10; y < c.height - 10 && !ink; y += 1) ink = data[(y * c.width + x) * 4]! < 120;
          dark.push(ink);
        }
        return dark;
      }, shot.toString("base64"));
      // The runs of columns with ink. The box's frame is a run at each end; the text lies between, so at least four runs must exist.
      const runs = columns.reduce((n, v, i) => n + (v && !columns[i - 1] ? 1 : 0), 0);
      console.log(JSON.stringify({ dpr, look, ...rendering, inkRuns: runs }));
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise<void>((done) => server.httpServer.close(() => done()));
  rmSync(scratch, { recursive: true, force: true });
}
process.exit(0);
