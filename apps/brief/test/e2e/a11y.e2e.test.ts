import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readableCanvases, tabThrough, tabTo, tree, unnamed, visibleControls } from "./a11y.js";
import { launchChromium, startApp } from "./harness.js";

// Feature: polish, Properties 1 to 6 for the Morning Paper. Validates: Requirements 1.1 to 5.3.
// Every host but 127.0.0.1 is blocked, so the paper prints with no weather and no news.
let app: { url: string; stop(): Promise<void> } | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  app = await startApp();
  browser = await launchChromium();
}, 120_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await app?.stop().catch(() => undefined);
});

async function open(): Promise<Page> {
  const context = await browser!.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const page = await context.newPage();
  await page.goto(app!.url);
  await page.getByRole("button", { name: "Print paper" }).waitFor();
  await page.waitForTimeout(300);
  return page;
}

const haunt = (page: Page) => page.getByRole("switch", { name: /Daily Haunt/ });

describe("keyboard and screen reader checks: the Morning Paper", () => {
  it("Property 1, 3, 5: Tab reaches every Control in page order, focus shows, every Control has a name", async () => {
    const page = await open();
    const stops = await tabThrough(page);
    const indexes = stops.map((s) => s.index);
    expect(indexes, "stops are in page order").toEqual([...indexes].sort((a, b) => a - b));
    for (const wanted of await visibleControls(page)) expect(indexes, `a Control at ${wanted} is not reached by Tab`).toContain(wanted);
    expect(stops.filter((s) => s.tabindex !== null && s.tabindex > 0)).toEqual([]);
    expect(stops.filter((s) => !s.focusVisible).map((s) => s.name)).toEqual([]);
    expect(await unnamed(page)).toEqual([]);
    await page.context().close();
  }, 60_000);

  it("Property 4, 3: the Daily Haunt switch says on or off and flips with Space, with focus showing in both states", async () => {
    const page = await open();
    expect(await tabTo(page, /Daily Haunt/)).toBe(true);
    const before = await haunt(page).getAttribute("aria-checked");
    expect(["true", "false"]).toContain(before);
    await page.keyboard.press("Space");
    const after = await haunt(page).getAttribute("aria-checked");
    expect(after).not.toBe(before);
    expect(await tree(page)).toMatch(after === "true" ? /switch "Daily Haunt[^"]*" \[checked\]/ : /switch "Daily Haunt[^"]*"(?! \[checked\])/);
    const stops = await tabThrough(page);
    expect(stops.filter((s) => !s.focusVisible).map((s) => s.name)).toEqual([]);
    expect(await tabTo(page, /Daily Haunt/)).toBe(true);
    await page.keyboard.press("Space");
    expect(await haunt(page).getAttribute("aria-checked")).toBe(before);
    await page.context().close();
  }, 60_000);

  it("Property 2, 6: Enter prints with the keyboard alone, the text copy is read and the canvas is hidden", async () => {
    const page = await open();
    expect(await tabTo(page, "Print paper")).toBe(true);
    await page.keyboard.press("Enter");
    await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
    const text = await page.locator(".tt-reader-text").innerText();
    expect(text).toContain("The Morning Paper");
    expect(await tree(page)).toContain("The Morning Paper");
    expect(await readableCanvases(page)).toBe(0);
    expect(await unnamed(page)).toEqual([]);
    await page.context().close();
  }, 90_000);
});
