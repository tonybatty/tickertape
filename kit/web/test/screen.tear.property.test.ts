import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { createScreenPrinter, runJob, type ScreenPrinter, type Transport } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createGatedClock } from "./gated-clock.js";
import { createMemorySurface, type MemorySurface } from "./memory-surface.js";
import { arbDocument, arbProfile, printDocument, webProfile } from "./screen-helpers.js";

// Feature: browser-printing, Property 11: Tear-off works only on a stopped slip
// Validates: Requirement 6.9

const stopAfter = (limit: number) =>
  (printer: ScreenPrinter): Transport => {
    let sent = 0;
    return {
      id: printer.id,
      open: () => printer.open(),
      send: async (chunk) => (sent++ >= limit ? { ok: false, reason: "write-failed", acceptedBytes: printer.consumedBytes() } : printer.send(chunk)),
      close: () => printer.close(),
    };
  };

describe("Property 11: Tear-off works only on a stopped slip", () => {
  test("tearOff is false while a send waits, and true once, with one detach, when the paper has stopped", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.integer({ min: 1, max: 6 }), async (document, profile, limit) => {
        let printerRef: ScreenPrinter | undefined;
        let surfaceRef: MemorySurface | undefined;
        let heard = 0;
        const duringFeed: { tear: boolean; detaches: number }[] = [];
        // The first sleep never settles until finishFeed. Ask for a tear-off at that moment.
        const clock = createGatedClock({
          onStuck: () => {
            duringFeed.push({ tear: printerRef!.tearOff(), detaches: surfaceRef!.detachCount() });
            void Promise.resolve().then(() => printerRef!.finishFeed());
          },
        });
        const printed = await printDocument({
          document,
          profile,
          clock,
          prepare: (printer, surface) => {
            printerRef = printer;
            surfaceRef = surface;
            printer.onTear(() => void heard++);
          },
          wrap: stopAfter(limit),
        });
        expect(duringFeed).toEqual([{ tear: false, detaches: 0 }]);
        expect(heard).toBe(0);
        expect(["done", "failed"]).toContain(printed.state.kind);

        const calls = printed.surface.calls.length;
        expect(printed.printer.tearOff()).toBe(true);
        expect(printed.surface.detachCount()).toBe(1);
        expect(heard).toBe(1);
        expect(printed.surface.calls.length).toBe(calls + 1);
        expect(printed.printer.tearOff()).toBe(false);
        expect(printed.surface.detachCount()).toBe(1);
        expect(heard).toBe(1);
      }),
      { numRuns: 100 },
    );
  });

  test("tearOff is false before open and while open and unfinished, and a new open allows another tear", async () => {
    const surface = createMemorySurface();
    const printer = createScreenPrinter({ surface, profile: webProfile(), clock: createFakeClock() });
    expect(printer.tearOff()).toBe(false);
    const document = { version: CURRENT_VERSION, parts: [{ name: "textLine", text: [{ text: "hi", bold: false }] }] } as unknown as ReceiptDocument;
    const run = () => runJob({ document, profile: webProfile(), transport: printer, onState: () => {} });
    expect((await run()).kind).toBe("done");
    expect(printer.tearOff()).toBe(true);
    expect((await printer.open()).ok).toBe(true);
    expect(printer.tearOff()).toBe(false);
    expect((await run()).kind).toBe("done");
    expect(printer.tearOff()).toBe(true);
    expect(surface.detachCount()).toBe(2);
  });
});
