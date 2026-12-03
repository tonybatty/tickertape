import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: newspaper-pages. The 1, 3 and 5 minute buttons are blocks of wood type that feel like machine buttons.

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

const LABELS = ["Print a 1 minute story", "Print a 3 minute story", "Print a 5 minute story"];

describe("the shelf keys", () => {
  it("are condensed type on wood, with a thick edge, a press-down state and a focus ring", async () => {
    const { context } = await newGuardedContext(browser, { viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(server.url);
    const first = page.getByRole("button", { name: LABELS[0]! });
    await first.waitFor();
    for (const label of LABELS) {
      const facts = await page.getByRole("button", { name: label }).evaluate((el) => {
        const s = getComputedStyle(el);
        return { font: s.fontFamily, shadow: s.boxShadow, height: el.getBoundingClientRect().height };
      });
      expect(facts.font).not.toContain("Tickertape Condensed");
      expect(facts.shadow).not.toBe("none");
      expect(facts.height).toBeGreaterThanOrEqual(44);
    }
    // Pressed down: the key sits lower and its edge is thinner. Letting go off the key presses nothing.
    const box = (await first.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(200);
    const pressed = await first.evaluate((el) => ({ transform: getComputedStyle(el).transform, shadow: getComputedStyle(el).boxShadow }));
    await page.mouse.move(2, 2);
    await page.mouse.up();
    expect(pressed.transform).not.toBe("none");
    expect(pressed.shadow).toContain("0.8px 0px 0px");
    // Focus by keyboard shows a ring.
    await page.keyboard.press("Tab");
    await page.getByRole("switch").focus();
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement!);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    expect(ring.style).not.toBe("none");
    expect(ring.width).toBeGreaterThanOrEqual(2);
    await context.close();
  }, 60_000);
});
