import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";
import { readableCanvases, outOfOrder, tabThrough, tabTo, tree, unnamed, visibleControls } from "./helpers/a11y";

// Feature: polish, Properties 1 to 6 for the playground, and 1, 3, 5, 9 for the gallery. Validates: Requirements 1.1 to 5.3, 7.5.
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

async function open(path: string, ready: string): Promise<Page> {
  const context = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce", viewport: { width: 1000, height: 800 } });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const page = await context.newPage();
  await page.goto(`${server.url}${path}`);
  await page.waitForSelector(ready, { timeout: 8000 });
  return page;
}

async function checkTab(page: Page): Promise<void> {
  const stops = await tabThrough(page);
  const indexes = stops.map((s) => s.index);
  expect(outOfOrder(stops), "stops go top to bottom, then left to right").toEqual([]);
  for (const wanted of await visibleControls(page)) expect(indexes, `a Control at ${wanted} is not reached by Tab`).toContain(wanted);
  expect(stops.filter((s) => s.tabindex !== null && s.tabindex > 0)).toEqual([]);
  expect(stops.filter((s) => !s.focusVisible).map((s) => `${s.tag} ${s.name}`)).toEqual([]);
  expect(await unnamed(page)).toEqual([]);
}

describe("keyboard and screen reader checks: the playground", () => {
  it("Property 1, 3, 5: Tab reaches every Control in page order, focus shows, every Control has a name", async () => {
    const page = await open("playground/", "[data-hello-paper] canvas");
    await checkTab(page);
    await page.context().close();
  }, 60_000);

  it("Property 2, 6: an example loads with the keyboard, the text copy follows it and the canvas is hidden", async () => {
    const page = await open("playground/", "[data-hello-paper] canvas");
    const before = await page.locator(".tt-reader-text").textContent();
    expect(before ?? "").not.toBe("");
    expect(await tree(page)).toContain((before ?? "").trim().slice(0, 12));
    expect(await tabTo(page, /^Load /)).toBe(true);
    const box = page.locator("[data-box]");
    const first = await box.inputValue();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect.poll(() => box.inputValue()).not.toBe(first);
    await expect.poll(() => page.locator(".tt-reader-text").textContent(), { timeout: 8000 }).not.toBe(before);
    expect(await readableCanvases(page)).toBe(0);

    // Space on the first Load button goes back to the first example and prints it.
    const second = await page.locator(".tt-reader-text").textContent();
    await page.getByRole("button", { name: /^Load / }).first().focus();
    await page.keyboard.press("Space");
    await expect.poll(() => box.inputValue()).toBe(first);
    await expect.poll(() => page.locator(".tt-reader-text").textContent(), { timeout: 8000 }).not.toBe(second);
    await page.context().close();
  }, 60_000);
});

describe("keyboard and screen reader checks: the gallery", () => {
  it("Property 9: Tab, focus and names on the gallery", async () => {
    const page = await open("gallery/", "canvas");
    await checkTab(page);
    await page.context().close();
  }, 60_000);
});
