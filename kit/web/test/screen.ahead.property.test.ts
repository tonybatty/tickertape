import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { createScreenPrinter, toEscposProfile, type Transport } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";
import { arbDocument, arbProfile, paperRows, printDocument, webProfile } from "./screen-helpers.js";

// Feature: browser-printing, Property 8: The screen paper never runs ahead of the bytes
// Validates: Requirements 6.3, 6.4, 6.5, 6.7

describe("Property 8: The screen paper never runs ahead of the bytes", () => {
  test("after every paintTile the visible rows are at most the Paper_Rows of the consumed bytes, and shownRows never decreases", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const samples: { visible: number; consumed: number; shown: number }[] = [];
        const printed = await printDocument({
          document,
          profile,
          clock: createFakeClock(),
          prepare: (printer, surface) => {
            surface.onPaint = () =>
              void samples.push({ visible: surface.totalVisibleRows(), consumed: printer.consumedBytes(), shown: printer.shownRows() });
          },
        });
        expect(printed.state.kind).toBe("done");
        expect(samples.length).toBeGreaterThan(0);
        let lastShown = 0;
        for (const sample of samples) {
          expect(sample.visible).toBeLessThanOrEqual(paperRows(printed.bytes, sample.consumed, profile));
          expect(sample.shown).toBeGreaterThanOrEqual(lastShown);
          lastShown = sample.shown;
        }
      }),
      { numRuns: 100 },
    );
  });

  test("when the sender stops after K chunks the paper stops at the rows of those chunks", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.integer({ min: 0, max: 5 }), async (document, profile, stopAfter) => {
        const printed = await printDocument({
          document,
          profile,
          clock: createFakeClock(),
          wrap: (printer): Transport => {
            let sent = 0;
            return {
              id: printer.id,
              open: () => printer.open(),
              send: async (chunk) =>
                sent++ >= stopAfter ? { ok: false, reason: "write-failed", acceptedBytes: printer.consumedBytes() } : printer.send(chunk),
              close: () => printer.close(),
            };
          },
        });
        const consumed = Math.min(stopAfter * profile.web.chunkBytes, printed.bytes.length);
        expect(printed.printer.consumedBytes()).toBe(consumed);
        expect(printed.printer.shownRows()).toBe(paperRows(printed.bytes, consumed, profile));
        expect(printed.surface.totalVisibleRows()).toBe(printed.printer.shownRows());
        expect(printed.printer.shownRows()).toBeLessThanOrEqual(printed.bitmap.height);
        // The last 3 bytes are the cut, so a job short of them has not drawn its last row.
        if (consumed < printed.bytes.length - 3) expect(printed.printer.shownRows()).toBeLessThan(printed.bitmap.height);
        if (consumed < printed.bytes.length) expect(printed.state.kind).toBe("failed");
        else expect(printed.state.kind).toBe("done");
      }),
      { numRuns: 100 },
    );
  });

  test("corrupt bytes stop the paper where it is and send returns draw-failed", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, fc.constantFrom(384 as const, 512 as const, 576 as const), async (document, width) => {
        const profile = webProfile({ width });
        const clean = await printDocument({ document, profile, clock: createFakeClock() });
        const device = toEscposProfile(profile);
        if (!device.ok) throw new Error("profile");
        const stride = width / 8;
        // ESC @, the head feed (ESC J, three bytes, real-paper), then the first Band: 8 header bytes and its rows.
        const firstBand = 2 + 3 + 8 + stride * Math.min(device.profile.escpos.bandRows, clean.bitmap.height);

        const surface = createMemorySurface();
        const printer = createScreenPrinter({ surface, profile, clock: createFakeClock() });
        expect((await printer.open()).ok).toBe(true);
        expect((await printer.send(clean.bytes.slice(0, firstBand))).ok).toBe(true);
        const rows = printer.shownRows();
        const visible = surface.totalVisibleRows();
        const bad = await printer.send(Uint8Array.of(0xff, 0x00, 0x13));
        expect(bad).toEqual({ ok: false, reason: "draw-failed", acceptedBytes: firstBand });
        expect(printer.shownRows()).toBe(rows);
        expect(surface.totalVisibleRows()).toBe(visible);
        expect(printer.consumedBytes()).toBe(firstBand);
      }),
      { numRuns: 100 },
    );
  });

});
