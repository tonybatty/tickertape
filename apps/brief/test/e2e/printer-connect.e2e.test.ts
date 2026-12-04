import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp as buildStories, type BuiltApp } from "../../../stories/test/helpers/build.js";
import { startPreview } from "../../../stories/test/helpers/browser.js";
import { launchChromium, startApp } from "./harness.js";

// Feature: print-controls and printer-settings. Real Chromium with a fake navigator.usb. Every host but 127.0.0.1 is refused.
// Connect a printer shows before any print; a connection prints nothing; a MUNBYN is recognised; an unknown printer is asked.

let paper: { url: string; stop(): Promise<void> } | undefined;
let stories: { app: BuiltApp; url: string; close(): Promise<void> } | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  paper = await startApp();
  const app = await buildStories({});
  stories = { app, ...(await startPreview(app.outDir)) };
  browser = await launchChromium();
}, 180_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await paper?.stop().catch(() => undefined);
  await stories?.close().catch(() => undefined);
  await stories?.app.remove().catch(() => undefined);
});

/** A fake navigator.usb with one printer. `window.sent` counts the bytes it took. */
const installFakeUsb = (spec: { vendorId: number; productId: number; manufacturerName?: string; productName?: string }): void => {
  const w = window as unknown as { sent: number };
  w.sent = 0;
  const config = {
    configurationValue: 1,
    interfaces: [{ interfaceNumber: 0, alternates: [{ interfaceClass: 7, endpoints: [{ endpointNumber: 1, direction: "out", type: "bulk" }] }] }],
  };
  const device = {
    ...spec,
    configuration: config,
    configurations: [config],
    open: async () => undefined,
    selectConfiguration: async () => undefined,
    claimInterface: async () => undefined,
    transferOut: async (_e: number, data: Uint8Array) => {
      w.sent += data.length;
      return { status: "ok", bytesWritten: data.length };
    },
    close: async () => undefined,
  };
  Object.defineProperty(navigator, "usb", {
    configurable: true,
    value: { getDevices: async () => [], requestDevice: async () => device, addEventListener() {}, removeEventListener() {} },
  });
};

const MUNBYN = { vendorId: 0x0fe6, productId: 0x811e, manufacturerName: "MUNBYN", productName: "ITPP047" };
const UNKNOWN = { vendorId: 0x1234, productId: 0x5678, productName: "Thermal printer" };

async function open(url: string, usb: typeof MUNBYN | typeof UNKNOWN): Promise<Page> {
  const context = await browser!.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
  const page = await context.newPage();
  await page.addInitScript(installFakeUsb, usb);
  await page.goto(url);
  return page;
}

const sent = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { sent: number }).sent);

const sizes = (page: Page): Promise<{ paper: number; print: number; body: number }> =>
  page.evaluate(() => ({
    paper: document.querySelector(".tt-press > .tt-paper")!.getBoundingClientRect().width,
    print: document.querySelector(".tt-press > .tt-paper canvas")!.getBoundingClientRect().width,
    body: document.querySelector(".tt-press-body")!.getBoundingClientRect().width,
  }));

const pages = (): { name: string; url: string; print: (page: Page) => Promise<void> }[] => [
  { name: "the Story dispenser", url: stories!.url, print: (page) => page.getByRole("button", { name: "Print story" }).click() },
  { name: "the Morning Paper", url: paper!.url, print: (page) => page.locator('[data-testid="print-button"] button').click() },
];

/** The paper size chosen in Printer settings, opening the panel if it is closed. */
async function paperIn(page: Page): Promise<string> {
  const panel = page.locator('[data-testid="printer-settings-panel"]');
  if ((await panel.count()) === 0) await page.getByRole("button", { name: "Printer settings" }).click();
  return panel.locator("select").first().inputValue();
}

