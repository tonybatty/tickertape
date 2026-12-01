import fc from "fast-check";
import { describe, expect, test } from "vitest";
import type { ScreenPrinter, Transport } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createGatedClock } from "./gated-clock.js";
import { arbDocument, arbProfile, printDocument, withTimeout } from "./screen-helpers.js";

// Feature: browser-printing, Property 29: A tap with nothing feeding does nothing
// Validates: Requirements 20.6, 20.9. The USB half of Requirement 20.9 is tested in task 13.

describe("Property 29: A tap with nothing feeding does nothing", () => {
  test("false and no change before open(), after done, and a second time", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        let before: boolean | undefined;
        const printed = await printDocument({
          document,
          profile,
          clock: createFakeClock(),
          prepare: (printer, surface) => {
            before = printer.finishFeed();
            expect(surface.calls).toEqual([]);
          },
        });
        expect(before).toBe(false);
        expect(printed.state.kind).toBe("done");
        const calls = printed.surface.calls.length;
        const shown = printed.printer.shownRows();
        const consumed = printed.printer.consumedBytes();
        expect(printed.printer.finishFeed()).toBe(false);
        expect(printed.printer.finishFeed()).toBe(false);
        expect(printed.surface.calls).toHaveLength(calls);
        expect(printed.printer.shownRows()).toBe(shown);
        expect(printed.printer.consumedBytes()).toBe(consumed);
      }),
      { numRuns: 100 },
    );
  });

  test("false after a failure", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const printed = await printDocument({
          document,
          profile,
          clock: createFakeClock(),
          wrap: (printer): Transport => ({
            id: printer.id,
            open: () => printer.open(),
            send: async () => ({ ok: false, reason: "write-failed", acceptedBytes: 0 }),
            close: () => printer.close(),
          }),
        });
        expect(printed.state.kind).toBe("failed");
        const calls = printed.surface.calls.length;
        expect(printed.printer.finishFeed()).toBe(false);
        expect(printed.surface.calls).toHaveLength(calls);
      }),
      { numRuns: 100 },
    );
  });

  test("true once for a Job that was feeding, then false", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        let printerRef: ScreenPrinter | undefined;
        const answers: boolean[] = [];
        const clock = createGatedClock({
          onStuck: () =>
            void Promise.resolve().then(() => {
              answers.push(printerRef!.finishFeed(), printerRef!.finishFeed());
            }),
        });
        const printed = await withTimeout(printDocument({ document, profile, clock, prepare: (printer) => void (printerRef = printer) }));
        expect(answers).toEqual([true, false]);
        expect(printed.state.kind).toBe("done");
      }),
      { numRuns: 100 },
    );
  });
});
