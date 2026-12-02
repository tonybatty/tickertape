import { COMPONENTS } from "@tickertape/core";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { GALLERY_TEXT } from "../src/gallery-text";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: polish, Property 7 in Chromium: each canvas is drawn, and nothing leaves 127.0.0.1. Validates: Requirements 6.2, 6.3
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

describe("the gallery in Chromium", () => {
  test("Property 7: every piece is drawn in both looks, with ink, at 384 dots, and no request leaves 127.0.0.1", { timeout: 60_000 }, async () => {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const blocked: string[] = [];
    await context.route("**/*", (route) => {
      const target = route.request().url();
      if (new URL(target).hostname === "127.0.0.1" || target.startsWith("data:") || target.startsWith("blob:")) return route.continue();
      blocked.push(target);
      return route.abort();
    });
    const page = await context.newPage();
    try {
      await page.goto(`${server.url}gallery/`);
      await page.waitForFunction(
        (count) => document.querySelectorAll("canvas[data-drawn]").length === count,
        COMPONENTS.length * 2,
        { timeout: 10_000 },
      );
      const drawn = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLCanvasElement>("canvas[data-piece]")).map((canvas) => {
          const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
          let ink = 0;
          for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 0 && data[i]! < 128) ink += 1;
          return { piece: canvas.dataset["piece"], look: canvas.dataset["look"], width: canvas.width, ink };
        }),
      );
      expect(drawn.map((d) => d.piece)).toEqual(COMPONENTS.flatMap((c) => [c.name, c.name]));
      for (const d of drawn) {
        expect(d.width, `${d.piece} ${d.look}`).toBe(384);
        expect(d.ink, `${d.piece} ${d.look}`).toBeGreaterThan(0);
      }
      expect(blocked).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test("Property 7: a piece that cannot be drawn is replaced by its sentence and the others still draw (Requirement 6.5)", { timeout: 60_000 }, async () => {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const first = COMPONENTS[0]!.name;
    // The built page is changed on the way in: one canvas names a piece the kit does not have, so its drawing fails.
    await context.route("**/gallery/", async (route) => {
      const response = await route.fetch();
      const html = (await response.text()).replace(`data-piece="${first}" data-look="everyday"`, 'data-piece="no-such-piece" data-look="everyday"');
      await route.fulfill({ response, body: html });
    });
    const page = await context.newPage();
    try {
      await page.goto(`${server.url}gallery/`);
      await page.waitForFunction((count) => document.querySelectorAll("canvas[data-drawn]").length === count, COMPONENTS.length * 2 - 1, { timeout: 10_000 });
      const failed = page.locator("p.draw-failed");
      expect(await failed.count()).toBe(1);
      expect(await failed.innerText()).toBe(GALLERY_TEXT.drawFailed);
      expect(await page.locator("canvas[data-piece]").count()).toBe(COMPONENTS.length * 2 - 1);
      // Its name is still on the page, next to the sentence.
      expect(await page.locator("article.piece", { has: failed }).locator("h2").innerText()).toBe(first);
    } finally {
      await context.close();
    }
  });
});
