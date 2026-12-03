import { readFileSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Spec machine-paper (round 6, part 5): the Morning Paper in the machine look.
// Every host but 127.0.0.1 answers from the fixtures or is aborted.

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

const WEATHER = JSON.parse(readFileSync(new URL("../fixtures/open-meteo-london-2026-12-01.json", import.meta.url), "utf8"));
const NEWS = readFileSync(new URL("../fixtures/wikipedia-featured-2026-12-01.json", import.meta.url), "utf8");

async function open(width: number, height: number, reducedMotion: "reduce" | "no-preference" = "reduce"): Promise<Page> {
  const context = await browser!.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers: "block" });
  await context.route("**/*", async (route) => {
    const host = new URL(route.request().url()).hostname;
    if (host === "127.0.0.1") return route.continue();
    if (host === "api.open-meteo.com") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(WEATHER) });
    if (host === "api.wikimedia.org") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: NEWS });
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(app!.url);
  await page.getByTestId("machine-waiting").waitFor();
  return page;
}

const box = (page: Page, selector: string) => page.locator(selector).first().boundingBox();

describe("the Morning Paper in the machine look, on a laptop", () => {
  it("has the header, the title, a 400 px form, a 48 px gap, a sticky printer and one primary key", async () => {
    const page = await open(1920, 1080);
    try {
      expect(await page.locator(".tt-header .tt-brand").count()).toBe(1);
      expect(await page.locator('.tt-nav a[aria-current="page"]').textContent()).toBe("Morning Paper");
      expect(await page.getByText("More from Tickertape").count()).toBe(0);
      expect(await page.locator("footer.tt-footer [data-build-version]").count()).toBe(1);
      const title = await page.locator("h1").evaluate((el) => ({ font: getComputedStyle(el).fontFamily, size: getComputedStyle(el).fontSize, align: getComputedStyle(el).textAlign }));
      expect(title).toEqual({ font: expect.stringContaining("Tickertape Grenze"), size: "48px", align: "center" });
      const form = (await box(page, ".paper-form"))!;
      const machine = (await box(page, ".desk-machine"))!;
      expect(Math.round(form.width)).toBe(400);
      expect(Math.round(machine.x - (form.x + form.width))).toBe(48);
      expect(await page.locator(".desk-machine").evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
      const card = await page.locator(".paper-form").evaluate((el) => ({ radius: getComputedStyle(el).borderRadius, padding: getComputedStyle(el).padding, border: getComputedStyle(el).borderTopWidth }));
      expect(card).toEqual({ radius: "20px", padding: "24px", border: "0px" });
      const print = (await box(page, '[data-testid="print-button"] button'))!;
      expect(Math.round(print.height)).toBe(60);
      expect(Math.round(print.width)).toBe(400);
      expect(Math.round((await box(page, "#paper-place"))!.height)).toBe(40);
      expect(await page.locator(".tt-button, .tt-print").count()).toBeGreaterThan(1);
      // The printer stands empty, with the waiting line under it, 15 px.
      expect(await page.locator(".tt-paper canvas").count()).toBe(0);
      expect(await page.getByTestId("machine-waiting").evaluate((el) => getComputedStyle(el).fontSize)).toBe("15px");
      expect(await page.locator("html").getAttribute("data-look")).toBe("light");
    } finally {
      await page.context().close();
    }
  }, 60_000);

  it("turns dark with the Daily Haunt and names the title", async () => {
    const page = await open(1366, 768);
    try {
      await page.getByRole("switch", { name: "Daily Haunt" }).check();
      expect(await page.locator("html").getAttribute("data-look")).toBe("dark");
      expect(await page.locator("h1").textContent()).toBe("The Daily Haunt");
    } finally {
      await page.context().close();
    }
  }, 60_000);

  it("does not scroll by itself while printing, and the frame scrolls after the cut", async () => {
    const page = await open(1366, 768, "no-preference");
    try {
      await page.locator('[data-testid="print-button"] button').click();
      const seen: number[] = [];
      for (let i = 0; i < 40; i++) {
        seen.push(await page.evaluate(() => window.scrollY + document.querySelector(".machine-paper")!.scrollTop));
        await page.waitForTimeout(100);
        if ((await page.locator(".tt-press-lamp").first().textContent()) === "READY") break;
      }
      expect(new Set(seen).size).toBe(1);
      await page.waitForFunction(() => document.querySelector('[data-window="on"]') === null, undefined, { timeout: 15_000 });
      await page.waitForTimeout(1200);
      const frame = page.locator(".machine-paper");
      const scrolled = await frame.evaluate((el) => {
        el.scrollTo({ top: 200, behavior: "auto" });
        return { top: el.scrollTop, room: el.scrollHeight - el.clientHeight };
      });
      expect(scrolled.room).toBeGreaterThan(0);
      expect(scrolled.top).toBeGreaterThan(0);
    } finally {
      await page.context().close();
    }
  }, 90_000);
});

describe("the Morning Paper in the machine look, on a phone", () => {
  it("has one column, form first, no scrolling box, and Print fixed on a blurred strip", async () => {
    const page = await open(390, 844);
    try {
      const form = (await box(page, ".paper-form"))!;
      const machine = (await box(page, ".desk-machine"))!;
      expect(machine.y).toBeGreaterThan(form.y + form.height - 1);
      expect(await page.locator(".machine-paper").evaluate((el) => getComputedStyle(el).overflowY)).toBe("visible");
      const bar = await page.getByTestId("print-bar").evaluate((el) => ({ position: getComputedStyle(el).position, blur: getComputedStyle(el).backdropFilter }));
      expect(bar.position).toBe("fixed");
      expect(bar.blur).toContain("blur");
      expect(await page.locator(".tt-nav__site").isVisible()).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    } finally {
      await page.context().close();
    }
  }, 60_000);
});
