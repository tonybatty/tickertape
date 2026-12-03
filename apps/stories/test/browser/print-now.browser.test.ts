import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { blackPixels, launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: print-now. Real Chromium with a fake navigator.usb that lists no allowed printer, and no network.
// One story prints by itself on the on-screen printer, the calm note shows, the chooser is never asked and the address is cleaned.

let browser: Browser;
let app: BuiltApp;
let served: { url: string; close(): Promise<void> };

beforeAll(async () => {
  browser = await launchChromium();
  app = await buildApp({ TICKERTAPE_COMMIT: "3f9a2c1" + "0".repeat(33), TICKERTAPE_COMMIT_DATE: "2026-12-03" });
  served = await startPreview(app.outDir);
}, 180_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await served?.close().catch(() => undefined);
  await app?.remove().catch(() => undefined);
});

const installFakeUsb = (): void => {
  const w = window as unknown as { chooserCalls: number };
  w.chooserCalls = 0;
  Object.defineProperty(navigator, "usb", {
    configurable: true,
    value: {
      getDevices: async () => [],
      requestDevice: async () => {
        w.chooserCalls += 1;
        throw new Error("chooser");
      },
      addEventListener() {},
      removeEventListener() {},
    },
  });
};

describe("the Story dispenser with print=now", () => {
  it("prints one story on the screen, shows the note, never asks the chooser and cleans the address", async () => {
    const { context, blocked } = await newGuardedContext(browser, { viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.addInitScript(installFakeUsb);
    try {
      await page.goto(`${served.url}?print=now&shelf=3&keep=1`);
      await page.getByText("Your story is ready to read.").waitFor({ timeout: 30_000 });
      expect(await page.getByText("Your printer was not found, so the story printed on this screen.").count()).toBe(1);
      expect(await blackPixels(page)).toBeGreaterThan(0);
      expect(await page.evaluate(() => (window as unknown as { chooserCalls: number }).chooserCalls)).toBe(0);
      expect(await page.evaluate(() => window.location.search)).toBe("?shelf=3&keep=1");
      // The page settles on the top of the story, just below the note, so the picture is taken from the top of the page.
      if (process.env.PRINT_NOW_SHOT) await page.evaluate(() => window.scrollTo(0, 0));
      if (process.env.PRINT_NOW_SHOT) await page.screenshot({ path: process.env.PRINT_NOW_SHOT });
      await page.reload();
      await page.waitForTimeout(1500);
      expect(await page.getByText("Your printer was not found").count()).toBe(0);
      expect(blocked).toEqual([]);
    } finally {
      await context.close();
    }
  }, 90_000);
});
