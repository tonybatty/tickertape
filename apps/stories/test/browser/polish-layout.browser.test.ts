import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: polish-layout, Properties 5 and 6. The Story dispenser is a designed scene at 1920 wide, and its empty Slot takes no room.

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

async function open(width: number, height: number): Promise<Page> {
  const { context } = await newGuardedContext(browser, { viewport: { width, height } });
  const page = await context.newPage();
  await page.goto(server.url);
  await page.getByRole("button", { name: "Print a 5 minute story" }).waitFor();
  return page;
}

const KEYS = ["Print a 1 minute story", "Print a 3 minute story", "Print a 5 minute story"];

describe("the Story dispenser at 1920 by 1080", () => {
  it("fills the screen as a scene: wide Machine, press, waiting slip, three shelf blocks, no sideways scroll", async () => {
    const page = await open(1920, 1080);
    const facts = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
      const blocks = Array.from(document.querySelectorAll(".shelf-block")).map((el) => el.getBoundingClientRect());
      return {
        machine: box(".machine")!.width,
        head: box(".page-head")!.width,
        dock: box(".dock")!.width,
        slip: box(".tt-status")!.width,
        slipText: document.querySelector(".tt-status")?.textContent ?? "",
        blocks: blocks.map((b) => ({ left: b.left, right: b.right, height: b.height })),
        sceneHidden: document.querySelector('[data-testid="shelf-scene"]')?.getAttribute("aria-hidden"),
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        pageScrolls: document.documentElement.scrollHeight - document.documentElement.clientHeight,
      };
    });
    expect(facts.machine).toBeGreaterThan(1200);
    expect(facts.head).toBeCloseTo(facts.machine, 0);
    expect(facts.dock).toBeCloseTo(facts.machine, 0);
    expect(facts.slip).toBeGreaterThanOrEqual(400);
    expect(facts.slipText).toContain("Pick a shelf");
    expect(facts.blocks).toHaveLength(3);
    // The blocks spread across the width, not bunched in the middle, and each is tall.
    expect(facts.blocks[2]!.right - facts.blocks[0]!.left).toBeGreaterThan(900);
    for (const b of facts.blocks) expect(b.height).toBeGreaterThan(150);
    expect(facts.sceneHidden).toBe("true");
    expect(facts.sideways).toBe(0);
    expect(facts.pageScrolls).toBe(0);
    for (const name of KEYS) {
      const box = await page.getByRole("button", { name }).boundingBox();
      expect(box!.y + box!.height).toBeLessThanOrEqual(1081);
    }
    await page.context().close();
  }, 60_000);

  it("the scene leaves when a story prints, and the cover still shows", async () => {
    const page = await open(1920, 1080);
    await page.getByRole("button", { name: "Print a 5 minute story" }).click();
    await page.locator('[data-testid="cover"]').waitFor();
    expect(await page.locator(".shelf-block").count()).toBe(0);
    await page.context().close();
  }, 60_000);
});

describe("laptop and phone", () => {
  for (const [name, width, height] of [["laptop", 1366, 768], ["phone", 390, 844]] as const) {
    it(`${name}: no sideways scroll, buttons are 44 px and in view`, async () => {
      const page = await open(width, height);
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sideways).toBe(0);
      for (const label of KEYS) {
        const box = await page.getByRole("button", { name: label }).boundingBox();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
      }
      const scene = await page.locator('[data-testid="shelf-scene"]').evaluate((el) => getComputedStyle(el).display);
      expect(scene).toBe(width >= 1600 ? "flex" : "none");
      await page.context().close();
    }, 60_000);
  }
});

describe("the empty black bar", () => {
  for (const [width, height] of [[1920, 1080], [390, 844]] as const) {
    it(`${width}: the Slot has no height when empty and shows when it has text`, async () => {
      const page = await open(width, height);
      const slot = page.locator(".dock .slot");
      const heightOf = () => slot.evaluate((el) => el.getBoundingClientRect().height);
      expect(await slot.evaluate((el) => el.childNodes.length)).toBe(0);
      expect(await heightOf()).toBe(0);
      await slot.evaluate((el) => (el.textContent = "Printing"));
      expect(await heightOf()).toBeGreaterThan(0);
      await slot.evaluate((el) => (el.textContent = ""));
      expect(await heightOf()).toBe(0);
      await page.context().close();
    }, 60_000);
  }
});
