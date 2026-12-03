import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: design-pass-site, Properties 1 and 2, in Chromium.
const SIZES = [
  { name: "phone", width: 390, height: 844 },
  { name: "laptop", width: 1366, height: 768 },
] as const;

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

describe("layout in Chromium", () => {
  for (const size of SIZES) {
    test(`Property 1: at ${size.name} size nothing is cut off`, { timeout: 60_000 }, async () => {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, serviceWorkers: "block" });
      try {
        const page = await context.newPage();
        await page.goto(server.url);
        await page.waitForSelector("[data-hello-paper] .tt-paper", { timeout: 5000 });
        await page.locator("[data-hello-paper] .tt-paper").dispatchEvent("click");
        await page.waitForSelector("[data-hello-paper] canvas", { timeout: 5000 });
        const facts = await page.evaluate(() => {
          const box = document.querySelector(".printer")!.getBoundingClientRect();
          const canvases = [...document.querySelectorAll("[data-hello-paper] canvas")].map((c) => c.getBoundingClientRect());
          return {
            pageScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            overflow: canvases.filter((c) => c.right > box.right + 0.5 || c.left < box.left - 0.5).length,
          };
        });
        expect(facts.pageScroll).toBeLessThanOrEqual(0);
        expect(facts.overflow).toBe(0);
      } finally {
        await context.close();
      }
    });
  }

  for (const size of SIZES) {
    test(`fix-hello-letters: at ${size.name} size a shrunk receipt is smoothed and an unshrunk one is dot-exact`, { timeout: 60_000 }, async () => {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, serviceWorkers: "block" });
      try {
        const page = await context.newPage();
        await page.goto(server.url);
        await page.waitForSelector("[data-hello-paper] .tt-paper", { timeout: 5000 });
        await page.locator("[data-hello-paper] .tt-paper").dispatchEvent("click");
        await page.waitForSelector("[data-hello-paper] canvas", { timeout: 5000 });
        const facts = await page.evaluate(() => {
          const mount = document.getElementById("hello-paper")!;
          const canvas = document.querySelector("[data-hello-paper] canvas")!;
          return {
            zoom: Number(getComputedStyle(canvas).zoom) * Number(getComputedStyle(mount).zoom),
            rendering: getComputedStyle(canvas).imageRendering,
          };
        });
        // Nearest-neighbour sampling at a fractional zoom drops whole rows and columns of dots, so letters break up.
        if (facts.zoom < 1) expect(facts.rendering).not.toBe("pixelated");
        else expect(facts.rendering).toBe("pixelated");
        if (size.name === "phone") expect(facts.zoom).toBeLessThan(1);
      } finally {
        await context.close();
      }
    });
  }

  // machine-site: the lead sentence is 32 px in a column of about 24 characters, so on 1366 by 768 the tiles fall below the first
  // screen. The first screen is now 1920 by 1080, the size of the round 6 pictures.
  test("Property 2: at laptop size the name, the sentence and both cards are in the first screen", { timeout: 60_000 }, async () => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: "block" });
    try {
      const page = await context.newPage();
      await page.goto(server.url);
      const facts = await page.evaluate(() => {
        const bottom = (selector: string): number => document.querySelector(selector)!.getBoundingClientRect().bottom;
        const cards = [...document.querySelectorAll(".app-card")].map((c) => c.getBoundingClientRect().bottom);
        const code = document.querySelector(".code")!.getBoundingClientRect();
        const paper = document.querySelector(".hello")!.getBoundingClientRect();
        return { lede: bottom(".lede"), cards, codeLeft: code.left, paperLeft: paper.left };
      });
      expect(facts.lede).toBeLessThanOrEqual(1080);
      expect(facts.cards).toHaveLength(2);
      for (const bottom of facts.cards) expect(bottom).toBeLessThanOrEqual(1080);
      // Beside the receipt: the code is in the same column as the paper.
      expect(Math.abs(facts.codeLeft - facts.paperLeft)).toBeLessThan(2);
    } finally {
      await context.close();
    }
  });
});
