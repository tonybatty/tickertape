import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { measureLayout } from "../../scripts/measure.js";
import { SIZES, type SizeName } from "../../scripts/shot-name.js";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: design-pass-stories, Property 2: The page fits at both sizes.
// Validates: Requirements 4.1, 4.2, 4.3, 3.3, 3.4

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

async function open(size: SizeName | { width: number; height: number }): Promise<{ page: Page; blocked: string[] }> {
  const viewport = typeof size === "string" ? SIZES[size] : size;
  const { context, blocked } = await newGuardedContext(browser, { viewport });
  const page = await context.newPage();
  await page.goto(server.url);
  return { page, blocked };
}

const FIVE = "Choose a 5 minute story";

/** The cut moves the paper up to 2 px sideways for 900 ms, so the paper is measured after it (machine-stories 13). */
const cutFinished = (page: Page) =>
  page.waitForFunction(() => {
    const press = document.querySelector(".tt-press");
    return press !== null && press.getAttribute("data-cut") !== "on" && press.getAttribute("data-feeding") === null;
  });

describe("the Story dispenser layout (design pass)", () => {
  it("laptop: the machine keeps its wide column, wider than a phone's (fix-keep-wide)", async () => {
    const { page } = await open("laptop");
    await page.getByRole("button", { name: FIVE }).waitFor();
    const width = await page.locator(".machine").evaluate((el) => el.getBoundingClientRect().width);
    expect(width).toBeGreaterThanOrEqual(640);
    await page.context().close();
  }, 60_000);

  for (const size of ["laptop", "phone"] as const) {
    it(`${size}: first load fits, buttons are 44 px, Dock clears the heading (Requirements 4.1, 4.2, 4.3, 4.5)`, async () => {
      const { page, blocked } = await open(size);
      await page.getByRole("button", { name: FIVE }).waitFor();
      const facts = await measureLayout(page);
      expect(facts.sidewaysOverflow).toBe(0);
      expect(facts.smallestButton!.width).toBeGreaterThanOrEqual(44);
      expect(facts.smallestButton!.height).toBeGreaterThanOrEqual(44);
      expect(facts.dock!.top).toBeGreaterThanOrEqual(facts.headBottom);
      expect(facts.dock!.bottom).toBeLessThanOrEqual(facts.windowHeight + 1);
      // The three shelf buttons are in view with no scrolling.
      for (const label of ["Choose a 1 minute story", "Choose a 3 minute story", FIVE]) {
        const box = await page.getByRole("button", { name: label }).boundingBox();
        expect(box!.y + box!.height).toBeLessThanOrEqual(facts.windowHeight + 1);
      }
      expect(blocked).toEqual([]);
      await page.context().close();
    }, 60_000);

    it(`${size}: after printing, nothing is wider than the window and the paper is whole (Requirements 4.1, 3.3)`, async () => {
      const { page } = await open(size);
      await page.getByRole("button", { name: FIVE }).click();
      await page.getByRole("button", { name: "Print story" }).click();
      await page.getByText("Your story is ready to read.").waitFor({ timeout: 30_000 });
      await cutFinished(page);
      const facts = await measureLayout(page);
      expect(facts.sidewaysOverflow).toBe(0);
      const paper = await page.evaluate(() => {
        const canvases = Array.from(document.querySelectorAll('[data-testid="receipt"] canvas')).map((c) => c.getBoundingClientRect());
        return { left: Math.min(...canvases.map((r) => r.left)), right: Math.max(...canvases.map((r) => r.right)), width: innerWidth };
      });
      expect(paper.left).toBeGreaterThanOrEqual(0);
      expect(paper.right).toBeLessThanOrEqual(paper.width);
      // The paper sits in the middle of the Machine, within 2 px (Requirement 3.4).
      expect(Math.abs(paper.left - (paper.width - paper.right))).toBeLessThanOrEqual(2);
      await page.context().close();
    }, 60_000);
  }

  // A reviewer's Can wait item (80 mm paper not tested), proven on screen by tools/prove: at 576 dots and 1 pixel per
  // dot the paper was 576 px wide in a 390 px window, so the page scrolled sideways and the story was cut off.
  it("phone: 80 mm paper at 576 dots fits the window after printing (Requirements 4.1, 3.3)", async () => {
    const { page } = await open("phone");
    await page.getByRole("button", { name: "Change" }).click();
    await page.locator("select").nth(0).selectOption("80");
    await page.locator("select").nth(1).selectOption("576");
    await page.getByRole("button", { name: FIVE }).click();
    await page.getByRole("button", { name: "Print story" }).click();
    await page.getByText("Your story is ready to read.").waitFor({ timeout: 30_000 });
    await cutFinished(page);
    expect((await measureLayout(page)).sidewaysOverflow).toBe(0);
    const paper = await page.evaluate(() => {
      const canvases = Array.from(document.querySelectorAll('[data-testid="receipt"] canvas')).map((c) => c.getBoundingClientRect());
      return { left: Math.min(...canvases.map((r) => r.left)), right: Math.max(...canvases.map((r) => r.right)), width: innerWidth, shapes: Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-testid="receipt"] canvas')).map((c) => {
        const r = c.getBoundingClientRect();
        return Math.abs(r.height / r.width - c.height / c.width);
      }) };
    });
    expect(paper.left).toBeGreaterThanOrEqual(0);
    expect(paper.right).toBeLessThanOrEqual(paper.width);
    // Shrunk, not squashed: each canvas keeps the shape of its dots.
    for (const gap of paper.shapes) expect(gap).toBeLessThan(0.01);
    await page.context().close();
  }, 60_000);

  it("a 360 px phone has no sideways scroll after printing (Requirement 4.1)", async () => {
    const { page } = await open({ width: 360, height: 780 });
    await page.getByRole("button", { name: FIVE }).click();
    await page.getByRole("button", { name: "Print story" }).click();
    await page.getByText("Your story is ready to read.").waitFor({ timeout: 30_000 });
    expect((await measureLayout(page)).sidewaysOverflow).toBe(0);
    await page.context().close();
  }, 60_000);
});
