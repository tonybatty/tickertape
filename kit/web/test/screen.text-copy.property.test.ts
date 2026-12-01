import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { SCREEN_TEXT, readerLines, type ScreenPrinter } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createGatedClock } from "./gated-clock.js";
import { arbDocument, arbProfile, printDocument, withTimeout } from "./screen-helpers.js";

// Feature: browser-printing, Property 32: The text copy is there before the paper moves and does not change
// Validates: Requirements 8.4, 20.10. The Control half is tested in task 13.

describe("Property 32: The text copy is there before the paper moves and does not change", () => {
  test("onReady reports plainText before the first send, and readerLines is the same animated, skipped and reduced", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const animated = await printDocument({ document, profile, clock: createFakeClock() });

        let printerRef: ScreenPrinter | undefined;
        const skipped = await withTimeout(
          printDocument({
            document,
            profile,
            clock: createGatedClock({ onStuck: () => void Promise.resolve().then(() => printerRef!.finishFeed()) }),
            prepare: (printer) => void (printerRef = printer),
          }),
        );
        const reduced = await printDocument({ document, profile, clock: createFakeClock(), reducedMotion: () => true });

        for (const printed of [animated, skipped, reduced]) {
          expect(printed.readyBeforeFirstSend).toBe(true);
          expect(typeof printed.plainText).toBe("string");
          expect(readerLines(printed.plainText, SCREEN_TEXT)).toEqual(readerLines(animated.plainText, SCREEN_TEXT));
        }
        expect(readerLines(animated.plainText, SCREEN_TEXT).length).toBeGreaterThan(0);
      }),
      { numRuns: 100 },
    );
  });
});
