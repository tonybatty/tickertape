import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: newspaper-pages. The settings read like an order to the composing room, and on a phone the paper is
// part of the page: no box inside the page scrolls. No network: the feeds are refused and the paper still prints.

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

describe("the Morning Paper page", () => {
  it("at phone width has an order heading, a whole paper and no scrolling window", async () => {
    const context = await browser!.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: "block" });
    try {
      await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
      const page = await context.newPage();
      await page.goto(app!.url);
      // The press waits with no paper until Print is pressed (press-feeding), so the waiting line is the sign the page is ready.
      await page.waitForSelector('[data-testid="machine-waiting"]', { timeout: 20_000 });
      const facts = await page.evaluate(() => {
        const scrolls = [...document.querySelectorAll("body *")]
          .filter((el) => {
            const s = getComputedStyle(el);
            return /(auto|scroll)/.test(s.overflowX + s.overflowY) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
          })
          .map((el) => el.tagName + "." + el.className);
        return {
          head: document.querySelector(".order-head")?.textContent ?? "",
          scrolls,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          font: getComputedStyle(document.querySelector("h1")!).fontFamily,
        };
      });
      expect(facts.head).toBe("Order to the composing room");
      expect(facts.scrolls).toEqual([]);
      expect(facts.sideways).toBeLessThanOrEqual(0);
      expect(facts.font).toContain("Tickertape Blackletter");
    } finally {
      await context.close();
    }
  }, 60_000);
});
