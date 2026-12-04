import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: print-controls, requirements 2 and 3 (round 7 group H). Real Chromium, every host but 127.0.0.1 refused, no feeds,
// so the form and the printer stand as a first visit with no network shows them.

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

async function open(width: number, height: number): Promise<Page> {
  const context = await browser!.newContext({ viewport: { width, height }, serviceWorkers: "block" });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const page = await context.newPage();
  await page.goto(app!.url);
  await page.waitForSelector('[data-testid="screen-paper"]');
  return page;
}

const top = (page: Page, selector: string): Promise<number> => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);

describe("the Morning Paper at 1920 by 1080", () => {
  it("keeps the form card level with the printer before, during and after printing, with the full place name and the heading sizes", async () => {
    const page = await open(1920, 1080);
    try {
      const level = async (): Promise<void> => {
        expect(Math.abs((await top(page, ".paper-form")) - (await top(page, ".tt-screen-printer")))).toBeLessThanOrEqual(2);
      };
      await level();
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForTimeout(600);
      await level();
      await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 40_000 });
      await level();
      // The place picker shows the whole name of the chosen place.
      const fits = await page.locator(".paper-form select").first().evaluate((el) => {
        const select = el as HTMLSelectElement;
        const probe = document.createElement("span");
        probe.style.font = getComputedStyle(select).font;
        probe.style.position = "absolute";
        probe.style.whiteSpace = "nowrap";
        probe.textContent = select.selectedOptions[0]!.textContent;
        document.body.append(probe);
        const need = probe.getBoundingClientRect().width;
        probe.remove();
        return { need, room: select.clientWidth - 48 };
      });
      expect(fits.need).toBeLessThanOrEqual(fits.room);
      const head = await page.locator(".order-head").evaluate((el) => [getComputedStyle(el).fontSize, getComputedStyle(el).fontWeight]);
      expect(head).toEqual(["18px", "600"]);
      const intro = await page.locator(".order-intro").evaluate((el) => {
        const s = getComputedStyle(el);
        return { size: s.fontSize, above: parseFloat(s.marginTop), below: parseFloat(s.marginBottom), colour: s.color, head: getComputedStyle(document.querySelector(".order-head")!).color };
      });
      expect(intro.size).toBe("14px");
      expect(intro.above).toBeGreaterThanOrEqual(8);
      expect(intro.below).toBeGreaterThanOrEqual(8);
      expect(intro.colour).not.toBe(intro.head);
      // One status line only: no second Done line and no separate on-the-screen line.
      expect(await page.locator('[role="status"].tt-status').count()).toBe(1);
      expect(await page.getByText("Done. Your receipt has printed.").count()).toBeLessThanOrEqual(1);
      expect(await page.getByText("Your receipt is on the screen").count()).toBe(0);
      // Every visible control is at least 44 px tall, every label is sentence case.
      const small = await page.evaluate(() =>
        Array.from(document.querySelectorAll("button, select, input:not([type=checkbox]), summary"))
          .filter((el) => (el as HTMLElement).offsetParent !== null && !el.closest(".tt-paper"))
          .filter((el) => el.getBoundingClientRect().height < 43.5)
          .map((el) => `${el.tagName} ${(el as HTMLElement).innerText || el.getAttribute("aria-label")} ${el.getBoundingClientRect().height}`),
      );
      expect(small).toEqual([]);
      const labels = await page.evaluate(() => Array.from(document.querySelectorAll(".desk button, .desk label, .desk legend")).map((el) => (el as HTMLElement).innerText.trim()).filter(Boolean));
      for (const label of labels) expect(label, label).not.toMatch(/^\S+ [A-Z][a-z]+ [A-Z]/);
    } finally {
      await page.context().close();
    }
  }, 90_000);
});

describe("the Morning Paper on a phone", () => {
  it("never lets the Print paper bar cover a focused field, and the name is the clear link home", async () => {
    const page = await open(390, 844);
    try {
      const fields = page.locator(".paper-form input, .paper-form select, .paper-form textarea");
      const count = await fields.count();
      expect(count).toBeGreaterThan(2);
      for (let i = 0; i < count; i += 1) {
        const field = fields.nth(i);
        if (!(await field.isVisible())) continue;
        await field.focus();
        await page.waitForTimeout(150);
        const gap = await page.evaluate(
          ([index]) => {
            const el = document.querySelectorAll(".paper-form input, .paper-form select, .paper-form textarea")[index as number]!;
            const bar = document.querySelector('[data-testid="print-bar"]')!.getBoundingClientRect();
            return bar.top - el.getBoundingClientRect().bottom;
          },
          [i],
        );
        expect(gap, `field ${i} is under the bar`).toBeGreaterThanOrEqual(0);
      }
      const brand = await page.locator(".tt-brand").evaluate((el) => ({ line: getComputedStyle(el).textDecorationLine, height: el.getBoundingClientRect().height, href: el.getAttribute("href") }));
      expect(brand.line).toBe("underline");
      expect(brand.href).not.toBeNull();
    } finally {
      await page.context().close();
    }
  }, 90_000);
});
