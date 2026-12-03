import type { Browser, BrowserContext, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: press-feeding, Properties 4 to 7: the press waits, the Frame follows the paper without the page scrolling,
// rests at the top, and shows the finished paper at once with reduced motion. No network: every host but 127.0.0.1 is aborted.
// Validates: Requirements 1.1, 1.3, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 5.1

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

async function open(width: number, height: number, reducedMotion: "reduce" | "no-preference"): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser!.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers: "block" });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const page = await context.newPage();
  await page.goto(app!.url);
  await page.waitForSelector('[data-testid="machine-waiting"], .tt-paper canvas');
  return { context, page };
}

const lamp = (page: Page): Promise<string | null> => page.locator(".tt-press-lamp").first().textContent();

describe("the Morning Paper press at 1920 by 1080", () => {
  it("waits with no paper, feeds for several seconds while the Frame follows it, and rests at the top", async () => {
    const { context, page } = await open(1920, 1080, "no-preference");
    try {
      expect(await page.locator(".tt-paper canvas").count()).toBe(0);
      expect(await page.getByTestId("machine-waiting").isVisible()).toBe(true);
      // The Frame fits in the window at the top of the page.
      const frameBottom = await page.locator(".machine-paper").evaluate((el) => el.getBoundingClientRect().bottom);
      expect(frameBottom).toBeLessThanOrEqual(1080);

      await page.locator('[data-testid="print-button"] button').click();
      const started = Date.now();
      const samples: { top: number; height: number; scrollY: number; paper: number }[] = [];
      for (let i = 0; i < 200; i++) {
        if ((await lamp(page)) === "READY" && samples.length > 3) break;
        samples.push(
          await page.evaluate(() => {
            const frame = document.querySelector(".machine-paper")!;
            const paper = [...document.querySelectorAll(".tt-paper canvas")].reduce((sum, c) => sum + c.getBoundingClientRect().height, 0);
            return { top: frame.scrollTop, height: frame.clientHeight, scrollY: window.scrollY, paper };
          }),
        );
        await page.waitForTimeout(100);
      }
      const seconds = (Date.now() - started) / 1000;
      // Requirement 1.4 gives 6 to 10 s for a full paper. Here the paper is built with no weather and no news, so only the lower bound for a short feed is checked.
      expect(seconds).toBeGreaterThan(3);
      expect(seconds).toBeLessThan(14);
      // The browser page never scrolls.
      for (const s of samples) expect(s.scrollY).toBe(0);
      // The Frame goes down with the paper and every part of the paper is in view at some sample.
      const paperHeight = Math.max(...samples.map((s) => s.paper));
      const height = samples[0]!.height;
      expect(paperHeight).toBeGreaterThan(height * 1.5);
      for (let i = 1; i < samples.length; i++) expect(samples[i]!.top).toBeGreaterThanOrEqual(samples[i - 1]!.top - 1);
      for (let y = 0; y < paperHeight - 40; y += 40) {
        expect(samples.some((s) => s.top <= y && y <= s.top + s.height), `the paper at ${y} px was never in the window`).toBe(true);
      }
      // After the feed the Frame returns to the top.
      await page.waitForFunction(() => document.querySelector(".machine-paper")!.scrollTop === 0, undefined, { timeout: 8000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }, 90_000);

  it("with reduced motion the finished paper comes at once and the Frame does not move", async () => {
    const { context, page } = await open(1920, 1080, "reduce");
    try {
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector(".tt-paper canvas", { timeout: 5000 });
      await page.waitForFunction(() => document.querySelector(".tt-press-lamp")?.textContent === "READY", undefined, { timeout: 5000 });
      expect(await page.locator(".machine-paper").evaluate((el) => el.scrollTop)).toBe(0);
      expect(await page.locator(".tt-paper canvas").count()).toBeGreaterThan(0);
    } finally {
      await context.close();
    }
  }, 30_000);
});

describe("the Morning Paper press at 390 wide", () => {
  it("waits with no paper and the page does not scroll sideways, before and after Print", async () => {
    const { context, page } = await open(390, 844, "no-preference");
    try {
      expect(await page.locator(".tt-paper canvas").count()).toBe(0);
      const sideways = (): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(await sideways()).toBeLessThanOrEqual(0);
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForTimeout(1500);
      expect(await sideways()).toBeLessThanOrEqual(0);
      expect(await lamp(page)).toBe("PRINTING");
    } finally {
      await context.close();
    }
  }, 30_000);
});
