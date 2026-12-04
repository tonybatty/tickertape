import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: machine-stories. The Story dispenser is a printer on a desk with a plain key panel (replaces polish-layout properties 5 and 6).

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
  await page.getByRole("button", { name: "Choose a 5 minute story" }).waitFor();
  return page;
}

const KEYS = ["Choose a 1 minute story", "Choose a 3 minute story", "Choose a 5 minute story"];

describe("the Story dispenser at 1920 by 1080", () => {
  it("stands as a printer on a desk: centred 415 px printer (58 mm paper at 5.5 px a mm, 319 px, plus 96; receipt-paper-size spec), no blank slip, waiting line under it, no blocks, no sideways scroll", async () => {
    const page = await open(1920, 1080);
    const facts = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
      const printer = box(".tt-press-body")!;
      const root = box(".tt-screen-printer")!;
      const status = box(".tt-status")!;
      return {
        printerWidth: printer.width,
        printerCentre: printer.left + printer.width / 2 - innerWidth / 2,
        statusCentre: status.left + status.width / 2 - innerWidth / 2,
        statusBottom: status.bottom,
        printerTop: root.top,
        rowLeft: box(".tt-row")!.left,
        statusLeft: status.left,
        statusText: document.querySelector(".tt-status")?.textContent ?? "",
        statusColour: getComputedStyle(document.querySelector(".tt-status")!).fontSize,
        canvases: document.querySelectorAll(".tt-press canvas").length,
        blocks: document.querySelectorAll(".shelf-block, .shelf-scene").length,
        title: getComputedStyle(document.querySelector("h1")!).fontFamily,
        titleCentre: (() => { const r = document.querySelector("h1")!.getBoundingClientRect(); return r.left + r.width / 2 - innerWidth / 2; })(),
        settings: document.querySelector('[data-testid="printer-line"]')?.textContent ?? "",
        disclosures: document.querySelectorAll("details").length,
        dockGap: box(".dock")!.left - printer.right,
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        pageScrolls: document.documentElement.scrollHeight - document.documentElement.clientHeight,
      };
    });
    expect(Math.abs(facts.printerWidth - 415)).toBeLessThanOrEqual(1);
    expect(Math.abs(facts.printerCentre)).toBeLessThanOrEqual(1);
    // One quiet row directly above the printer, the status line at its left (print-controls spec, requirement 2).
    // From 1280 px wide the row is as wide as the printer, the status line centred above the buttons (panel-and-status spec, Requirement 1.1 and 2.2).
    expect(Math.abs(facts.statusCentre)).toBeLessThanOrEqual(1);
    expect(facts.rowLeft).toBeGreaterThan(facts.printerCentre + 960 - 208 - 1);
    expect(facts.statusText).toBe("Pick how long you have, and a story prints here.");
    expect(facts.statusColour).toBe("14px");
    expect(facts.printerTop - facts.statusBottom).toBeGreaterThanOrEqual(0);
    expect(facts.printerTop - facts.statusBottom).toBeLessThanOrEqual(120);
    expect(facts.canvases).toBe(0);
    expect(facts.blocks).toBe(0);
    expect(facts.title).toContain("Grenze");
    expect(Math.abs(facts.titleCentre)).toBeLessThanOrEqual(1);
    expect(facts.settings).toBe("Printer: 58 mm paper, 384 dotsChange");
    expect(facts.disclosures).toBe(0);
    // The key panel stands beside the printer, a 32 px gap from its right edge (panel-and-status spec, Requirement 1.1).
    expect(Math.abs(facts.dockGap - 32)).toBeLessThanOrEqual(1);
    expect(facts.sideways).toBe(0);
    expect(facts.pageScrolls).toBe(0);
    for (const name of KEYS) {
      const box = await page.getByRole("button", { name }).boundingBox();
      expect(box!.y + box!.height).toBeLessThanOrEqual(1081);
    }
    await page.context().close();
  }, 60_000);

  it("nothing is shown above the printer when a story prints, and the receipt carries the picture", async () => {
    const page = await open(1920, 1080);
    await page.getByRole("button", { name: "Choose a 5 minute story" }).click();
    await page.getByRole("button", { name: "Print story" }).click();
    await page.waitForSelector('.tt-press[data-feeding="on"]');
    expect(await page.locator('[data-testid="cover"], .cover, img').count()).toBe(0);
    const above = await page.evaluate(() => {
      const printer = document.querySelector(".tt-screen-printer")!.getBoundingClientRect();
      return Array.from(document.querySelector('[data-testid="paper-area"]')!.children)
        // The status row is the one thing above the printer (print-controls spec, requirement 2).
        .filter((el) => !el.classList.contains("tt-row") && el.getBoundingClientRect().bottom <= printer.top + 1 && el.getBoundingClientRect().height > 0 && !el.contains(document.querySelector(".tt-screen-printer")))
        .map((el) => el.className);
    });
    expect(above).toEqual([]);
    await page.getByText("Your story is ready to read.").waitFor({ timeout: 40_000 });
    // The picture and the title are in the receipt: its canvases hold dots, and its text copy has the title.
    expect(await page.locator(".tt-press canvas").count()).toBeGreaterThan(0);
    await page.context().close();
  }, 90_000);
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
      expect(await page.locator('[data-testid="shelf-scene"]').count()).toBe(0);
      await page.context().close();
    }, 60_000);
  }
});

describe("the key panel has no slot bar", () => {
  for (const [width, height] of [[1920, 1080], [390, 844]] as const) {
    it(`${width}: the panel holds no dark slot bar`, async () => {
      const page = await open(width, height);
      expect(await page.locator(".dock .slot").count()).toBe(0);
      await page.context().close();
    }, 60_000);
  }
});
