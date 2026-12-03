import { readFileSync } from "node:fs";
import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: design-pass-paper, Properties 1 to 3: nothing overflows sideways, Print is in view, the paper is whole.
// Spec fix-centre-paper, Property 4: the receipt is centred on the on-screen paper.
// The weather and news answers are the fixtures. Every other host is blocked.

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

// A phone has two device pixels to each CSS pixel, so its screen printer draws each dot at 1 device pixel.
const SIZES = [
  { name: "laptop", viewport: { width: 1366, height: 768 }, scale: 1 },
  { name: "phone", viewport: { width: 390, height: 844 }, scale: 2 },
] as const;

type Moment = { pageWidth: number; width: number; cut: string[]; paperScroll: number; paperClient: number; printInView: boolean; printPosition: string; gaps: [number, number] | null };

// One browser visit per size, measured at first load and after Print. The three properties read the same measures.
const measured = new Map<string, Record<"first" | "printed", Moment>>();

beforeAll(async () => {
  for (const size of SIZES) {
    const context = await browser!.newContext({ viewport: size.viewport, deviceScaleFactor: size.scale, reducedMotion: "reduce", serviceWorkers: "block" });
    try {
      await context.route("**/*", async (route) => {
        const url = route.request().url();
        const cors = { "access-control-allow-origin": "*" };
        if (new URL(url).hostname === "127.0.0.1") await route.continue();
        else if (url.startsWith("https://api.open-meteo.com/v1/forecast")) {
          const date = new URL(url).searchParams.get("start_date") ?? "";
          const body = JSON.stringify({ ...WEATHER, daily: { ...WEATHER.daily, time: [date] } });
          await route.fulfill({ status: 200, contentType: "application/json", headers: cors, body });
        } else if (url.startsWith("https://api.wikimedia.org/feed/v1/")) {
          await route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: NEWS });
        } else await route.abort();
      });
      const page = await context.newPage();
      await page.goto(app!.url);
      // The press waits with no paper until Print is pressed (press-feeding), so the waiting line is the sign the page is ready.
      await page.waitForSelector('[data-testid="machine-waiting"]', { timeout: 20_000 });
      const measure = (): Promise<Moment> =>
        page.evaluate(() => {
          const width = window.innerWidth;
          const cut = [...document.querySelectorAll("input, select, button, textarea")]
            .filter((el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > width + 0.5)
            .map((el) => el.tagName + ":" + (el.textContent ?? "").slice(0, 20));
          const paper = document.querySelector<HTMLElement>('[data-testid="screen-paper"]')!;
          const print = document.querySelector<HTMLElement>('[data-testid="print-button"] button')!.getBoundingClientRect();
          return {
            pageWidth: document.documentElement.scrollWidth,
            width,
            cut,
            paperScroll: paper.scrollWidth,
            paperClient: paper.clientWidth,
            printInView: print.top >= 0 && print.bottom <= window.innerHeight && print.left >= 0 && print.right <= width,
            printPosition: getComputedStyle(document.querySelector<HTMLElement>('[data-testid="print-bar"]')!).position,
            gaps: (() => {
              const sheet = paper.querySelector<HTMLElement>(".tt-paper");
              const canvas = sheet?.querySelector("canvas");
              if (sheet === null || sheet === undefined || canvas === null || canvas === undefined) return null;
              const s = sheet.getBoundingClientRect();
              const c = canvas.getBoundingClientRect();
              return [c.left - s.left, s.right - c.right] as [number, number];
            })(),
          };
        });
      const first = await measure();
      await page.getByRole("button", { name: "Print paper" }).click();
      await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
      // The cut moves the paper up to 2 px sideways for 900 ms, so measure after it (machine-paper, Requirement 12).
      await page.waitForFunction(() => document.querySelector('[data-feeding="on"]') === null && document.querySelector('[data-cut="on"]') === null, undefined, { timeout: 10_000 });
      await page.waitForTimeout(1000);
      measured.set(size.name, { first, printed: await measure() });
    } finally {
      await context.close();
    }
  }
}, 180_000);

const MOMENTS = ["first", "printed"] as const;

for (const size of SIZES) {
  describe(`The layout on a ${size.name}`, () => {
    it("Property 1: Nothing overflows sideways", () => {
      for (const moment of MOMENTS) {
        const m = measured.get(size.name)![moment];
        expect(m.pageWidth, `${size.name} ${moment}: page scroll width`).toBeLessThanOrEqual(m.width);
        expect(m.cut, `${size.name} ${moment}: controls past the edge`).toEqual([]);
      }
    });

    it("Property 2: Print is in view", () => {
      for (const moment of MOMENTS) {
        const m = measured.get(size.name)![moment];
        expect(m.printInView, `${size.name} ${moment}: Print in view`).toBe(true);
        if (size.name === "phone") expect(m.printPosition).toBe("fixed");
      }
    });

    it("Property 3: The paper is whole", () => {
      for (const moment of MOMENTS) {
        const m = measured.get(size.name)![moment];
        expect(m.paperScroll, `${size.name} ${moment}: the paper is cut`).toBeLessThanOrEqual(m.paperClient);
      }
    });

    it("Property 4: The receipt is centred on the paper (fix-centre-paper)", () => {
      const gaps = measured.get(size.name)!.printed.gaps;
      expect(gaps, `${size.name}: no canvas on the paper`).not.toBeNull();
      const [left, right] = gaps!;
      expect(Math.abs(left - right), `${size.name}: left ${left}, right ${right}`).toBeLessThanOrEqual(1);
    });
  });
}
