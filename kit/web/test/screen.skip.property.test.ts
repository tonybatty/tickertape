import fc from "fast-check";
import { describe, expect, test } from "vitest";
import type { ScreenPrinter } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createGatedClock } from "./gated-clock.js";
import { arbDocument, arbProfile, paperRows, printDocument, withTimeout } from "./screen-helpers.js";

// Feature: browser-printing, Property 28: Finishing the feed changes the drawing and nothing else
// Validates: Requirements 20.3, 20.4, 20.5, 20.6

describe("Property 28: Finishing the feed changes the drawing and nothing else", () => {
  test("a call after the Nth sleep request ends the run, with the same bytes, results and Tiles as the baseline", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.nat(), async (document, profile, pick) => {
        // The baseline: the same Job, never skipped, on the fake Clock.
        const baseClock = createFakeClock();
        const baseline = await printDocument({ document, profile, clock: baseClock });
        const sleepCount = baseClock.sleeps.length;
        expect(sleepCount).toBeGreaterThan(0);
        const n = 1 + (pick % sleepCount);

        // The skipped run. The first n - 1 sleeps settle. The nth never settles, so only finishFeed() can end it.
        let printerRef: ScreenPrinter | undefined;
        const answers: boolean[] = [];
        const samples: { visible: number; consumed: number }[] = [];
        const gated = createGatedClock({
          settleFirst: n - 1,
          onStuck: () => void Promise.resolve().then(() => answers.push(printerRef!.finishFeed())),
        });
        const skipped = await withTimeout(
          printDocument({
            document,
            profile,
            clock: gated,
            prepare: (printer, surface) => {
              printerRef = printer;
              surface.onPaint = () => void samples.push({ visible: surface.totalVisibleRows(), consumed: printer.consumedBytes() });
            },
          }),
        );

        expect(answers).toEqual([true]);
        expect(skipped.state).toEqual(baseline.state);
        expect(skipped.sends).toEqual(baseline.sends);
        expect(skipped.bytes).toEqual(baseline.bytes);
        expect(skipped.printer.consumedBytes()).toBe(baseline.printer.consumedBytes());
        expect(skipped.printer.shownRows()).toBe(baseline.printer.shownRows());
        expect(skipped.surface.joined()).toEqual(baseline.surface.joined());
        // No sleep is requested after the call.
        expect(gated.sleeps).toHaveLength(n);
        for (const sample of samples) expect(sample.visible).toBeLessThanOrEqual(paperRows(skipped.bytes, sample.consumed, profile));

        // A call after runJob returns gives false and changes nothing.
        const calls = skipped.surface.calls.length;
        expect(skipped.printer.finishFeed()).toBe(false);
        expect(skipped.surface.calls).toHaveLength(calls);
      }),
      { numRuns: 100 },
    );
  });

  test("a call made before open() does not carry into the next Job", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const baseClock = createFakeClock();
        await printDocument({ document, profile, clock: baseClock });

        const clock = createFakeClock();
        const answers: boolean[] = [];
        const printed = await printDocument({
          document,
          profile,
          clock,
          prepare: (printer) => void answers.push(printer.finishFeed()),
        });
        expect(answers).toEqual([false]);
        expect(clock.sleeps).toEqual(baseClock.sleeps);
        expect(printed.state.kind).toBe("done");
      }),
      { numRuns: 100 },
    );
  });
});
