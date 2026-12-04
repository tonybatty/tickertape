import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp as buildStories, type BuiltApp } from "../../../stories/test/helpers/build.js";
import { startPreview } from "../../../stories/test/helpers/browser.js";
import { launchChromium, startApp } from "./harness.js";

// Feature: print-controls, requirement 4 (round 7b item 11). At each size, the printer, the top of the paper under it and the main
// print button are inside the first screen with no scrolling, before and during printing. Every host but 127.0.0.1 is refused.

let paper: { url: string; stop(): Promise<void> } | undefined;
let stories: { app: BuiltApp; url: string; close(): Promise<void> } | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  paper = await startApp();
  const app = await buildStories({});
  stories = { app, ...(await startPreview(app.outDir)) };
  browser = await launchChromium();
}, 180_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await paper?.stop().catch(() => undefined);
  await stories?.close().catch(() => undefined);
  await stories?.app.remove().catch(() => undefined);
});

const SIZES = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 390, height: 844 },
] as const;

/** True when the box is wholly inside the window, as the page stands (any scroll the page made itself counts against it). */
async function inView(page: Page, selector: string, extraBelow = 0): Promise<boolean> {
  return page.locator(selector).first().evaluate((el, extra) => {
    const r = el.getBoundingClientRect();
    return window.scrollY === 0 && r.top >= 0 && r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom + extra <= innerHeight + 0.5;
  }, extraBelow);
}

const APPS = [
  { name: "Story dispenser", url: () => stories!.url, button: '[data-testid="print-story"]' },
  { name: "Morning Paper", url: () => paper!.url, button: '[data-testid="print-button"] button' },
];

for (const target of APPS) {
  describe(`the ${target.name} first screen`, () => {
    for (const size of SIZES) {
      it(`at ${size.width} by ${size.height}: the printer, the top of the paper and the print button are in view before and during printing`, async () => {
        const context = await browser!.newContext({ viewport: size, serviceWorkers: "block" });
        await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
        const page = await context.newPage();
        try {
          await page.goto(target.url());
          await page.locator(target.button).waitFor({ timeout: 20_000 });
          // The body and 48 px of paper under it.
          expect(await inView(page, ".tt-press-body", 48), "printer before").toBe(true);
          expect(await inView(page, target.button), "print button before").toBe(true);
          await page.locator(target.button).click();
          await page.waitForSelector('.tt-press[data-feeding="on"]', { timeout: 20_000 });
          await page.waitForTimeout(400);
          expect(await inView(page, ".tt-press-body", 48), "printer during").toBe(true);
          expect(await inView(page, target.button), "print button during").toBe(true);
        } finally {
          await context.close();
        }
      }, 60_000);
    }
  });
}
