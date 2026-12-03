import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Night 2 fix 7 (job 1.3). A fresh visitor to the release build gets the Daily Haunt on, and the deployed build shows its stamp.
// Every host but 127.0.0.1 is blocked.
let app: { url: string; stop(): Promise<void> } | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  process.env["TICKERTAPE_RELEASE"] = "1";
  process.env["TICKERTAPE_COMMIT"] = "3f9a2c1" + "0".repeat(33);
  process.env["TICKERTAPE_COMMIT_DATE"] = "2026-12-03";
  try {
    app = await startApp();
  } finally {
    delete process.env["TICKERTAPE_RELEASE"];
    delete process.env["TICKERTAPE_COMMIT"];
    delete process.env["TICKERTAPE_COMMIT_DATE"];
  }
  browser = await launchChromium();
}, 120_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await app?.stop().catch(() => undefined);
});

describe("a fresh release build of the Morning Paper", () => {
  it("opens with the Daily Haunt on and shows the build stamp", async () => {
    const context = await browser!.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", serviceWorkers: "block" });
    await context.route("**/*", (route) => (new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()));
    const page = await context.newPage();
    await page.goto(app!.url);
    await page.getByRole("button", { name: "Print paper" }).waitFor();
    expect(await page.getByRole("switch", { name: /Daily Haunt/ }).getAttribute("aria-checked")).toBe("true");
    expect(await page.locator(".desk.haunt").count()).toBe(1);
    expect(await page.locator("[data-build-version]").innerText()).toBe("Build 3f9a2c1, 3 December 2026");
    await context.close();
  }, 60_000);
});
