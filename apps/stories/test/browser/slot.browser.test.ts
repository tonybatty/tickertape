import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: press-slot, Properties 6, 7, 8, 10: the Story dispenser prints through a slot.
// Validates: Requirements 1.3, 1.5, 1.8, 1.9, 1.10, 4.1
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
    const paper = press.querySelector(".tt-paper") as HTMLElement;
    const box = press.getBoundingClientRect();
    const dock = document.querySelector('[data-testid="dock"]')!.getBoundingClientRect();
    return {
      windowOn: press.getAttribute("data-window") === "on",
      cut: press.getAttribute("data-cut") === "on",
      feed: Number.parseFloat(paper.style.getPropertyValue("--tt-feed") || "0"),
      lip: box.bottom - 67,
      newest: paper.getBoundingClientRect().top + Number.parseFloat(paper.style.getPropertyValue("--tt-feed") || "0"),
      height: box.height,
      bottom: box.bottom,
      dockTop: dock.top,
      innerHeight,
      // The sound plate (printer-sound spec) stays in the window; it is not a tear button.
      tearButtons: press.querySelectorAll("button:not(.tt-press-sound)").length,
    };
  });

for (const [width, height] of [[1920, 1080], [390, 844]] as const) {
  describe(`the Story dispenser at ${width} by ${height}`, () => {
    it("feeds through a window of 512 px or 70% of the screen, clears the dock by 12 px, and returns to its layout", async () => {
      const { context } = await newGuardedContext(browser, { viewport: { width, height }, reducedMotion: "no-preference" });
      const page = await context.newPage();
      await page.goto(server.url);
      await page.getByRole("button", { name: "Print a 5 minute story" }).click();
      await page.waitForSelector('.tt-press[data-window="on"]');
      const samples: Awaited<ReturnType<typeof sample>>[] = [];
      const scrollAt: number[] = [];
      let lastY = await page.evaluate(() => scrollY);
      for (let i = 0; i < 150; i++) {
        const s = await sample(page);
        if (!s.windowOn) break;
        samples.push(s);
        const y = await page.evaluate(() => scrollY);
        if (y !== lastY) scrollAt.push(i);
        lastY = y;
        await page.waitForTimeout(100);
      }
      // The cut jolts the paper on purpose, so the lip check is for the feed.
      const fed = samples.filter((s) => s.feed > 0 && !s.cut);
      expect(fed.length).toBeGreaterThan(5);
      for (const s of fed) {
        expect(Math.abs(s.newest - s.lip), "the newest row is on the slot lip").toBeLessThanOrEqual(0.5);
        expect(Math.abs(s.height - Math.min(512, height * 0.7))).toBeLessThanOrEqual(1);
        expect(s.tearButtons, "no tear buttons in the window").toBe(0);
      }
      // Once the press is in the window, the page scrolls at most for the dock, at the start, and never to follow the paper.
      // (When the job ends the cover leaves the page and the browser may clamp the scroll, so the cut is left out.)
      const firstCut = samples.findIndex((s) => s.cut);
      expect(scrollAt.filter((i) => i > 10 && (firstCut < 0 || i < firstCut - 1)), `scrolled at samples ${scrollAt.join(",")}`).toEqual([]);
      for (const s of samples.slice(3)) expect(s.bottom).toBeLessThanOrEqual(s.dockTop - 12 + 0.5);
      // After the cut the window is gone.
      await page.waitForSelector('.tt-press:not([data-window])', { timeout: 10_000 });
      await context.close();
    }, 90_000);

    it("with reduced motion there is no window and the receipt is finished at once", async () => {
      const { context } = await newGuardedContext(browser, { viewport: { width, height }, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(server.url);
      await page.getByRole("button", { name: "Print a 5 minute story" }).click();
      await page.getByText("Your story is ready to read.").waitFor({ timeout: 30_000 });
      expect(await page.locator("[data-window]").count()).toBe(0);
      expect(await page.locator(".tt-press .tt-paper canvas").count()).toBeGreaterThan(0);
      await context.close();
    }, 60_000);
  });
}