describe("Connect a printer", () => {
  for (const which of [0, 1]) {
    it(`${which === 0 ? "the Story dispenser" : "the Morning Paper"}: shows before any print, connects without printing, and recognises the MUNBYN`, async () => {
      const target = pages()[which]!;
      const page = await open(target.url, MUNBYN);
      try {
        const connect = page.getByRole("button", { name: "Connect a printer" });
        await connect.waitFor({ timeout: 20_000 });
        expect(await page.getByRole("button", { name: "Printer settings" }).isVisible()).toBe(true);
        await connect.click();
        await page.locator('[data-testid="connected"]').waitFor({ timeout: 10_000 });
        expect(await page.locator('[data-testid="connected"]').innerText()).toMatch(/ITPP047\s*Connected/);
        expect(await page.locator('[data-testid="recognised"]').innerText()).toBe("Recognised: MUNBYN ITPP047, 80 mm");
        expect(await paperIn(page)).toBe("80");
        await page.waitForTimeout(500);
        expect(await sent(page)).toBe(0);
        await target.print(page);
        await expect.poll(() => sent(page), { timeout: 20_000 }).toBeGreaterThan(0);
      } finally {
        await page.context().close();
      }
    }, 90_000);

    it(`${which === 0 ? "the Story dispenser" : "the Morning Paper"}: an unknown printer is asked which paper before it prints`, async () => {
      const target = pages()[which]!;
      const page = await open(target.url, UNKNOWN);
      try {
        await page.getByRole("button", { name: "Connect a printer" }).click({ timeout: 20_000 });
        await page.getByText("Which paper is in your printer?").waitFor({ timeout: 10_000 });
        expect(await page.getByRole("button", { name: "2 cm width test" }).isVisible()).toBe(true);
        await target.print(page);
        await page.waitForTimeout(800);
        expect(await sent(page)).toBe(0);
        await page.getByRole("group", { name: "Which paper is in your printer?" }).getByRole("button", { name: "80 mm paper" }).click();
        expect(await paperIn(page)).toBe("80");
        await target.print(page);
        await expect.poll(() => sent(page), { timeout: 20_000 }).toBeGreaterThan(0);
        // The choice is remembered for this printer on this device.
        await page.reload();
        await page.getByRole("button", { name: "Connect a printer" }).click({ timeout: 20_000 });
        await page.locator('[data-testid="connected"]').waitFor({ timeout: 10_000 });
        expect(await page.getByText("Which paper is in your printer?").count()).toBe(0);
      } finally {
        await page.context().close();
      }
    }, 90_000);
  }
});

describe("the Story dispenser keys", () => {
  it("a length chooses and stays checked, and nothing prints until Print story", async () => {
    const page = await open(stories!.url, MUNBYN);
    try {
      const one = page.getByRole("radio", { name: "1 minute" });
      await one.waitFor({ timeout: 20_000 });
      expect(await page.getByRole("radio", { name: "5 minutes" }).isChecked()).toBe(true);
      await one.click();
      expect(await one.isChecked()).toBe(true);
      expect(await page.getByRole("radio", { name: "5 minutes" }).isChecked()).toBe(false);
      await page.waitForTimeout(800);
      expect(await page.locator(".tt-paper canvas").count()).toBe(0);
      await page.getByRole("button", { name: "Print story" }).click();
      await page.locator(".tt-paper canvas").first().waitFor({ timeout: 20_000 });
      // receipt-paper-size spec: 58 mm paper is 319 px, its 384-dot print area 264 px.
      const size = await sizes(page);
      expect(Math.abs(size.paper - 319)).toBeLessThanOrEqual(1);
      expect(Math.abs(size.print - 264)).toBeLessThanOrEqual(1);
      expect(Math.abs(size.body - 415)).toBeLessThanOrEqual(1);
      // 80 mm paper is drawn 440 px wide, its 576-dot print area 396 px, and the body is the paper plus 96.
      await page.getByText("Your story is ready to read.").waitFor({ timeout: 40_000 });
      await page.getByRole("button", { name: "Printer settings" }).click();
      await page.getByLabel("Paper size").selectOption("80");
      await page.getByLabel("Print width").selectOption("576");
      await page.getByRole("button", { name: "Print story" }).click();
      await expect.poll(async () => (await sizes(page)).print, { timeout: 20_000 }).toBeGreaterThan(300);
      const wide = await sizes(page);
      expect(Math.abs(wide.paper - 440)).toBeLessThanOrEqual(1);
      expect(Math.abs(wide.print - 396)).toBeLessThanOrEqual(1);
      expect(Math.abs(wide.body - 536)).toBeLessThanOrEqual(1);
    } finally {
      await page.context().close();
    }
  }, 90_000);
});
