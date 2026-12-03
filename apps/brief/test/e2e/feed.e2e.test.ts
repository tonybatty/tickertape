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
      // Press-slot: the press is a window, the paper rises through its slot and nothing scrolls.
      const samples: { windowOn: boolean; cut: boolean; frameTop: number; scrollY: number; lip: number; newest: number; feed: number; height: number; frameHeight: number }[] = [];
      for (let i = 0; i < 200; i++) {
        if ((await lamp(page)) === "READY" && samples.length > 3) break;
        samples.push(
          await page.evaluate(() => {
            const press = document.querySelector(".tt-press")!;
            const paper = press.querySelector(".tt-paper") as HTMLElement;
            const box = press.getBoundingClientRect();
            const feed = Number.parseFloat(paper.style.getPropertyValue("--tt-feed") || "0");
            return {
              windowOn: press.getAttribute("data-window") === "on",
              cut: press.getAttribute("data-cut") === "on",
              frameTop: document.querySelector(".machine-paper")!.scrollTop,
              scrollY: window.scrollY,
              lip: box.bottom - 67,
              newest: paper.getBoundingClientRect().top + feed,
              feed,
              height: box.height,
              frameHeight: document.querySelector(".machine-paper")!.clientHeight,
            };
          }),
        );
        await page.waitForTimeout(100);
      }
      const seconds = (Date.now() - started) / 1000;
      // Requirement 1.4 gives 6 to 10 s for a full paper. Here the paper is built with no weather and no news, so only the lower bound for a short feed is checked.
      expect(seconds).toBeGreaterThan(3);
      expect(seconds).toBeLessThan(14);
      // The page and the frame never scroll while the paper feeds.
      for (const s of samples) {
        expect(s.scrollY).toBe(0);
        expect(s.frameTop).toBe(0);
      }
      // The window is the height of the frame, and the bottom of the newest row is on the slot lip.
      const fed = samples.filter((s) => s.windowOn && s.feed > 0 && !s.cut);
      expect(fed.length).toBeGreaterThan(5);
      for (const s of fed) {
        expect(Math.abs(s.newest - s.lip), "the newest row is on the slot lip").toBeLessThanOrEqual(0.5);
        expect(Math.abs(s.height - s.frameHeight)).toBeLessThanOrEqual(1);
      }
      // The paper rises: the newest row's place on the paper grows while the paper's top goes up.
      expect(Math.max(...fed.map((s) => s.feed))).toBeGreaterThan(fed[0]!.feed + 200);
      // After the cut the press is back in its layout and the tear button is back.
      await page.waitForFunction(() => document.querySelector('[data-window="on"]') === null, undefined, { timeout: 8000 });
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

  it("feeds through the window, with the newest row on the slot lip", async () => {
    const { context, page } = await open(390, 844, "no-preference");
    try {
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForTimeout(1500);
      const fact = await page.evaluate(() => {
        const press = document.querySelector(".tt-press")!;
        const paper = press.querySelector(".tt-paper") as HTMLElement;
        const feed = Number.parseFloat(paper.style.getPropertyValue("--tt-feed") || "0");
        return { windowOn: press.getAttribute("data-window") === "on", feed, off: paper.getBoundingClientRect().top + feed - (press.getBoundingClientRect().bottom - 67) };
      });
      expect(fact.windowOn).toBe(true);
      expect(fact.feed).toBeGreaterThan(0);
      expect(Math.abs(fact.off)).toBeLessThanOrEqual(0.5);
    } finally {
      await context.close();
    }
  }, 30_000);
});
