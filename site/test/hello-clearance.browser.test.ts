import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: readme-hero-and-titles, Property 6: the hello receipt's first printed line clears the slot and the tear bar. Validates: Requirement 6.2
// The first row of black dots of the hello paper, in page pixels, lies below the bottom of the slot, measured after the feed.
// Morning fix 1d removed the tear bar, so the slot is the edge the first line must clear.
let browser: Browser;
let built: BuiltSite;
let server: { url: string; close(): Promise<void> };

beforeAll(async () => {
  browser = await launchOrExplain(() => chromium.launch({ headless: true }));
  built = await buildSite({ env: {} });
  server = await servePreview(built.outDir);
}, 120_000);

afterAll(async () => {
  try {
    await server?.close();
    await browser?.close();
  } finally {
    await built?.remove();
  }
}, 30_000);

const SIZES = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 390, height: 844 },
] as const;

/** Gap in pixels between the bottom of the slot and the first row of ink on the hello paper. */
async function gap(width: number, height: number, dark: boolean): Promise<{ gap: number; paperTop: number; barBottom: number }> {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block", colorScheme: dark ? "dark" : "light" });
  try {
    const page = await context.newPage();
    await page.goto(server.url);
    await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 10_000 });
    // After the feed: the press is no longer feeding and the receipt has been cut.
    await page.waitForSelector("#hello-paper .tt-press:not([data-feeding])", { timeout: 20_000 });
    await page.waitForTimeout(800);
    return await page.evaluate(() => {
      const bar = document.querySelector("#hello-paper .tt-press-slot")!.getBoundingClientRect();
      const canvases = [...document.querySelectorAll<HTMLCanvasElement>("#hello-paper .tt-paper canvas")];
      let inkY = Number.POSITIVE_INFINITY;
      for (const canvas of canvases) {
        const rect = canvas.getBoundingClientRect();
        const scale = rect.height / canvas.height;
        const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
        for (let y = 0; y < canvas.height; y += 1) {
          let found = false;
          for (let x = 0; x < canvas.width && !found; x += 1) found = data[(y * canvas.width + x) * 4]! < 128 && data[(y * canvas.width + x) * 4 + 3]! > 0;
          if (found) {
            inkY = Math.min(inkY, rect.top + y * scale);
            break;
          }
        }
              }
      const paper = document.querySelector("#hello-paper .tt-paper")!.getBoundingClientRect();
      return { gap: inkY - bar.bottom, paperTop: paper.top, barBottom: bar.bottom };
    });
  } finally {
    await context.close();
  }
}

describe("the hello receipt clears the slot", () => {
  for (const size of SIZES) {
    for (const dark of [false, true]) {
      test(`${size.width} wide, ${dark ? "dark" : "light"}: the first printed line is at least 8 px below the slot`, { timeout: 60_000 }, async () => {
        const result = await gap(size.width, size.height, dark);
        expect(result.gap).toBeGreaterThanOrEqual(8);
      });
    }
  }
});
