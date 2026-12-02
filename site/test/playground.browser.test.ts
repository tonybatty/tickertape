import { escposDriver, cutMarks, partialCutRows, render } from "@tickertape/core";
import { GENERIC_58MM, paperFromBytes, toEscposProfile } from "@tickertape/web";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { checkDocument } from "../src/playground-core";
import { EXAMPLES } from "../src/playground-examples";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";
import { canvasToBitmap } from "./helpers/page-facts";

// Feature: playground, Properties 5 and 7, in Chromium. Validates: Requirements 1.5, 2.2, 2.3, 3.5, 3.7, 4.2
const TIMEOUT = 60_000;
const WAIT = { timeout: 8000 };
const BOX = "[data-box]";
const MESSAGE = "[data-message]";

type Dots = { height: number; data: Uint8Array };
const same = (a: Dots, b: Dots): boolean => a.height === b.height && Buffer.from(a.data).equals(Buffer.from(b.data));

/** What the screen must show for a text: the kit's own bytes for it, read back the way the site's tests read the hello receipt. */
function expectedFor(text: string): Dots {
  const checked = checkDocument(text, GENERIC_58MM);
  if (!checked.ok) throw new Error(checked.message);
  const drawn = render(checked.page, GENERIC_58MM.printer);
  const profile = toEscposProfile(GENERIC_58MM);
  if (!drawn.ok || !profile.ok) throw new Error("render or profile failed");
  const encoded = escposDriver.encode({ receipts: [drawn.bitmap], cuts: [partialCutRows(cutMarks(checked.page))] }, profile.profile);
  if (!encoded.ok) throw new Error(encoded.error.message);
  const bytes = encoded.outputs[0]!;
  const decoded = paperFromBytes(bytes, bytes.length, profile.profile);
  if (!decoded.ok || decoded.bitmap === null) throw new Error("bytes did not decode");
  return decoded.bitmap;
}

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

/** A context that fails any request that is not to 127.0.0.1, so a stray fetch fails the test. */
async function open(): Promise<{ context: BrowserContext; page: Page; blocked: string[] }> {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const blocked: string[] = [];
  await context.route("**/*", (route) => {
    const target = route.request().url();
    if (new URL(target).hostname === "127.0.0.1" || target.startsWith("data:") || target.startsWith("blob:")) return route.continue();
    blocked.push(target);
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(`${server.url}playground/`);
  return { context, page, blocked };
}

const shows = (page: Page, text: string) =>
  expect.poll(async () => same(await canvasToBitmap(page, 384), expectedFor(text)), { timeout: 8000 }).toBe(true);

describe("in Chromium", () => {
  test("Property 5, 7: it starts with the hello receipt, a typed change prints, and nothing leaves 127.0.0.1", { timeout: TIMEOUT }, async () => {
    const { context, page, blocked } = await open();
    try {
      const hello = EXAMPLES[0]!.text;
      expect(await page.locator(BOX).inputValue()).toBe(hello);
      await page.waitForSelector("[data-hello-paper] canvas", WAIT);
      await shows(page, hello);
      await expect(page.locator(MESSAGE).innerText()).resolves.toContain("valid");

      const changed = hello.replace("Hello from the kit", "Typed in the playground");
      expect(changed).not.toBe(hello);
      await page.locator(BOX).fill(changed);
      await shows(page, changed);
      expect(same(expectedFor(changed), expectedFor(hello))).toBe(false);
      expect(blocked).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test("Property 5: an invalid document shows the Message and the old receipt stays; a fix prints again", { timeout: TIMEOUT }, async () => {
    const { context, page } = await open();
    try {
      const hello = EXAMPLES[0]!.text;
      await page.waitForSelector("[data-hello-paper] canvas", WAIT);
      await shows(page, hello);
      const before = await canvasToBitmap(page, 384);

      await page.locator(BOX).fill(hello.replace('"textLine"', '"textLin"'));
      await expect.poll(() => page.locator(MESSAGE).innerText(), WAIT).toContain("part 2");
      expect(await page.locator(MESSAGE).innerText()).toContain("not valid");
      // Wait longer than the debounce and a print, so a wrong print would have shown by now.
      await page.waitForTimeout(800);
      expect(same(await canvasToBitmap(page, 384), before)).toBe(true);

      await page.locator(BOX).fill("{");
      await expect.poll(() => page.locator(MESSAGE).innerText(), WAIT).toContain("not JSON");
      await page.waitForTimeout(500);
      expect(same(await canvasToBitmap(page, 384), before)).toBe(true);

      const fixed = hello.replace("Hello from the kit", "Fixed again");
      await page.locator(BOX).fill(fixed);
      await shows(page, fixed);
      await expect.poll(() => page.locator(MESSAGE).innerText(), WAIT).toContain("The document is valid");
    } finally {
      await context.close();
    }
  });

  test("Property 5: each example button loads its document and prints it", { timeout: TIMEOUT }, async () => {
    const { context, page } = await open();
    try {
      await page.waitForSelector("[data-hello-paper] canvas", WAIT);
      for (const example of [...EXAMPLES].reverse()) {
        await page.getByRole("button", { name: `Load ${example.name}` }).click();
        expect(await page.locator(BOX).inputValue()).toBe(example.text);
        await shows(page, example.text);
      }
    } finally {
      await context.close();
    }
  });

  test("the page links home and the home page links here", { timeout: TIMEOUT }, async () => {
    const { context, page } = await open();
    try {
      await page.getByRole("link", { name: "Back to Tickertape" }).click();
      await page.waitForURL(server.url);
      await page.getByRole("link", { name: "Try the playground" }).click();
      await page.waitForURL(`${server.url}playground/`);
      await page.reload();
      await page.waitForSelector("[data-hello-paper] canvas", WAIT);
    } finally {
      await context.close();
    }
  });
});
