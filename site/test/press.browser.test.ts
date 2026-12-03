import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: press-on-screen, Property 6: no sideways scroll at phone width, with a 58 mm receipt, and
// Property 5 in the browser: with reduced motion nothing on the Press has a running animation.
// Validates: Requirements 2.2, 4.1, 6.1, 6.2
let browser: Browser;
let built: BuiltSite;
let server: { url: string; close(): Promise<void> };

beforeAll(async () => {
  browser = await launchOrExplain(() => chromium.launch({ headless: true }));
  built = await buildSite({ env: {} });
  server = await servePreview(built.outDir);
}, 120_000);

afterAll(async () => {
  try {
    await server?.close();
    await browser?.close();
  } finally {
    await built?.remove();
  }
}, 30_000);

describe("the press on the site", () => {
  for (const width of [320, 390]) {
    test(`at ${width} px the page does not scroll sideways and the Proof is inside the Press`, { timeout: 60_000 }, async () => {
      const context = await browser.newContext({ viewport: { width, height: 700 }, serviceWorkers: "block" });
      try {
        const page = await context.newPage();
        await page.goto(server.url);
        await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 5000 });
        const facts = await page.evaluate(() => {
          const press = document.querySelector(".tt-press")!.getBoundingClientRect();
          const proof = document.querySelector(".tt-press .tt-paper")!.getBoundingClientRect();
          return {
            scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            inside: proof.left >= press.left - 0.5 && proof.right <= press.right + 0.5,
          };
        });
        expect(facts.scroll).toBeLessThanOrEqual(0);
        expect(facts.inside).toBe(true);
      } finally {
        await context.close();
      }
    });
  }

  test("with reduced motion the Press and the Proof have no running animation or transition", { timeout: 60_000 }, async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 700 }, reducedMotion: "reduce", serviceWorkers: "block" });
    try {
      const page = await context.newPage();
      await page.goto(server.url);
      await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 5000 });
      const moving = await page.evaluate(() =>
        [...document.querySelectorAll(".tt-press, .tt-press *, .tt-press::before, .tt-press-lamp::before")].flatMap((el) => {
          const style = getComputedStyle(el);
          return style.animationName !== "none" || style.transitionDuration.split(",").some((d) => parseFloat(d) > 0) ? [el.className] : [];
        }),
      );
      expect(moving).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
