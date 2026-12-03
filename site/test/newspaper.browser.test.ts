import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: newspaper-pages, the front page in Chromium: the slot, the first screen, the fonts, the phone, reduced motion.
const SIZES = [
  { name: "phone", width: 390, height: 844 },
  { name: "laptop", width: 1366, height: 768 },
] as const;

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

describe("the front page", () => {
  for (const size of SIZES) {
    test(`at ${size.name}: no sideways scroll, a who-for slot, no link to the playground or gallery in the first screen`, { timeout: 60_000 }, async () => {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, serviceWorkers: "block" });
      try {
        const page = await context.newPage();
        await page.goto(server.url);
        await page.waitForSelector("[data-hello-paper] .tt-paper", { timeout: 5000 });
        const facts = await page.evaluate((height) => {
          const slot = document.querySelectorAll("[data-slot='who-for']");
          const links = [...document.querySelectorAll("a")]
            .filter((a) => a.getBoundingClientRect().top < height)
            .map((a) => a.getAttribute("href") ?? "");
          return {
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            slots: slot.length,
            slotText: slot[0]?.textContent?.trim() ?? "",
            slotTop: slot[0]?.getBoundingClientRect().top ?? Infinity,
            firstScreenLinks: links,
            plate: getComputedStyle(document.querySelector("h1")!).fontFamily,
          };
        }, size.height);
        expect(facts.sideways).toBeLessThanOrEqual(0);
        expect(facts.slots).toBe(1);
        expect(facts.slotText).toBe("Tickertape is for people who own a thermal receipt printer and want a small daily paper and a story to print from it.");
        expect(facts.slotTop).toBeLessThan(size.height);
        expect(facts.firstScreenLinks.filter((href) => /playground|gallery/.test(href))).toEqual([]);
        expect(facts.plate).toContain("Tickertape Blackletter");
      } finally {
        await context.close();
      }
    });
  }

  test("the web fonts load from the page's own address", { timeout: 60_000 }, async () => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    try {
      const hosts = new Set<string>();
      context.on("request", (request) => hosts.add(new URL(request.url()).host));
      const page = await context.newPage();
      await page.goto(server.url);
      const loaded = await page.evaluate(async () => {
        await document.fonts.ready;
        return ["700 1em 'Tickertape Blackletter'", "1em 'Tickertape Condensed'", "1em 'Tickertape Text'"].map((f) => document.fonts.check(f));
      });
      expect(loaded).toEqual([true, true, true]);
      expect([...hosts]).toEqual([new URL(server.url).host]);
    } finally {
      await context.close();
    }
  });

  test("with reduced motion nothing on the page animates or transitions", { timeout: 60_000 }, async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", serviceWorkers: "block" });
    try {
      const page = await context.newPage();
      await page.goto(server.url);
      await page.waitForSelector("[data-hello-paper] .tt-paper", { timeout: 5000 });
      const moving = await page.evaluate(() =>
        [...document.querySelectorAll("*"), ...[...document.querySelectorAll("*")].map((e) => e)]
          .filter((el) => {
            const s = getComputedStyle(el);
            return (s.animationName !== "none" && s.animationDuration !== "0s") || parseFloat(s.transitionDuration) > 0;
          })
          .map((el) => el.tagName),
      );
      expect(moving).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
