import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { measureLayout } from "../../scripts/measure.js";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: press-on-screen, Property 6: no sideways scroll at phone width, with an 80 mm receipt.
// Validates: Requirements 2.2, 6.1, 6.2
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

describe("the press on a 320 px phone", () => {
  for (const [name, reducedMotion] of [["with motion", "no-preference"], ["with reduced motion", "reduce"]] as const) {
    it(`${name}: an 80 mm receipt fits, the Lamp ends on READY and the Proof is inside the Press`, async () => {
      const { context } = await newGuardedContext(browser, { viewport: { width: 320, height: 640 }, reducedMotion });
      const page = await context.newPage();
      await page.goto(server.url);
      await page.getByRole("button", { name: "Change" }).click();
      await page.locator("select").nth(0).selectOption("80");
      await page.locator("select").nth(1).selectOption("576");
      await page.getByRole("button", { name: "Choose a 5 minute story" }).click();
      await page.getByRole("button", { name: "Print story" }).click();
      await page.getByRole("button", { name: "Print story" }).click();
      await page.getByText("Your story is ready to read.").waitFor({ timeout: 30_000 });
      // Press-slot: the press is a window until the cut is over, then it is back in its layout.
      await page.waitForFunction(() => document.querySelector('[data-feeding="on"]') === null, undefined, { timeout: 10_000 });
      expect((await measureLayout(page)).sidewaysOverflow).toBe(0);
      const facts = await page.evaluate(() => {
        const press = document.querySelector(".tt-press")!.getBoundingClientRect();
        const proof = document.querySelector(".tt-press .tt-paper")!.getBoundingClientRect();
        const lamp = document.querySelector(".tt-press-lamp")!;
        return { pressLeft: press.left, pressRight: press.right, proofLeft: proof.left, proofRight: proof.right, lamp: lamp.textContent, width: innerWidth };
      });
      expect(facts.proofLeft).toBeGreaterThanOrEqual(facts.pressLeft - 0.5);
      expect(facts.proofRight).toBeLessThanOrEqual(facts.pressRight + 0.5);
      expect(facts.pressRight).toBeLessThanOrEqual(facts.width);
      expect(facts.lamp).toBe("READY");
      await context.close();
    }, 60_000);
  }
});
