import { describe, expect, it } from "vitest";
import { MISSING_BROWSER, launchChromium } from "./harness.js";

describe("launchChromium", () => {
  it("turns a missing browser into the install message", async () => {
    await expect(
      launchChromium(async () => {
        throw new Error("Executable doesn't exist at /x");
      }),
    ).rejects.toThrow(MISSING_BROWSER);
    expect(MISSING_BROWSER).toBe("Chromium for Playwright is not installed. Run: pnpm exec playwright install chromium, then run pnpm test again.");
  });

  it("passes any other error on unchanged", async () => {
    const other = new Error("Something else broke");
    await expect(
      launchChromium(async () => {
        throw other;
      }),
    ).rejects.toBe(other);
  });
});
