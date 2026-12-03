import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Night 2 fix 7. A fresh visitor to the release build gets Dark tales on, and the deployed build shows its stamp.
const COMMIT = "3f9a2c1" + "0".repeat(33);

let browser: Browser;
let app: BuiltApp;
let server: { url: string; close(): Promise<void> };

beforeAll(async () => {
  browser = await launchChromium();
  app = await buildApp({ TICKERTAPE_RELEASE: "1", TICKERTAPE_COMMIT: COMMIT, TICKERTAPE_COMMIT_DATE: "2026-12-03" });
  server = await startPreview(app.outDir);
}, 180_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await server?.close().catch(() => undefined);
  await app?.remove().catch(() => undefined);
});

describe("a fresh release build", () => {
  it("opens with Dark tales on and shows the build stamp", async () => {
    const guarded = await newGuardedContext(browser, { viewport: { width: 390, height: 844 } });
    const page = await guarded.context.newPage();
    await page.goto(server.url);
    await page.waitForSelector(".dark-switch");
    expect(await page.locator(".dark-switch").getAttribute("aria-checked")).toBe("true");
    expect(await page.locator("[data-build-version]").innerText()).toBe("Build 3f9a2c1, 3 December 2026");
    await guarded.context.close();
  }, 60_000);
});
