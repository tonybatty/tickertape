import { rm } from "node:fs/promises";
import { GENERIC_58MM, paperFromBytes, toEscposProfile } from "@tickertape/web";
import { chromium, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { BROWSER_LINE, SITE_TEXT } from "../src/copy";
import { makeHello } from "../src/hello-receipt";
import { fileURLToPath } from "node:url";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";
import { canvasToBitmap, inkCount } from "./helpers/page-facts";

// Feature: site, Properties 1, 2, 11, 12, 13, 14 and 18, in Chromium. Chromium only: Safari and Firefox are not tested. The home page's footer links to the playground and to the gallery, so the failed-draw page has six links.
const BROWSER_TEST_TIMEOUT = 60_000;
// The paper box is as tall as the rows fed (downward-feed spec), so before the first row it has no height and is attached, not visible.
const WAIT = { timeout: 5000, state: "attached" as const };
const PAPER = "[data-hello-paper] .tt-paper";
const FAILING_DOCUMENT = fileURLToPath(new URL("./fixtures/bad-document.ts", import.meta.url));

const hello = makeHello(GENERIC_58MM);
if (!hello.ok) throw new Error(`${hello.step}: ${hello.message}`);
const profile = toEscposProfile(GENERIC_58MM);
if (!profile.ok) throw new Error(profile.error.message);
const decoded = paperFromBytes(hello.bytes, hello.bytes.length, profile.profile);
if (!decoded.ok || decoded.bitmap === null) throw new Error("The expected bitmap could not be read from the bytes.");
const expected = decoded.bitmap;
const plainText = hello.page.plainText;

let browser: Browser;
let built: BuiltSite;
let server: { url: string; close(): Promise<void> };
const closers: (() => Promise<void>)[] = [];

beforeAll(async () => {
  browser = await launchOrExplain(() => chromium.launch({ headless: true }));
  built = await buildSite({ env: {} });
  server = await servePreview(built.outDir);
}, 120_000);

afterAll(async () => {
  try {
    await server?.close();
    for (const close of closers) await close();
    await browser?.close();
  } finally {
    await built?.remove();
  }
}, 30_000);

/** A context that fails any request that is not to 127.0.0.1, so a stray fetch fails the test. */
async function open(options: BrowserContextOptions = {}, held = true, url = (): string => server.url): Promise<{ context: BrowserContext; page: Page; blocked: string[] }> {
  const context = await browser.newContext({ serviceWorkers: "block", ...options });
  const blocked: string[] = [];
  await context.route("**/*", (route) => {
    const target = route.request().url();
    if (new URL(target).hostname === "127.0.0.1" || target.startsWith("data:") || target.startsWith("blob:")) return route.continue();
    blocked.push(target);
    return route.abort();
  });
  // Held: fake time that never moves, so no row of paper comes out by itself. A tap needs no timer.
  if (held && options.javaScriptEnabled !== false) {
    await context.clock.install({ time: 0 });
    await context.clock.pauseAt(1000);
  }
  const page = await context.newPage();
  await page.goto(url());
  return { context, page, blocked };
}

const same = (a: { height: number; data: Uint8Array }, b: { height: number; data: Uint8Array }): boolean =>
  a.height === b.height && Buffer.from(a.data).equals(Buffer.from(b.data));

const readerText = (page: Page): Promise<string> => page.locator("[data-hello-paper] .tt-reader-text").evaluate((el) => el.textContent ?? "");

async function expectTextCopy(page: Page): Promise<void> {
  const text = await readerText(page);
  let from = 0;
  for (const line of plainText.split("\n").map((l) => l.trim()).filter((l) => l !== "")) {
    const at = text.indexOf(line, from);
    expect(at, `line "${line}" in order`).toBeGreaterThanOrEqual(from);
    from = at + line.length;
  }
  await expect(page.locator(PAPER).getAttribute("aria-hidden")).resolves.toBe("true");
}

async function noControls(page: Page): Promise<void> {
  // The only buttons are in the status row above the printer: Connect a printer (where USB works) and Change (print-controls spec).
  expect(await page.locator("button:not(.tt-row button)").count()).toBe(0);
  const inside = page.locator(
    '[data-hello-paper] :is(button, input, select, textarea, [role="status"], [role="progressbar"], [class*="status"], [class*="ruler"]):not(.tt-row, .tt-row *)',
  );
  expect(await inside.count()).toBe(0);
}

async function waitForEqual(page: Page): Promise<void> {
  await expect
    .poll(async () => same(await canvasToBitmap(page, 384), expected), { timeout: 5000 })
    .toBe(true);
}

describe("in Chromium", () => {
  test("Property 11, 12: name and sentence first, one tap finishes the feed, once", { timeout: BROWSER_TEST_TIMEOUT }, async () => {
    const { context, page, blocked } = await open();
    try {
      await page.waitForSelector(PAPER, WAIT);
      expect(await page.locator("h1").innerText()).toBe("Tickertape");
      expect(await page.locator(".lede").innerText()).toBe(SITE_TEXT.sentence);
      const before = await canvasToBitmap(page, 384);
      // With the clock held no row has come out yet: the paper element is there and its canvases hold no ink.
      // The canvases are made at the height of the finished receipt (press-feeding), so they exist and are blank.
      await expect(page.locator(PAPER).count()).resolves.toBe(1);
      expect(inkCount(before)).toBe(0);
      expect(expected.height).toBeGreaterThan(0);
      await noControls(page);
      await expectTextCopy(page);

      await page.locator(PAPER).dispatchEvent("click");
      await page.waitForSelector("[data-hello-paper] canvas", WAIT);
      await waitForEqual(page);
      await noControls(page);
      await expectTextCopy(page);

      await page.locator(PAPER).dispatchEvent("click");
      expect(same(await canvasToBitmap(page, 384), expected)).toBe(true);
      expect(blocked).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test("Property 13, 12: reduced motion skips the feed", { timeout: BROWSER_TEST_TIMEOUT }, async () => {
    const reduced = await open({ reducedMotion: "reduce" });
    try {
      await reduced.page.waitForSelector("[data-hello-paper] canvas", WAIT);
      await waitForEqual(reduced.page);
      await expectTextCopy(reduced.page);
    } finally {
      await reduced.context.close();
    }
    const normal = await open({ reducedMotion: "no-preference" });
    try {
      await normal.page.waitForSelector(PAPER, WAIT);
      // Without reduced motion, the same held clock means the feed has not started: blank canvases
      // (made at the final height, press-feeding) and no ink, where the reduced-motion page above already shows the whole receipt.
      const held = await canvasToBitmap(normal.page, 384);
      expect(inkCount(held)).toBe(0);
      expect(same(held, expected)).toBe(false);
    } finally {
      await normal.context.close();
    }
  });

  test("Property 1: with scripts off the page still says what it is", { timeout: BROWSER_TEST_TIMEOUT }, async () => {
    const { context, page } = await open({ javaScriptEnabled: false }, false);
    try {
      await expect(page.locator("h1").isVisible()).resolves.toBe(true);
      await expect(page.locator(".lede").innerText()).resolves.toBe(SITE_TEXT.sentence);
      await expect(page.locator(".app-card").count()).resolves.toBe(2);
      for (const card of await page.locator(".app-card").all()) expect(await card.isVisible()).toBe(true);
      await expect(page.locator(".browser-line").innerText()).resolves.toBe(BROWSER_LINE);
      await expect(page.locator("pre").isVisible()).resolves.toBe(true);
    } finally {
      await context.close();
    }
  });

  test("Property 14: both cards are in view on a laptop", { timeout: BROWSER_TEST_TIMEOUT }, async () => {
    // machine-site: with the 32 px lead sentence in a 24 character column, the tiles need a first screen of 1920 by 1080 or 1440 by 900.
    for (const size of [{ width: 1920, height: 1080 }, { width: 1440, height: 900 }]) {
      const { context, page } = await open({ viewport: size });
      try {
        await page.waitForSelector(PAPER, WAIT);
        const check = async (): Promise<void> => {
          const cards = page.locator(".app-card");
          expect(await cards.count()).toBe(2);
          const boxes = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
          for (const box of boxes) {
            expect(box).not.toBeNull();
            expect(box!.x).toBeGreaterThanOrEqual(0);
            expect(box!.x + box!.width).toBeLessThanOrEqual(size.width);
            expect(box!.y + box!.height).toBeLessThanOrEqual(size.height);
          }
          expect(await page.evaluate(() => window.scrollY)).toBe(0);
          expect(await cards.nth(0).innerText()).toContain(SITE_TEXT.storiesName);
          expect(await cards.nth(1).innerText()).toContain(SITE_TEXT.paperName);
          const head = [await page.locator("h1").boundingBox(), await page.locator(".lede").boundingBox()];
          for (const box of head) {
            expect(box!.y + box!.height).toBeLessThanOrEqual(size.height);
            expect(box!.y + box!.height).toBeLessThanOrEqual(boxes[0]!.y);
          }
          const paper = (await page.locator(PAPER).boundingBox())!;
          expect(paper.x).toBeGreaterThanOrEqual(Math.max(boxes[0]!.x + boxes[0]!.width, boxes[1]!.x + boxes[1]!.width));
        };
        await check();
        await page.locator(PAPER).dispatchEvent("click");
        await waitForEqual(page);
        await check();
        const first = await page.locator("[data-hello-paper] canvas").first().boundingBox();
        expect(first!.x).toBeGreaterThanOrEqual(Math.max(...(await page.locator(".app-card").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right)))));
      } finally {
        await context.close();
      }
    }
  });

  test("Property 14: no sideways scroll at 320 wide", { timeout: BROWSER_TEST_TIMEOUT }, async () => {
    const { context, page } = await open({ viewport: { width: 320, height: 640 } });
    try {
      await page.waitForSelector(PAPER, WAIT);
      const wide = await page.evaluate(() =>
        // Inside the code block, long lines scroll in the block itself and do not widen the page.
        [...document.querySelectorAll("body *")].filter((e) => e.closest("pre") === null && e.getBoundingClientRect().right > document.documentElement.clientWidth).map((e) => `${e.tagName}.${e.className}`),
      );
      expect(wide).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    } finally {
      await context.close();
    }
  });

  test("Property 14, 2: the order of the layout, the caption and the focus", { timeout: BROWSER_TEST_TIMEOUT }, async () => {
    const wide = await open({ viewport: { width: 1280, height: 720 } });
    try {
      await wide.page.waitForSelector(PAPER, WAIT);
      const pre = (await wide.page.locator("pre").boundingBox())!;
      // The paper's column (the printer box), not the paper inside it: the code block is flush with that column.
      const paper = (await wide.page.locator(".hello").boundingBox())!;
      const cards = await wide.page.locator(".app-card").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
      expect(pre.x).toBeGreaterThanOrEqual(paper.x);
      expect(pre.x).toBeGreaterThanOrEqual(Math.max(...cards));
      expect(pre.y).toBeGreaterThanOrEqual(paper.y + paper.height);
      await expect(wide.page.locator("figcaption").innerText()).resolves.toBe(SITE_TEXT.helloCaption);
      await wide.page.locator("pre").focus();
      expect(await wide.page.evaluate(() => document.activeElement?.tagName)).toBe("PRE");
    } finally {
      await wide.context.close();
    }
    const narrow = await open({ viewport: { width: 600, height: 900 } });
    try {
      await narrow.page.waitForSelector(PAPER, WAIT);
      const tops = await narrow.page.evaluate(() => {
        const top = (selector: string, index = 0): number => document.querySelectorAll(selector)[index]!.getBoundingClientRect().top;
        return [top("h1"), top("[data-hello-paper]"), top(".app-card", 0), top(".app-card", 1), top(".browser-line"), top("pre")];
      });
      expect([...tops].sort((a, b) => a - b)).toEqual(tops);
      // The two cards sit side by side at this width, so their tops are equal; every other pair is strictly ordered.
      expect(new Set(tops).size).toBe(5);
    } finally {
      await narrow.context.close();
    }
  });

  test("Property 18: a failed draw keeps the rest of the page", { timeout: BROWSER_TEST_TIMEOUT }, async () => {
    const broken = await buildSite({ env: {}, helloDocumentPath: FAILING_DOCUMENT });
    const preview = await servePreview(broken.outDir);
    closers.push(() => rm(broken.outDir, { recursive: true, force: true }));
    const { context, page } = await open({}, false, () => preview.url);
    try {
      await expect(page.locator("[data-hello-paper]").innerText()).resolves.toBe(SITE_TEXT.drawFailed);
      await expect(page.locator("h1").isVisible()).resolves.toBe(true);
      await expect(page.locator(".lede").isVisible()).resolves.toBe(true);
      await expect(page.locator(".app-card").count()).resolves.toBe(2);
      await expect(page.locator("pre").isVisible()).resolves.toBe(true);
      // The header's brand and three links, two apps, the repository, the licence, the playground and the gallery.
      expect(await page.locator("a").count()).toBe(10);
    } finally {
      await context.close();
      await preview.close();
    }
  });
});
