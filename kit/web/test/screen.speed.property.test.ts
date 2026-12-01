import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { createFakeClock } from "./fake-clock.js";
import { arbDocument, arbProfile, printDocument } from "./screen-helpers.js";

// Feature: browser-printing, Property 9: The paper feeds at the set speed
// Validates: Requirements 6.4, 6.11

describe("Property 9: The paper feeds at the set speed", () => {
  test("the total time slept is height / feedDotsPerSecond, within one step of 16 rows", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const clock = createFakeClock();
        const printed = await printDocument({ document, profile, clock });
        const dotsPerSecond = profile.web.feedDotsPerSecond;
        const seconds = clock.totalMs() / 1000;
        expect(printed.state.kind).toBe("done");
        expect(Math.abs(seconds - printed.bitmap.height / dotsPerSecond)).toBeLessThanOrEqual(16 / dotsPerSecond);
        for (const ms of clock.sleeps) expect(ms).toBeLessThanOrEqual((16 / dotsPerSecond) * 1000 + 1e-9);
      }),
      { numRuns: 100 },
    );
  });
});
