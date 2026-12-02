import type { Browser } from "playwright";
import { describe, expect, test } from "vitest";
import { BROWSER_MISSING_MESSAGE, launchOrExplain } from "./helpers/launch";

// Feature: site, Property 15: A missing browser gives a clear message
// Validates: Requirements 10.4
describe("Property 15: a missing browser gives a clear message", () => {
  test("a missing browser file gives the message and hides the raw error", async () => {
    const raw = "browserType.launch: Executable doesn't exist at /somewhere/chrome";
    const error = (await launchOrExplain(() => Promise.reject(new Error(raw))).catch((e: unknown) => e)) as Error;
    expect(error.message).toBe(BROWSER_MISSING_MESSAGE);
    expect(error.message).toContain("pnpm --filter @tickertape/site exec playwright install chromium");
    expect(error.message).not.toContain("somewhere");
    expect(error.message).not.toContain("Executable doesn't exist");
  });

  test("any other error comes through unchanged", async () => {
    const other = new Error("other");
    const error = await launchOrExplain(() => Promise.reject(other)).catch((e: unknown) => e);
    expect(error).toBe(other);
  });

  test("a browser comes through", async () => {
    const fake = { fake: true } as unknown as Browser;
    expect(await launchOrExplain(() => Promise.resolve(fake))).toBe(fake);
  });
});
