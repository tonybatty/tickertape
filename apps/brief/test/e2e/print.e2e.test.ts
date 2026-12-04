import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Browser, BrowserContext, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadPaperStories } from "../../src/stories.js";
import { dateInZone } from "../../src/receipt/date.js";
import { pickStory } from "../../src/receipt/story.js";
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

const WEATHER = JSON.parse(readFileSync(new URL("../fixtures/open-meteo-london-2026-12-01.json", import.meta.url), "utf8"));

const NEWS = readFileSync(new URL("../fixtures/wikipedia-featured-2026-12-01.json", import.meta.url), "utf8");

interface Feeds {
  weather: boolean;
  news: boolean;
}

/** The fixture with its date set to the day asked for, so the test does not depend on today's date. */
function weatherFor(url: string): string {
  const date = new URL(url).searchParams.get("start_date") ?? "";
  return JSON.stringify({ ...WEATHER, daily: { ...WEATHER.daily, time: [date] } });
}

async function open(
  viewport: { width: number; height: number },
  feeds: Feeds,
): Promise<{ context: BrowserContext; page: Page; feedRequests: () => Record<string, number> }> {
  const context = await browser!.newContext({ viewport, reducedMotion: "reduce", serviceWorkers: "block" });
  const counts: Record<string, number> = Object.fromEntries(FEEDS.map((host) => [host, 0]));
  await context.route("**/*", async (route) => {
    const url = route.request().url();
    const host = new URL(url).hostname;
    if (host === "127.0.0.1") await route.continue();
    else if (host === "api.open-meteo.com" && feeds.weather && url.startsWith("https://api.open-meteo.com/v1/forecast")) {
      await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: weatherFor(url) });
    } else if (host === "api.wikimedia.org" && feeds.news && url.startsWith("https://api.wikimedia.org/feed/v1/")) {
      await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: NEWS });
    } else await route.abort();
  });
  const page = await context.newPage();
  page.on("request", (request) => {
    const host = new URL(request.url()).hostname;
    if (host in counts) counts[host]! += 1;
  });
  const openFetch = page.waitForRequest((r) => r.url().startsWith("https://api.open-meteo.com/"), { timeout: 20_000 });
  await page.goto(app!.url);
  await openFetch;
  // Let the answer to the fetch on open arrive and its preview draw.
  await page.waitForTimeout(300);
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
    it("prints with no weather when the feed is unreachable", async () => {
      const { context, page } = await open(viewport, { weather: false, news: false });
      try {
        await page.getByRole("button", { name: "Print paper" }).click();
        await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
        const text = await page.locator('[data-testid="screen-paper"] .tt-reader-text').innerText();
        expect(text).toContain("The Morning Paper");
        expect(text).not.toContain("Weather in");
        expect(text).not.toContain("Wikipedia");
      } finally {
        await context.close();
      }
    }, 60_000);

    it("shows the paper when Print is pressed (fix-print-shows-paper)", async () => {
      const { context, page } = await open(viewport, { weather: false, news: false });
      try {
        const paperTop = (): Promise<{ top: number; height: number }> =>
          page.locator('[data-testid="screen-paper"]').evaluate((el) => ({ top: el.getBoundingClientRect().top, height: window.innerHeight }));
        const before = await paperTop();
        // The printer is in the first screen before a print (print-controls spec, Requirement 4.1), on a phone too.
        expect(before.top + 48, "the paper starts inside the first screen").toBeLessThanOrEqual(before.height);
        await page.getByRole("button", { name: "Print paper" }).click();
        await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
        // Smooth scrolling is off here (reduced motion), so the page has already moved.
        const after = await paperTop();
        expect(after.top + 48, "the top of the paper is in the screen").toBeLessThanOrEqual(after.height);
        expect(after.top).toBeGreaterThanOrEqual(-1);
      } finally {
        await context.close();
      }
    }, 60_000);

    it("prints the Daily Haunt with the switch on and the Morning Paper with it off", async () => {
      // The Haunt changes the look only, so the story is the same with the switch on or off.
      const { context, page } = await open(viewport, { weather: true, news: true });
      try {
        const readText = async () => (await page.locator('[data-testid="screen-paper"] .tt-reader-text').innerText()).toLowerCase();
        // A second print starts from "done", so wait for the new paper's own title in the text copy.
        const printFor = async (title: string) => {
          await page.getByRole("button", { name: "Print paper" }).click();
          await page.waitForFunction(
            (t) => (document.querySelector('[data-testid="screen-paper"] .tt-reader-text')?.textContent ?? "").toLowerCase().includes(t),
            title,
            { timeout: 30_000 },
          );
          await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
        };
        const toggle = page.getByRole("switch", { name: /Daily Haunt/ });
        await toggle.check();
        await printFor("the daily haunt");
        let text = await readText();
        expect(text).toContain("the daily haunt");
        expect(text).toContain("the dark hours");
        await toggle.uncheck();
        await printFor("the morning paper");
        text = await readText();
        expect(text).toContain("the morning paper");
        expect(text).not.toContain("the dark hours");
      } finally {
        await context.close();
      }
    }, 60_000);

    it("opens the page, prints once and finds a receipt", async () => {
      const { context, page, feedRequests } = await open(viewport, { weather: true, news: true });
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
        // Every dot is a whole number of screen pixels across and the canvas is drawn pixelated.
        const sizes = await page.evaluate(() =>
          Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-testid="screen-paper"] canvas')).map((c) => ({
            cssWidth: c.getBoundingClientRect().width,
            dots: c.width,
            ratio: window.devicePixelRatio,
            vw: window.innerWidth,
            rendering: getComputedStyle(c).imageRendering,
          })),
        );
        expect(sizes.length).toBeGreaterThan(0);
        for (const s of sizes) {
          const pixelsPerDot = (s.cssWidth * s.ratio) / s.dots;
          if (s.rendering === "pixelated") {
            expect(Math.abs(pixelsPerDot - Math.round(pixelsPerDot)), `${pixelsPerDot} screen pixels per dot`).toBeLessThan(0.01);
            expect(Math.round(pixelsPerDot)).toBeGreaterThanOrEqual(1);
          } else {
            // A receipt shrunk to its column (downward-feed spec, Requirement 3.1) is smoothed, so its dots are not whole pixels.
            expect(pixelsPerDot).toBeLessThan(1);
            expect(s.cssWidth).toBeLessThanOrEqual(s.vw);
          }
        }
        // The whole paper is on the screen, not only the rows of the first chunk: a full paper with a
        // sudoku is far longer than 1000 dots.
        const rows = await page.evaluate(() =>
          Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-testid="screen-paper"] canvas')).reduce((sum, c) => sum + c.height, 0),
        );
        expect(rows).toBeGreaterThan(1000);
        const text = await page.locator('[data-testid="screen-paper"] .tt-reader-text').innerText();
        expect(/The Morning Paper|The Daily Haunt/.test(text)).toBe(true);

        // Exactly one more weather request after the click than before it.
        expect(feedRequests()["api.open-meteo.com"]).toBe(before["api.open-meteo.com"]! + 1);
        expect(before["api.open-meteo.com"]).toBeGreaterThanOrEqual(1);
        expect(text).toContain("Weather in London");
        expect(text).toContain("Open-Meteo");
        expect(feedRequests()["api.wikimedia.org"]).toBe(before["api.wikimedia.org"]! + 1);
        expect(before["api.wikimedia.org"]).toBeGreaterThanOrEqual(1);
        // The reader text keeps the paper's line breaks, so compare with the spaces squeezed out.
        const flat = text.replace(/\s+/g, "");
        expect(flat).toContain("BritishactorSirMichaelCaine");
        expect(text).toContain("Wikipedia");
        expect(flat).toContain("Headlinesareshortened");
        expect(flat.toLowerCase()).toContain("sudoku");
        expect(flat).toContain("Yesterday'sanswer");
        // The real library: the page's own choice for today in London (this is not a release build).
        const library = loadPaperStories((load) => load({ release: false }));
        const story = pickStory(dateInZone(Date.now(), "Europe/London"), library);
        expect(story).not.toBeNull();
        expect(flat).toContain(story!.title.replace(/\s+/g, ""));
        if (name === "laptop") {
          // Task 22: a picture of the paper with the sudoku, to look at. apps/brief/out/ is git-ignored.
          await page.locator('[data-testid="screen-paper"]').screenshot({ path: fileURLToPath(new URL("../../out/screen-paper.png", import.meta.url)) });
        }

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
        expect(names).toContain("paper.weather");
      } finally {
        await context.close();
      }
    }, 60_000);
  });
}
