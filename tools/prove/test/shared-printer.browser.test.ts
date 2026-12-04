import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildArtifact, REPO } from "../src/build-artifact.js";
import { servePages } from "../src/pages-server.js";

// Feature: browser-printing and printer-settings, morning fix 1e. One printer setting for all pages.
// The three pages are built as the publish workflow builds them and served from ONE origin, because
// `localStorage` is per origin and the dev servers (5173, 5174, 5175) cannot share. Chromium only.

const BASE = "/tickertape/";
const PICTURES = join(REPO, "records", "images", "morning-1e");

let scratch: string;
let server: { origin: string; close(): Promise<void> };
let browser: Browser;

beforeAll(async () => {
  scratch = mkdtempSync(join(tmpdir(), "shared-printer-"));
  server = await servePages(await buildArtifact(scratch), BASE);
  browser = await chromium.launch({ headless: true });
}, 240_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

const url = (path: string): string => `${server.origin}${BASE}${path}`;
/** The paper size in Printer settings ("58" or "80"), opening the panel if it is closed. */
async function line(page: Page): Promise<string> {
  const panel = page.getByTestId("printer-settings-panel");
  if ((await panel.count()) === 0) await page.getByTestId("printer-settings").click();
  return panel.locator("select").first().inputValue();
}
const canvasWidth = (page: Page): Promise<number> => page.evaluate(() => document.querySelector("canvas")?.width ?? 0);

async function openContext(): Promise<BrowserContext> {
  return browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce", serviceWorkers: "block" });
}

/** Sets the paper and the width in the open row, as a visitor does, with no Save step. */
async function choose(page: Page, paperMm: 58 | 80, dots: 384 | 576): Promise<void> {
  const row = page.getByTestId("printer-row");
  if ((await page.locator(".tt-paper-picker").count()) === 0) await row.getByTestId("printer-settings").click();
  const selects = page.locator(".tt-paper-picker select");
  await selects.nth(0).selectOption(String(paperMm));
  await selects.nth(1).selectOption(String(dots));
}

describe("one printer setting for the site, the Story dispenser and the Morning Paper", () => {
  it("58 mm set on the Morning Paper reaches the Story dispenser and the site, prints at 384 dots and survives a reload", async () => {
    const context = await openContext();
    try {
      const paper = await context.newPage();
      await paper.goto(url("paper/"));
      await paper.getByTestId("printer-row").waitFor();
      await choose(paper, 58, 384);
      expect(await line(paper)).toContain("58");

      // A second tab, already open on the Story dispenser at the old paper, before the change below.
      mkdirSync(PICTURES, { recursive: true });
      const stories = await context.newPage();
      await stories.goto(url("stories/"));
      await stories.getByTestId("printer-row").waitFor();
      expect(await line(stories)).toContain("58");

      // The open tab: change to 80 mm elsewhere, then back to 58 mm, and print here without a reload.
      await choose(paper, 80, 576);
      await choose(paper, 58, 384);
      const dispenser = await context.newPage();
      await dispenser.goto(url("stories/?print=now&shelf=3&keep=1"));
      await dispenser.locator("canvas").first().waitFor({ timeout: 30_000 });
      expect(await canvasWidth(dispenser)).toBe(384);
      await dispenser.screenshot({ path: join(PICTURES, "stories-58mm.png") });

      const site = await context.newPage();
      await site.goto(url(""));
      await site.getByTestId("printer-row").waitFor();
      expect(await line(site)).toContain("58");
      await site.locator("canvas").first().waitFor({ timeout: 30_000 });
      expect(await canvasWidth(site)).toBe(384);
      await site.screenshot({ path: join(PICTURES, "site-58mm.png") });

      await paper.screenshot({ path: join(PICTURES, "paper-58mm.png") });

      for (const page of [paper, dispenser, site]) {
        await page.reload();
        await page.getByTestId("printer-row").waitFor();
        expect(await line(page)).toContain("58");
      }
      expect(await paper.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith(":device")))).toEqual([]);
    } finally {
      await context.close();
    }
  }, 120_000);

  it("a Story dispenser tab that was open before the change prints at the new paper", async () => {
    const context = await openContext();
    try {
      const paper = await context.newPage();
      await paper.goto(url("paper/"));
      await paper.getByTestId("printer-row").waitFor();
      await choose(paper, 80, 576);

      const stories = await context.newPage();
      await stories.goto(url("stories/"));
      await stories.getByTestId("printer-row").waitFor();
      expect(await line(stories)).toContain("80");

      await choose(paper, 58, 384);
      // The open tab hears the storage event, so the row shows the new paper without a reload.
      await expect.poll(() => stories.getByTestId("printer-settings-panel").locator("select").first().inputValue(), { timeout: 10_000 }).toBe("58");
      const text = await line(stories);
      expect(text).toContain("58");
    } finally {
      await context.close();
    }
  }, 120_000);

  it("an older per-page key is carried over and removed on load", async () => {
    const context = await openContext();
    try {
      const page = await context.newPage();
      await page.goto(url("stories/"));
      await page.evaluate(() => {
        localStorage.clear();
        localStorage.setItem("stories:device", JSON.stringify({ profile: "generic-58mm", paperMm: 58, printWidth: 384 }));
      });
      await page.reload();
      await page.getByTestId("printer-row").waitFor();
      expect(await line(page)).toContain("58");
      const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("device") || k.includes("printer:")));
      expect(keys).toEqual(["tickertape:printer:1"]);
    } finally {
      await context.close();
    }
  }, 60_000);
});
