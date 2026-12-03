import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: print-now. Real Chromium with a fake navigator.usb that lists no allowed printer. Every host but 127.0.0.1 is refused.
// The paper prints by itself on the on-screen printer, the calm note shows, the chooser is never asked and the address is cleaned.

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

describe("the Morning Paper with print=now", () => {
  it("prints on the screen, shows the note, never asks the chooser and cleans the address", async () => {
    const context = await browser!.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce", serviceWorkers: "block" });
    await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
    const page = await context.newPage();
    await page.addInitScript(installFakeUsb);
    try {
      await page.goto(`${app!.url}?print=now&keep=1`);
      await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 40_000 });
      expect(await page.getByText("Your printer was not found, so the paper printed on this screen.").count()).toBe(1);
      expect(await page.evaluate(() => (window as unknown as { chooserCalls: number }).chooserCalls)).toBe(0);
      expect(await page.evaluate(() => window.location.search)).toBe("?keep=1");
      if (process.env.PRINT_NOW_SHOT) await page.screenshot({ path: process.env.PRINT_NOW_SHOT });
      // A reload at the cleaned address does not print.
      await page.reload();
      await page.waitForTimeout(1500);
      expect(await page.locator('[data-testid="screen-paper"][data-slip="done"]').count()).toBe(0);
      expect(await page.getByText("Your printer was not found").count()).toBe(0);
    } finally {
      await context.close();
    }
  }, 90_000);
});
