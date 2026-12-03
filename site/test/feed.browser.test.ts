import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: press-feeding, Properties 4, 8 and 9: the hello receipt feeds for a few seconds, shows at once with reduced
// motion, and its press has no empty space under it. No network: every host but 127.0.0.1 is aborted.
// Validates: Requirements 1.5, 3.1, 3.2, 3.3, 3.4, 5.1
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

async function open(width: number, height: number, reducedMotion: "reduce" | "no-preference") {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers: "block" });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const page = await context.newPage();
  await page.goto(server.url);
  return { context, page };
}

const lamp = (page: import("playwright").Page): Promise<string | null> => page.locator(".tt-press-lamp").first().textContent();

describe("the hello receipt feeds", () => {
  test("it is still feeding at one second and done by five, and the picture is whole at the end", { timeout: 60_000 }, async () => {
    const { context, page } = await open(1920, 1080, "no-preference");
    try {
      await page.waitForSelector("[data-hello-paper] .tt-paper canvas");
      await page.waitForTimeout(900);
      expect(await lamp(page)).toBe("PRINTING");
      await page.waitForFunction(() => document.querySelector(".tt-press-lamp")?.textContent === "READY", undefined, { timeout: 8000 });
    } finally {
      await context.close();
    }
  });

  for (const [width, height] of [[1920, 1080], [1366, 768], [390, 844]] as const) {
    test(`at ${width} by ${height} the press has no empty space under the receipt and the page does not scroll sideways`, { timeout: 60_000 }, async () => {
      const { context, page } = await open(width, height, "no-preference");
      try {
        await page.waitForFunction(() => document.querySelector(".tt-press-lamp")?.textContent === "READY", undefined, { timeout: 10_000 });
        // Press-slot: the press is a window until the cut is over, then it is back in its layout.
        await page.waitForFunction(() => document.querySelector('[data-feeding="on"]') === null, undefined, { timeout: 10_000 });
        // page-font-shipped spec: measure the shipped face, the same on every machine.
        await page.evaluate(() => document.fonts.ready);
        const facts = await page.evaluate(() => {
          const press = document.querySelector(".tt-press")!.getBoundingClientRect();
          const canvases = [...document.querySelectorAll(".tt-press .tt-paper canvas")].map((c) => c.getBoundingClientRect());
          const bottom = Math.max(...canvases.map((r) => r.bottom));
          const code = document.querySelector(".code")!.getBoundingClientRect();
          const beside = innerWidth >= 900; // the two-column layout
          return { gap: press.bottom - bottom, below: beside ? code.top - press.bottom : 0, scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        expect(facts.gap).toBeLessThanOrEqual(48);
        // On a laptop the code sits right under the press, with no empty space between them.
        // Machine-frame spec: the left column is now set in the sans at 16 px / 1.5, which makes its first row 3.5 px taller. The site part restyles this layout and restores the 48 px bound.
        expect(facts.below).toBeLessThanOrEqual(56);
        expect(facts.scroll).toBeLessThanOrEqual(0);
      } finally {
        await context.close();
      }
    });
  }

  test("the printer stays where it is while the paper feeds, and the paper box grows downward from the slot", { timeout: 60_000 }, async () => {
    const { context, page } = await open(1920, 1080, "no-preference");
    try {
      await page.waitForSelector('.tt-press[data-feeding="on"]');
      const probe = () =>
        page.evaluate(() => {
          const press = document.querySelector(".tt-press")!;
          const body = press.querySelector(".tt-press-body")!.getBoundingClientRect();
          const paper = press.querySelector(".tt-paper")!.getBoundingClientRect();
          return { body: [body.left, body.top, body.width, body.height], paperTop: paper.top, paperHeight: paper.height, scroll: scrollY };
        });
      const early = await probe();
      await page.waitForTimeout(1200);
      const later = await probe();
      expect(later.body).toEqual(early.body);
      expect(later.paperTop).toBeCloseTo(early.paperTop, 1);
      expect(later.paperHeight).toBeGreaterThan(early.paperHeight);
      expect(later.scroll).toBe(early.scroll);
      await page.waitForSelector(".tt-press:not([data-feeding])", { timeout: 10_000 });
      const after = await probe();
      expect(after.body).toEqual(early.body);
      expect(after.paperTop).toBeCloseTo(early.paperTop, 1);
    } finally {
      await context.close();
    }
  });

  test("with reduced motion the receipt is finished at once", { timeout: 60_000 }, async () => {
    const { context, page } = await open(1920, 1080, "reduce");
    try {
      await page.waitForSelector("[data-hello-paper] .tt-paper canvas");
      await page.waitForTimeout(300);
      expect(await lamp(page)).toBe("READY");
    } finally {
      await context.close();
    }
  });
});
