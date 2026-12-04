import { mkdir } from "node:fs/promises";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: ticket-and-site-finish, Property 3: The site buttons and blocks. Validates: Requirements 3, 4.
// Set SHOTS_DIR and SHOTS_NAME to also save the 1920 and 390 pictures (the polish 2 before and after pictures).
const SIZES = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;
const LOOKS = ["light", "dark"] as const;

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

describe("the site's cards and code blocks", () => {
  for (const size of SIZES) {
    for (const look of LOOKS) {
      test(`at ${size.width} wide, ${look} look`, { timeout: 60_000 }, async () => {
        const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, colorScheme: look, serviceWorkers: "block" });
        try {
          const page = await context.newPage();
          await page.goto(server.url);
          await page.waitForSelector("[data-hello-paper] .tt-paper", { timeout: 5000 });
          // The site follows no preference: the dark look is the one the Daily Haunt sets, so it is set here the way the frame does.
          await page.evaluate((l) => document.documentElement.setAttribute("data-look", l), look);
          await page.waitForTimeout(500);
          const facts = await page.evaluate(() => {
            const buttons = [...document.querySelectorAll<HTMLElement>(".app-card .tt-button")].map((b) => {
              const box = b.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(b);
              const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
              const text = range.getBoundingClientRect();
              return { height: box.height, lines, offset: (text.left + text.right) / 2 - (box.left + box.right) / 2 };
            });
            const blocks = [...document.querySelectorAll<HTMLElement>("pre, .use-it li code")].map((b) => {
              const style = getComputedStyle(b);
              return { whiteSpace: style.whiteSpace, overflowX: style.overflowX, padLeft: parseFloat(style.paddingLeft), padRight: parseFloat(style.paddingRight), tag: b.tagName };
            });
            return {
              look: document.documentElement.getAttribute("data-look"),
              buttons,
              blocks,
              pageScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            };
          });
          const dir = process.env["SHOTS_DIR"];
          if (dir !== undefined && (size.width === 1920 || size.width === 390)) {
            await mkdir(dir, { recursive: true });
            await page.screenshot({ path: `${dir}/${process.env["SHOTS_NAME"] ?? "shot"}-${size.width}-${look}.png`, fullPage: true });
          }
          expect(facts.look).toBe(look);
          expect(facts.buttons).toHaveLength(2);
          for (const b of facts.buttons) {
            expect(b.height).toBeGreaterThanOrEqual(44);
            expect(b.lines).toBe(1);
            expect(Math.abs(b.offset)).toBeLessThanOrEqual(1);
          }
          expect(facts.blocks.length).toBeGreaterThanOrEqual(5);
          for (const b of facts.blocks) {
            expect(b.whiteSpace).toBe("pre");
            expect(b.overflowX).toBe("auto");
            expect(b.padLeft).toBe(16);
            expect(b.padRight).toBe(16);
          }
          expect(facts.pageScroll).toBeLessThanOrEqual(0);
        } finally {
          await context.close();
        }
      });
    }
  }
});
