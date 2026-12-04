import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: downward-feed, Properties 3 to 9 and desk-printer Properties 1 and 4, on the Story dispenser (replaces press-slot's window checks).
let browser: Browser;
let app: BuiltApp;
let server: { url: string; close(): Promise<void> };

beforeAll(async () => {
  browser = await launchChromium();
  app = await buildApp({});
  server = await startPreview(app.outDir);
}, 180_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await server?.close().catch(() => undefined);
  await app?.remove().catch(() => undefined);
});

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
      canvasHeights: canvases.reduce((sum, r) => sum + r.height, 0),
      scrollY: scrollY,
      scrollX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

for (const [width, height, name] of [[1920, 1080, "laptop"], [390, 844, "phone"]] as const) {
  for (const look of ["light", "dark"] as const) {
    describe(`the Story dispenser feeds downward on a ${name} in the ${look} look`, () => {
      it("keeps the printer still, never puts paper above the slot, ends top to bottom and clears the key panel", async () => {
        const { context } = await newGuardedContext(browser, { viewport: { width, height }, reducedMotion: "no-preference" });
        const page = await context.newPage();
        try {
          await page.goto(server.url);
          await page.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
          const before = await sample(page);
          expect(before.body[3]).toBe(name === "laptop" ? 150 : 112);
          await page.getByRole("button", { name: "Choose a 5 minute story" }).click();
          await page.getByRole("button", { name: "Print story" }).click();
          await page.getByRole("button", { name: "Print story" }).click();
          const samples: Awaited<ReturnType<typeof sample>>[] = [];
          for (let i = 0; i < 300; i++) {
            await page.waitForTimeout(100);
            const s = await sample(page);
            samples.push(s);
            if (s.lamp === "READY" && i > 5) break;
          }
          await page.waitForFunction(() => document.querySelector('[data-feeding="on"]') === null, undefined, { timeout: 10_000 });
          const after = await sample(page);
          const fed = samples.filter((s) => s.paperBottom > s.paperTop + 1);
          expect(fed.length).toBeGreaterThan(5);
          for (const s of [...samples, after]) {
            expect(s.body).toEqual(before.body);
            expect(s.paperTop + s.scrollY).toBeCloseTo(before.paperTop + before.scrollY, 0);
          }
          for (const s of fed) expect(s.paperTop).toBeGreaterThanOrEqual(s.slotTop - 0.5);
          expect(Math.max(...fed.map((s) => s.paperBottom - s.paperTop))).toBeGreaterThan(fed[0]!.paperBottom - fed[0]!.paperTop + 100);
          // The page does not follow the paper: the printer is in view, so the scroll never changes at all.
          expect(new Set([before.scrollY, ...samples.map((s) => s.scrollY), after.scrollY]).size).toBe(1);
          // Changed in printer-finish: 30 px of blank lead lie above the first row, under the lip.
          expect(after.canvasTop!).toBeCloseTo(after.paperTop + 30, 0);
          // The box holds the canvases under the lead; only blank rows at the foot are cut off on the screen (printer-finish).
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeGreaterThanOrEqual(-0.5);
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeLessThanOrEqual(130);
          expect(after.paperWidth).toBeLessThanOrEqual(after.pressWidth + 0.5);
          expect(after.canvasRight!).toBeLessThanOrEqual(width);
          expect(after.scrollX).toBeLessThanOrEqual(0);
          // The end of the receipt scrolls clear of the key panel (Requirement 2.3).
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          const clear = await page.evaluate(() => {
            const paper = document.querySelector(".tt-press .tt-paper")!.getBoundingClientRect();
            const dock = document.querySelector('[data-testid="dock"]')!.getBoundingClientRect();
            // On a wide screen the panel is beside the paper, so it clears it sideways (panel-and-status spec, Requirement 1.2).
            return getComputedStyle(document.querySelector('[data-testid="dock"]')!).position === "absolute" ? dock.left - paper.right : dock.top - paper.bottom;
          });
          expect(clear).toBeGreaterThanOrEqual(0);
        } finally {
          await context.close();
        }
      }, 90_000);
    });
  }
}

describe("the Story dispenser with reduced motion", () => {
  it("shows the finished receipt under the printer at once", async () => {
    const { context } = await newGuardedContext(browser, { viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    try {
      await page.goto(server.url);
      const before = await sample(page);
      await page.getByRole("button", { name: "Choose a 5 minute story" }).click();
      await page.getByRole("button", { name: "Print story" }).click();
      await page.getByRole("button", { name: "Print story" }).click();
      await page.getByText("Your story is ready to read.").waitFor({ timeout: 10_000 });
      const after = await sample(page);
      expect(after.body).toEqual(before.body);
      // The box holds the canvases under the lead; only blank rows at the foot are cut off on the screen (printer-finish).
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeGreaterThanOrEqual(-0.5);
          expect(after.canvasHeights - (after.paperBottom - after.paperTop - 30)).toBeLessThanOrEqual(130);
      expect(await page.locator("[data-feeding]").count()).toBe(0);
    } finally {
      await context.close();
    }
  }, 60_000);
});
