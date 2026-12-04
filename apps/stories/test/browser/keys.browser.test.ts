import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: length-choice. The 1, 3 and 5 minute lengths are one flat radio group in the key panel; only Print story prints.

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

const LABELS = ["1 minute", "3 minutes", "5 minutes"];
const IDLE = "Pick how long you have, and a story prints here.";

/** Colour of the first opaque background at or above the element, and its own text colour, as numbers. */
const facesOf = (page: Page) =>
  page.locator(".length-face").evaluateAll((faces) => {
    const parse = (c: string): number[] => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = (c: number[]): number => {
      const [r, g, b] = c.slice(0, 3).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return faces.map((face) => {
      let bg: number[] = [0, 0, 0, 0];
      for (let el: Element | null = face; el !== null; el = el.parentElement) {
        const c = parse(getComputedStyle(el).backgroundColor);
        if (c.length >= 3 && (c[3] ?? 1) > 0.5) { bg = c; break; }
      }
      const fg = parse(getComputedStyle(face).color);
      const [hi, lo] = [Math.max(lum(fg), lum(bg)), Math.min(lum(fg), lum(bg))];
      const s = getComputedStyle(face);
      const box = face.getBoundingClientRect();
      return { contrast: (hi + 0.05) / (lo + 0.05), checked: (face.previousElementSibling as HTMLInputElement).checked, shadow: s.boxShadow, height: box.height, filled: s.backgroundColor, dot: getComputedStyle(face.querySelector(".length-dot")!).display };
    });
  });

const open = async (browser: Browser, url: string, viewport: { width: number; height: number }, look: string) => {
  const { context } = await newGuardedContext(browser, { viewport });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole("radio", { name: LABELS[2]! }).waitFor();
  await page.evaluate((v) => document.documentElement.setAttribute("data-look", v), look);
  return { page, context };
};

const idle = async (page: Page) => {
  expect(await page.locator(".tt-status").first().innerText()).toBe(IDLE);
  expect(await page.locator(".tt-press[data-feeding]").count()).toBe(0);
};

// length-choice requirements 1 and 2.
describe("the length choice", () => {
  it("is one radio group named by the heading, exactly one checked, 5 minutes first", async () => {
    const { page, context } = await open(browser, server.url, { width: 1920, height: 1080 }, "light");
    expect(await page.getByRole("radiogroup", { name: "How long do you have?" }).count()).toBe(1);
    expect(await page.getByRole("radio").count()).toBe(3);
    expect(await page.getByRole("radio", { checked: true }).count()).toBe(1);
    expect(await page.getByRole("radio", { name: "5 minutes" }).isChecked()).toBe(true);
    expect(await page.getByRole("button", { name: /minute/ }).count()).toBe(0);
    await context.close();
  }, 60_000);

  it("moves with the arrow keys, Tab goes on to Print story, and nothing prints", async () => {
    const { page, context } = await open(browser, server.url, { width: 1920, height: 1080 }, "light");
    await page.getByRole("radio", { name: "5 minutes" }).focus();
    await page.keyboard.press("ArrowLeft");
    expect(await page.getByRole("radio", { name: "3 minutes" }).isChecked()).toBe(true);
    await page.keyboard.press("ArrowLeft");
    expect(await page.getByRole("radio", { name: "1 minute" }).isChecked()).toBe(true);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    expect(await page.getByRole("radio", { name: "5 minutes" }).isChecked()).toBe(true);
    expect(await page.getByRole("radio", { checked: true }).count()).toBe(1);
    await idle(page);
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("print-story");
    await idle(page);
    await context.close();
  }, 60_000);

  it("pressing an option chooses it and never starts a print", async () => {
    const { page, context } = await open(browser, server.url, { width: 390, height: 844 }, "light");
    for (const label of LABELS) {
      await page.getByRole("radio", { name: label }).click();
      expect(await page.getByRole("radio", { name: label }).isChecked()).toBe(true);
      await page.waitForTimeout(300);
      await idle(page);
    }
    await context.close();
  }, 60_000);

  for (const [width, height, tall] of [[1920, 1080, 64], [390, 844, 56]] as const) {
    for (const look of ["light", "dark"]) {
      it(`${width} wide, ${look}: flat joined options, ${tall} px, filled with a dot when chosen, text contrast 4.5 or more`, async () => {
        const { page, context } = await open(browser, server.url, { width, height }, look);
        for (const label of LABELS) {
          await page.getByRole("radio", { name: label }).click();
          const faces = await facesOf(page);
          expect(faces).toHaveLength(3);
          for (const f of faces) {
            expect(f.height).toBe(tall);
            expect(f.shadow).toBe("none");
            expect(f.contrast).toBeGreaterThanOrEqual(4.5);
            expect(f.dot).toBe(f.checked ? "block" : "none");
          }
          expect(faces.filter((f) => f.checked)).toHaveLength(1);
          expect(new Set(faces.map((f) => f.filled)).size).toBe(2);
        }
        const box = await page.locator(".length").boundingBox();
        expect(box!.width).toBeGreaterThan(200);
        await context.close();
      }, 60_000);
    }
  }
});
