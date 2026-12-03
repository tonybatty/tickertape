import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { BLACK_SLOWDOWN, MIN_STEP_MS, STEP_ROWS } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { arbDocument, arbProfile, printDocument } from "./screen-helpers.js";

// Feature: browser-printing, Property 9: The paper feeds at the set speed
// Validates: Requirements 6.4, 6.11
//
// Changed in press-slot (Requirement 2): the feed is in steps of 32 rows, each waits at least 70 ms and longer on black.
// Before: the total was height / speed within one 16-row step. Now it is at least height / speed, and at most every step
// at the floor and solid black (3.2 times).

describe("Property 9: The paper feeds at the set speed", () => {
  test("the total time slept is at least height / feedDotsPerSecond and at most every step at the floor and solid black", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const clock = createFakeClock();
        const printed = await printDocument({ document, profile, clock });
        const dotsPerSecond = profile.web.feedDotsPerSecond;
        const seconds = clock.totalMs() / 1000;
        expect(printed.state.kind).toBe("done");
        expect(seconds).toBeGreaterThanOrEqual(printed.bitmap.height / dotsPerSecond - 1e-6);
        const stepMs = Math.max(MIN_STEP_MS, (STEP_ROWS / dotsPerSecond) * 1000) * (1 + BLACK_SLOWDOWN);
        expect(seconds).toBeLessThanOrEqual((Math.ceil(printed.bitmap.height / STEP_ROWS) * stepMs) / 1000 + 1e-6);
        for (const ms of clock.sleeps) expect(ms).toBeLessThanOrEqual(stepMs + 1e-9);
      }),
      { numRuns: 100 },
    );
  });
});
