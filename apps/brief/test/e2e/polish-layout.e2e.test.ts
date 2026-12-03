import { readFileSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: polish-layout, Properties 4 and 7. The Daily Haunt's dark fills the window, and its switch reads as a switch.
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

async function open(width: number, height: number, reducedMotion: "reduce" | "no-preference" = "reduce"): Promise<Page> {
  const context = await browser!.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers: "block" });
  await context.route("**/*", async (route) => {
    const url = route.request().url();
    const host = new URL(url).hostname;
    if (host === "127.0.0.1") return route.continue();
    if (host === "api.open-meteo.com") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(WEATHER) });
    if (host === "api.wikimedia.org") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: NEWS });
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(app!.url);
  await page.getByRole("switch").waitFor();
  return page;
}

const channels = (css: string): [number, number, number] => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css);
  if (m === null) throw new Error(`Not a colour: ${css}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
};
const luminance = ([r, g, b]: [number, number, number]): number => {
  const f = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: [number, number, number], b: [number, number, number]): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const SIZES = [
  [1920, 1080],
  [1366, 768],
  [390, 844],
  [2560, 1080],
] as const;

describe("the Daily Haunt background", () => {
  for (const [w, h] of SIZES) {
    it(`${w} by ${h}: the dark reaches both edges and nothing scrolls sideways`, async () => {
      const page = await open(w, h);
      try {
        await page.getByRole("switch").check();
        await page.waitForSelector(".desk.haunt");
        const facts = await page.evaluate(() => ({
          html: getComputedStyle(document.documentElement).backgroundColor,
          body: getComputedStyle(document.body).backgroundColor,
          desk: getComputedStyle(document.querySelector(".desk")!).backgroundColor,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }));
        expect(facts.html).toBe(facts.desk);
        expect(facts.body).toBe(facts.desk);
        expect(facts.sideways).toBe(0);
        // Pixels at the left and right edges of the window, at the top and the middle, against the desk colour.
        const png = await page.screenshot({ type: "png" });
        const sample = await page.evaluate(
          async ({ data, points }) => {
            const img = new Image();
            img.src = `data:image/png;base64,${data}`;
            await img.decode();
            const c = document.createElement("canvas");
            c.width = img.width;
            c.height = img.height;
            const g = c.getContext("2d")!;
            g.drawImage(img, 0, 0);
            return points.map(([x, y]) => Array.from(g.getImageData(Math.min(x, img.width - 1), y, 1, 1).data.slice(0, 3)));
          },
          { data: png.toString("base64"), points: [[0, 2], [0, 500], [w - 1, 2], [w - 1, 500]] as [number, number][] },
        );
        const want = channels(facts.desk);
        for (const px of sample) for (let i = 0; i < 3; i++) expect(Math.abs(px[i]! - want[i]!)).toBeLessThanOrEqual(2);
      } finally {
        await page.context().close();
      }
    }, 60_000);
  }

  it("the everyday desk keeps its cream", async () => {
    const page = await open(1920, 1080);
    try {
      const colour = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
      expect(channels(colour)).toEqual([0xeb, 0xe4, 0xd2]);
    } finally {
      await page.context().close();
    }
  }, 60_000);
});

describe("the Daily Haunt switch", () => {
  it("is a big switch with ON and OFF words, contrast, a focus outline and a keyboard", async () => {
    const page = await open(1920, 1080);
    try {
      const sw = page.getByRole("switch");
      expect(await sw.getAttribute("type")).toBe("checkbox");
      const box = await sw.boundingBox();
      const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
      expect(box!.width).toBeGreaterThanOrEqual(7 * rem);
      expect(box!.height).toBeGreaterThanOrEqual(3.5 * rem);
      const state = () =>
        sw.evaluate((el) => {
          const track = getComputedStyle(el);
          return { words: getComputedStyle(el, "::before").content, track: track.backgroundColor, ink: track.color, checked: (el as HTMLInputElement).checked };
        });
      const off = await state();
      expect(off.words).toBe('"OFF"');
      expect(contrast(channels(off.ink), channels(off.track))).toBeGreaterThanOrEqual(4.5);
      // Space turns it on, Enter turns it off.
      await sw.focus();
      await page.keyboard.press("Space");
      const on = await state();
      expect(on.checked).toBe(true);
      expect(on.words).toBe('"ON"');
      expect(contrast(channels(on.ink), channels(on.track))).toBeGreaterThanOrEqual(4.5);
      const outline = await sw.evaluate((el) => ({ width: parseFloat(getComputedStyle(el).outlineWidth), style: getComputedStyle(el).outlineStyle }));
      expect(outline.style).not.toBe("none");
      expect(outline.width).toBeGreaterThanOrEqual(3);
      await page.keyboard.press("Enter");
      expect((await state()).checked).toBe(false);
    } finally {
      await page.context().close();
    }
  }, 60_000);

  it("does not animate under reduced motion, and does when motion is allowed", async () => {
    for (const [mode, expected] of [["reduce", "0s"], ["no-preference", "0.15s"]] as const) {
      const page = await open(1920, 1080, mode);
      try {
        const knob = await page.getByRole("switch").evaluate((el) => getComputedStyle(el, "::after").transitionDuration);
        expect(knob).toBe(expected);
      } finally {
        await page.context().close();
      }
    }
  }, 60_000);
});
