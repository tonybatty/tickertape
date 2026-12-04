import type { Browser, BrowserContext, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: downward-feed, Properties 3 to 9 and desk-printer Properties 1 and 4, on the Morning Paper.
// The printer never moves, the paper pushes down out of the slot, the page does not follow it, the finished receipt reads top to bottom,
// the receipt fits its column, and no paper is ever above the slot. No network: every host but 127.0.0.1 is aborted.

let app: { url: string; stop(): Promise<void> } | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  app = await startApp();
  browser = await launchChromium();
}, 120_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await app?.stop().catch(() => undefined);
});

async function open(width: number, height: number, reducedMotion: "reduce" | "no-preference", look: "light" | "dark" = "light"): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser!.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers: "block" });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const page = await context.newPage();
  await page.goto(app!.url);
  await page.waitForSelector('[data-testid="print-button"] button');
  await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
  return { context, page };
}

const sample = (page: Page) =>
  page.evaluate(() => {
    const press = document.querySelector(".tt-press")!;
    const body = press.querySelector(".tt-press-body")!.getBoundingClientRect();
    const slot = press.querySelector(".tt-press-slot")!.getBoundingClientRect();
    const paperBox = press.querySelector(".tt-paper")!;
    const paper = paperBox.getBoundingClientRect();
    const canvases = [...paperBox.querySelectorAll("canvas")].map((c) => c.getBoundingClientRect());
    return {
      lamp: press.querySelector(".tt-press-lamp")!.textContent,
      body: [body.left, body.top, body.width, body.height].map((n) => Math.round(n * 10) / 10),
      slotTop: slot.top,
      paperTop: paper.top,
      paperBottom: paper.bottom,
      paperWidth: paper.width,
      pressWidth: press.getBoundingClientRect().width,
      canvasTop: canvases.length > 0 ? Math.min(...canvases.map((r) => r.top)) : null,
      canvasRight: canvases.length > 0 ? Math.max(...canvases.map((r) => r.right)) : null,
      canvasLeft: canvases.length > 0 ? Math.min(...canvases.map((r) => r.left)) : null,
      canvasHeights: canvases.reduce((sum, r) => sum + r.height, 0),
      scrollY: scrollY,
      scrollX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

async function feed(page: Page) {
  const before = await sample(page);
  await page.locator('[data-testid="print-button"] button').click();
  const samples: Awaited<ReturnType<typeof sample>>[] = [];
  for (let i = 0; i < 300; i++) {
    await page.waitForTimeout(100);
    const s = await sample(page);
    samples.push(s);
    if (s.lamp === "READY" && i > 5) break;
  }
  await page.waitForFunction(() => document.querySelector('[data-feeding="on"]') === null, undefined, { timeout: 10_000 });
  const after = await sample(page);
  return { before, samples, after };
}

for (const [width, height, name] of [[1920, 1080, "laptop"], [390, 844, "phone"]] as const) {
  for (const look of ["light", "dark"] as const) {
    describe(`the Morning Paper feeds downward on a ${name} in the ${look} look`, () => {
      it("keeps the printer still, never puts paper above the slot, and ends with the finished receipt top to bottom", async () => {
        const { context, page } = await open(width, height, "no-preference", look);
        try {
          const { before, samples, after } = await feed(page);
          // The size of the printer (desk-printer, Requirement 1).
          expect(before.body[3]).toBe(name === "laptop" ? 150 : 112);
          if (name === "phone") expect(before.body[2]).toBeLessThanOrEqual(width);
          // The printer's rectangle is the same before, during and after, in the page.
          const fed = samples.filter((s) => s.paperBottom > s.paperTop + 1);
          expect(fed.length).toBeGreaterThan(5);
          for (const s of [...samples, after]) {
            // Only the one scroll at the start moves the page, so the body's place on the screen may change by it; its size never does.
            expect(s.body.slice(2)).toEqual(before.body.slice(2));
            expect(s.paperTop + s.scrollY).toBeCloseTo(before.paperTop + before.scrollY, 0);
          }
          // No paper is ever above the slot, and the paper grows downward.
          for (const s of fed) expect(s.paperTop).toBeGreaterThanOrEqual(s.slotTop - 0.5);
          expect(Math.max(...fed.map((s) => s.paperBottom - s.paperTop))).toBeGreaterThan(fed[0]!.paperBottom - fed[0]!.paperTop + 150);
          // The page does not follow the paper: after the first second and a half the scroll never changes during the print.
          const settled = samples.slice(18).map((s) => s.scrollY);
          expect(new Set(settled).size).toBeLessThanOrEqual(1);
          if (name === "laptop") expect(new Set([before.scrollY, ...samples.map((s) => s.scrollY), after.scrollY]).size).toBe(1);
          // Nothing flips at the end: the first line under the slot is the top of the receipt, and the paper box holds all of the canvases.
          // Changed in printer-finish: 30 px of blank lead lie above the first row, under the lip.
          expect(after.canvasTop!).toBeCloseTo(after.paperTop + 30, 0);
          // The box holds the canvases under the lead; only blank rows at the foot are cut off on the screen (printer-finish).
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeGreaterThanOrEqual(-0.5);
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeLessThanOrEqual(130);
          // The receipt fits its column (downward-feed, Requirement 3.1).
          expect(after.paperWidth).toBeLessThanOrEqual(after.pressWidth + 0.5);
          expect(after.canvasRight!).toBeLessThanOrEqual(width);
          expect(after.canvasLeft!).toBeGreaterThanOrEqual(0);
          expect(after.scrollX).toBeLessThanOrEqual(0);
        } finally {
          await context.close();
        }
      }, 90_000);
    });
  }
}

describe("the Morning Paper with reduced motion", () => {
  it("shows the finished receipt under the printer at once", async () => {
    const { context, page } = await open(1920, 1080, "reduce");
    try {
      const before = await sample(page);
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector(".tt-paper canvas", { timeout: 5000 });
      await page.waitForFunction(() => document.querySelector(".tt-press-lamp")?.textContent === "READY", undefined, { timeout: 5000 });
      const after = await sample(page);
      expect(after.body).toEqual(before.body);
      // The box holds the canvases under the lead; only blank rows at the foot are cut off on the screen (printer-finish).
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeGreaterThanOrEqual(-0.5);
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeLessThanOrEqual(130);
      // Changed in printer-finish: 30 px of blank lead lie above the first row, under the lip.
          expect(after.canvasTop!).toBeCloseTo(after.paperTop + 30, 0);
    } finally {
      await context.close();
    }
  }, 30_000);
});
