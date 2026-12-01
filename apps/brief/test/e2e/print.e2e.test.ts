import type { Browser, BrowserContext, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// The Browser_Test: build the app, serve it on 127.0.0.1, open it in headless Chromium, press Print once
// and find a receipt on the screen printer. Every host but 127.0.0.1 is blocked.

const FEEDS = ["api.open-meteo.com", "api.wikimedia.org"];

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

async function open(viewport: { width: number; height: number }): Promise<{ context: BrowserContext; page: Page; feedRequests: () => Record<string, number> }> {
  const context = await browser!.newContext({ viewport, reducedMotion: "reduce", serviceWorkers: "block" });
  const counts: Record<string, number> = Object.fromEntries(FEEDS.map((host) => [host, 0]));
  await context.route("**/*", async (route) => {
    const host = new URL(route.request().url()).hostname;
    if (host === "127.0.0.1") await route.continue();
    else await route.abort();
  });
  const page = await context.newPage();
  page.on("request", (request) => {
    const host = new URL(request.url()).hostname;
    if (host in counts) counts[host]! += 1;
  });
  await page.goto(app!.url);
  return { context, page, feedRequests: () => ({ ...counts }) };
}

const inViewport = async (page: Page, selector: string): Promise<boolean> =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
  });

for (const [name, viewport] of [
  ["laptop", { width: 1280, height: 800 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  describe(`Browser_Test on a ${name}`, () => {
    it("opens the page, prints once and finds a receipt", async () => {
      const { context, page, feedRequests } = await open(viewport);
      try {
        const paper = page.locator('[data-testid="screen-paper"]');
        await paper.waitFor();
        expect(await paper.getAttribute("data-slip")).not.toBe("done");
        const before = feedRequests();
        const button = page.getByRole("button", { name: "Print paper" });
        await button.waitFor();
        expect(await inViewport(page, '[data-testid="print-button"] button')).toBe(true);

        await button.click();
        await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });

        const inked = await page.evaluate(() => {
          const canvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-testid="screen-paper"] canvas'));
          return canvases.some((c) => {
            const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
            for (let i = 0; i < data.length; i += 4) if (data[i]! < 128 && data[i + 3]! > 0) return true;
            return false;
          });
        });
        expect(inked).toBe(true);
        const text = await page.locator('[data-testid="screen-paper"] .tt-reader-text').innerText();
        expect(/The Morning Paper|The Daily Haunt/.test(text)).toBe(true);

        // No feed is fetched in slice 1, so both counts stay as they were.
        expect(feedRequests()).toEqual(before);

        if (name === "phone") {
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          expect(await inViewport(page, '[data-testid="print-button"] button')).toBe(true);
        }

        const names = await page.evaluate(async () => {
          const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? "");
          const caches = "caches" in window ? await window.caches.keys() : [];
          return [...keys, ...caches];
        });
        for (const key of names) expect(key.startsWith("paper"), key).toBe(true);
      } finally {
        await context.close();
      }
    }, 60_000);
  });
}
