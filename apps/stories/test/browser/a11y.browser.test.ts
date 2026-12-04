import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";
import { readableCanvases, outOfOrder, tabThrough, tabTo, tree, unnamed, visibleControls } from "../helpers/a11y.js";

// Feature: polish, Properties 1 to 6 for the Story dispenser. Validates: Requirements 1.1 to 5.3.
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

async function open(): Promise<Page> {
  const { context } = await newGuardedContext(browser, { viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(server.url);
  await page.getByRole("button", { name: "Choose a 5 minute story" }).waitFor();
  return page;
}

const switchState = (page: Page) => page.getByRole("switch", { name: "Dark tales" }).getAttribute("aria-checked");

describe("keyboard and screen reader checks: the Story dispenser", () => {
  it("Property 1, 3, 5: Tab reaches every Control in page order, focus shows, every Control has a name", async () => {
    const page = await open();
    const stops = await tabThrough(page);
    const indexes = stops.map((s) => s.index);
    expect(outOfOrder(stops), "stops go top to bottom, then left to right").toEqual([]);
    // The header comes first: the name, then the links, all on one top edge (machine-stories 14).
    expect(stops.slice(0, 3).map((s) => s.name)).toEqual(["Tickertape", "Story dispenser", "Morning Paper"]);
    expect(new Set(stops.slice(0, 3).map((s) => s.top)).size).toBe(1);
    for (const wanted of await visibleControls(page)) expect(indexes, `a Control at ${wanted} is not reached by Tab`).toContain(wanted);
    expect(stops.filter((s) => s.tabindex !== null && s.tabindex > 0)).toEqual([]);
    expect(stops.filter((s) => !s.focusVisible).map((s) => s.name)).toEqual([]);
    expect(stops.map((s) => s.name)).toContain("Dark tales");
    expect(await unnamed(page)).toEqual([]);

    // The paper pickers open from Change in the status row (printer-settings spec, Requirement 2.2). Enter opens them, then Tab reaches and names them.
    expect(await tabTo(page, "Change")).toBe(true);
    await page.keyboard.press("Enter");
    const opened = await tabThrough(page);
    expect(opened.some((s) => s.tag === "select")).toBe(true);
    expect(opened.filter((s) => !s.focusVisible).map((s) => s.name)).toEqual([]);
    expect(await unnamed(page)).toEqual([]);
    await page.context().close();
  }, 60_000);

  it("Property 4, 3: the Dark tales switch says on or off, flips with Space and Enter, and its focus shows when off", async () => {
    const page = await open();
    expect(await tabTo(page, /^Dark tales/)).toBe(true);
    const before = await switchState(page);
    expect(["true", "false"]).toContain(before);
    await page.keyboard.press("Space");
    const afterSpace = await switchState(page);
    expect(afterSpace).not.toBe(before);
    await page.keyboard.press("Enter");
    expect(await switchState(page)).toBe(before);
    await page.keyboard.press("Space");
    const stops = await tabThrough(page);
    expect(stops.filter((s) => !s.focusVisible).map((s) => s.name)).toEqual([]);
    expect(await tree(page)).toMatch(/switch "Dark tales"/);
    expect(await unnamed(page)).toEqual([]);
    await page.context().close();
  }, 60_000);

  it("Property 2, 6, 5.3: Enter and Space print a real story, the text copy is read, hidden from the canvas, and changes with the receipt", async () => {
    const page = await open();
    try {
      expect(await tabTo(page, "Print story")).toBe(true);
      await page.keyboard.press("Enter");
      await page.getByText("Your story is ready to read.").waitFor({ timeout: 20_000 });
      const first = await page.locator(".tt-reader-text").innerText();
      expect(first.length).toBeGreaterThan(40);
      expect(await tree(page)).toContain(first.split("\n")[0]!.trim().slice(0, 20));
      expect(await readableCanvases(page)).toBe(0);
      expect(await unnamed(page)).toEqual([]);

      // Space on the same shelf prints again. The story is chosen at random, so a few presses show a different text copy.
      let changed = false;
      for (let i = 0; i < 6 && !changed; i += 1) {
        await page.getByRole("button", { name: "Print story" }).focus();
        await page.keyboard.press("Space");
        await page.getByText("Your story is ready to read.").waitFor({ timeout: 20_000 });
        await page.waitForTimeout(400);
        changed = (await page.locator(".tt-reader-text").innerText()) !== first;
        expect(await page.locator('[data-testid="offer"]').count()).toBe(0);
      }
      expect(changed, "the text copy never changed with the receipt").toBe(true);
    } finally {
      await page.context().close();
    }
  }, 120_000);
});
