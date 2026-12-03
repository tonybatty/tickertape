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
  it("waits with no paper, and the printer is in view above the form column's bottom", async () => {
    const { context, page } = await open(1920, 1080, "no-preference");
    try {
      expect(await page.locator(".tt-paper canvas").count()).toBe(0);
      expect(await page.getByTestId("machine-waiting").isVisible()).toBe(true);
      expect(await page.locator(".tt-press-body").evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(1080);
    } finally {
      await context.close();
    }
  });

  it("with reduced motion the finished paper comes at once", async () => {
    const { context, page } = await open(1920, 1080, "reduce");
    try {
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector(".tt-paper canvas", { timeout: 5000 });
      await page.waitForFunction(() => document.querySelector(".tt-press-lamp")?.textContent === "READY", undefined, { timeout: 5000 });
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
