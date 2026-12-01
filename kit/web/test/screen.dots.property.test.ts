import { diffBitmaps } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { createFakeClock } from "./fake-clock.js";
import { arbDocument, arbProfile, printDocument } from "./screen-helpers.js";

// Feature: browser-printing, Property 10: The screen shows the dots that would print
// Validates: Requirements 6.3, 6.6

describe("Property 10: The screen shows the dots that would print", () => {
  test("the joined Tiles equal the original Bitmap dot for dot and shownRows is its height", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const printed = await printDocument({ document, profile, clock: createFakeClock() });
        expect(printed.state.kind).toBe("done");
        const joined = printed.surface.joined();
        expect(diffBitmaps(joined, printed.bitmap)).toEqual({ equal: true, differing: 0 });
        expect(printed.printer.shownRows()).toBe(printed.bitmap.height);
        expect(printed.printer.consumedBytes()).toBe(printed.bytes.length);
      }),
      { numRuns: 100 },
    );
  });
});
