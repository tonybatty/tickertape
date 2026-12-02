// Takes the design-pass pictures of the Morning Paper: laptop and phone, first load and after Print.
// It builds the app, serves it with `vite preview` on 127.0.0.1 and drives headless Chromium.
// The weather and news requests are answered from the test fixtures. No other host is reachable.
// Run: node --import ./kit/core/scripts/register.mjs apps/brief/scripts/design-shots.ts <round> <before|after> [outDir]
// The laptop is taken at 1 pixel per CSS pixel and the phone at 2, as a real phone has.
// DESIGN_SHOTS_FULL=1 takes the whole page instead of the first screen (for looking, into a scratch folder).
// Pictures: <outDir>/round<N>-[haunt-]<laptop|phone>-<first|printed>-<before|after>.png (default records/design-pass/paper).
// Each size is shot in the normal look and with the Daily Haunt switch on (the release build starts with it on).
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";

const [roundArg, phase, outArg] = process.argv.slice(2);
if (roundArg === undefined || (phase !== "before" && phase !== "after")) {
  throw new Error("Usage: design-shots.ts <round> <before|after> [outDir]");
}
const outDir = resolve(outArg ?? "records/design-pass/paper");
mkdirSync(outDir, { recursive: true });

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const WEATHER = JSON.parse(readFileSync(here("../test/fixtures/open-meteo-london-2026-12-01.json"), "utf8"));
const NEWS = readFileSync(here("../test/fixtures/wikipedia-featured-2026-12-01.json"), "utf8");

const SIZES = [
  { name: "laptop", viewport: { width: 1366, height: 768 }, scale: 1 },
  { name: "phone", viewport: { width: 390, height: 844 }, scale: 2 },
] as const;

const scratch = mkdtempSync(join(tmpdir(), "paper-shots-"));
const configFile = here("../vite.config.ts");
await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
const server = await preview({
  configFile,
  logLevel: "silent",
  build: { outDir: scratch },
  preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false },
});
const local = server.resolvedUrls?.local[0];
if (local === undefined) throw new Error("The preview server gave no address.");
const url = new URL(server.config.base, local).href;

const browser = await chromium.launch({ headless: true });
try {
  for (const size of SIZES) {
    const context = await browser.newContext({ viewport: size.viewport, deviceScaleFactor: size.scale, reducedMotion: "reduce", serviceWorkers: "block" });
    await context.route("**/*", async (route) => {
      const request = route.request().url();
      const parsed = new URL(request);
      const cors = { "access-control-allow-origin": "*" };
      if (parsed.hostname === "127.0.0.1") await route.continue();
      else if (request.startsWith("https://api.open-meteo.com/v1/forecast")) {
        const date = parsed.searchParams.get("start_date") ?? "";
        const body = JSON.stringify({ ...WEATHER, daily: { ...WEATHER.daily, time: [date] } });
        await route.fulfill({ status: 200, contentType: "application/json", headers: cors, body });
      } else if (request.startsWith("https://api.wikimedia.org/feed/v1/")) {
        await route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: NEWS });
      } else await route.abort();
    });
    for (const look of ["normal", "haunt"] as const) {
      const page = await context.newPage();
      await page.goto(url);
      await page.waitForSelector('[data-testid="screen-paper"] canvas', { timeout: 20_000 });
      // The switch is set to the look being shot: in the release build it starts on.
      const haunt = page.getByRole("switch", { name: /Daily Haunt/ });
      await haunt.setChecked(look === "haunt");
      await page.waitForTimeout(1200);
      const prefix = look === "haunt" ? "haunt-" : "";
      const shot = (kind: "first" | "printed") =>
        page.screenshot({ path: join(outDir, `round${roundArg}-${prefix}${size.name}-${kind}-${phase}.png`), fullPage: process.env.DESIGN_SHOTS_FULL === "1" });
      await shot("first");
      await page.locator('[data-testid="print-button"] button').click();
      // The print has finished when the slip says done. Then the paper is scrolled into view.
      await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
      await page.locator('[data-testid="screen-paper"]').scrollIntoViewIfNeeded();
      await page.locator('[data-testid="screen-paper"]').evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.waitForTimeout(500);
      await shot("printed");
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise<void>((done) => server.httpServer.close(() => done()));
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`Pictures written to ${outDir}`);
