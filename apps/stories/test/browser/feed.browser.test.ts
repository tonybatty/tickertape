import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { measureLayout } from "../../scripts/measure.js";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: press-feeding, Properties 5, 10 and 4: the dispenser waits with no paper, stands still while the slip feeds,
// and shows the slip at once with reduced motion. No network: newGuardedContext aborts every host but 127.0.0.1.
// Validates: Requirements 1.1, 1.5, 4.1, 4.2, 4.3, 4.4, 5.1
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

const PRINT = "Print a 5 minute story";

for (const [name, width, height] of [["laptop", 1920, 1080], ["phone", 390, 844]] as const) {
  describe(`the dispenser at ${width} by ${height}`, () => {
    it(`${name}: it waits with no paper, then the page stands still while the slip feeds`, async () => {
      const { context } = await newGuardedContext(browser, { viewport: { width, height }, reducedMotion: "no-preference" });
      const page = await context.newPage();
      try {
        await page.goto(server.url);
        expect(await page.locator(".tt-press canvas").count()).toBe(0);
        await page.evaluate(() => {
          const w = window as unknown as { __shift: { at: number; value: number }[] };
          w.__shift = [];
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              const shift = entry as unknown as { value: number; hadRecentInput: boolean };
              if (!shift.hadRecentInput) w.__shift.push({ at: entry.startTime, value: shift.value });
            }
          }).observe({ type: "layout-shift", buffered: true });
        });
        await page.getByRole("button", { name: PRINT }).click();
        // Let the first rows appear. From here the slip feeds and the page must not move.
        await page.waitForTimeout(800);
        const started = await page.evaluate(() => performance.now());
        const boxes = `() => ["[data-testid=receipt]", "[data-testid=dock]", ".tt-status"].map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [Math.round(r.top + (s.includes("dock") ? 0 : scrollY)), Math.round(r.height)] : null; })`;
        const samples: { scrollY: number; boxes: unknown }[] = [];
        for (let i = 0; i < 60; i++) {
          const busy = await page.evaluate(() => document.querySelector(".tt-press-lamp")?.textContent === "PRINTING");
          if (!busy) break;
          samples.push(await page.evaluate(`(() => ({ scrollY: Math.round(scrollY), boxes: (${boxes})() }))()`) as never);
          await page.waitForTimeout(100);
        }
        // The status words change at the end of the job ("PRINTING" to "READY"), and the centred line moves with them, so the shifts are counted up to the last sample of the feed.
        const feedEnd = await page.evaluate(() => performance.now());
        expect(samples.length).toBeGreaterThan(3);
        // The boxes of the page do not move or change size, and the scroll does not change while the job prints (after the
        // one scroll that brings the printer above the key panel, which happened before the first sample).
        for (const s of samples) expect(s.boxes).toEqual(samples[0]!.boxes);
        for (const s of samples) expect(s.scrollY).toBe(samples[0]!.scrollY);
        const shifts = await page.evaluate(() => (window as unknown as { __shift: { at: number; value: number }[] }).__shift);
        const during = shifts.filter((s) => s.at > started && s.at < feedEnd - 400).reduce((sum, s) => sum + s.value, 0);
        // The centred status line moves sideways a little when its words change (a shift of about 3 in a million). The boxes and the scroll above are exact.
        expect(during).toBeLessThan(0.0001);
        await page.getByText("Your story is ready to read.").waitFor({ timeout: 40_000 });
        expect((await measureLayout(page)).sidewaysOverflow).toBe(0);
        // After the cut the page can be scrolled.
        await page.waitForFunction(() => document.querySelector(".tt-press")?.getAttribute("data-window") === null);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.evaluate(() => window.scrollTo(0, 120));
        expect(await page.evaluate(() => Math.round(scrollY))).toBeGreaterThan(0);
      } finally {
        await context.close();
      }
    }, 90_000);

    it(`${name}: with reduced motion the slip is whole at once`, async () => {
      const { context } = await newGuardedContext(browser, { viewport: { width, height }, reducedMotion: "reduce" });
      const page = await context.newPage();
      try {
        await page.goto(server.url);
        await page.getByRole("button", { name: PRINT }).click();
        await page.getByText("Your story is ready to read.").waitFor({ timeout: 5000 });
        expect(await page.locator(".tt-press canvas").count()).toBeGreaterThan(0);
      } finally {
        await context.close();
      }
    }, 30_000);
  });
}
