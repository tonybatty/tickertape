// The paper-scale picture (receipt-paper-size spec, Requirement 7): the Story dispenser's printer with 80 mm paper, beside a plain
// scale drawing of real 80 mm paper (72 mm print area, 4 mm each side) at the same 5.5 px a millimetre.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs site/scripts/paper-scale-compare.ts
// Writes records/images/round7/eh/paper-scale-compare.png. No other host is reachable.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { PAPER_PX_PER_MM } from "../../kit/web/src/geometry.js";

const out = resolve("records/images/round7/eh/paper-scale-compare.png");
mkdirSync(resolve("records/images/round7/eh"), { recursive: true });
const configFile = resolve("apps/stories/vite.config.ts");
const scratch = mkdtempSync(join(tmpdir(), "paper-scale-"));
await build({ configFile, logLevel: "silent", build: { outDir: scratch, emptyOutDir: true } });
const server = await preview({ configFile, logLevel: "silent", build: { outDir: scratch }, preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false } });
const url = new URL(server.config.base, server.resolvedUrls!.local[0]!).href;

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  await context.addInitScript(() => {
    localStorage.setItem("tickertape:printer:1", JSON.stringify({ profile: "generic-58mm", paperMm: 80, printWidth: 576 }));
    localStorage.setItem("stories.settings", JSON.stringify({ darkTales: false }));
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole("button", { name: "Choose a 1 minute story" }).click();
  await page.getByRole("button", { name: "Print story" }).click();
  await page.getByText("Your story is ready to read.").waitFor({ timeout: 40_000 });
  const shot = (await page.locator(".tt-press").screenshot()).toString("base64");

  const mm = PAPER_PX_PER_MM;
  const paper = 80 * mm;
  const print = 72 * mm;
  const ticks = Array.from({ length: 9 }, (_, i) => `<line x1="${i * 10 * mm}" y1="0" x2="${i * 10 * mm}" y2="12" stroke="#23211d"/><text x="${i * 10 * mm}" y="28" font-size="12" text-anchor="middle">${i * 10}</text>`).join("");
  const drawing = `<svg width="${paper + 40}" height="560" viewBox="-20 -40 ${paper + 40} 560" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif" fill="#23211d">
    <g>${ticks}<text x="${paper / 2}" y="-16" font-size="13" text-anchor="middle">millimetres</text></g>
    <rect x="0" y="48" width="${paper}" height="440" fill="#faf7f0" stroke="#9a9286"/>
    <rect x="${4 * mm}" y="48" width="${print}" height="440" fill="none" stroke="#b3541e" stroke-dasharray="6 4"/>
    <text x="${paper / 2}" y="268" font-size="14" text-anchor="middle">72 mm print area, 576 dots</text>
    <text x="${paper / 2}" y="290" font-size="14" text-anchor="middle">80 mm paper, 4 mm each side</text>
  </svg>`;
  const board = await context.newPage();
  await board.setContent(`<body style="margin:0;background:#e9e4da;font:14px Inter,sans-serif;color:#23211d">
    <div style="display:flex;gap:64px;align-items:flex-start;padding:32px">
      <figure style="margin:0"><img src="data:image/png;base64,${shot}" style="display:block"><figcaption style="margin-top:8px">On screen: 80 mm paper at ${mm} px a mm</figcaption></figure>
      <figure style="margin:0;padding-top:${150 - 48}px">${drawing}<figcaption style="margin-top:8px">Scale drawing of real 80 mm paper, same ${mm} px a mm</figcaption></figure>
    </div></body>`);
  await board.screenshot({ path: out, fullPage: true });
} finally {
  await browser.close();
  await new Promise<void>((done) => server.httpServer.close(() => done()));
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`Wrote ${out}`);
process.exit(0);
