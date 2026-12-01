import fc from "fast-check";
import { describe, expect, test } from "vitest";
import type { Transport } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import type { MemorySurface } from "./memory-surface.js";
import { arbDocument, arbProfile, printDocument } from "./screen-helpers.js";

// Feature: browser-printing, Property 30: Reduced motion never animates
// Validates: Requirements 20.7, 20.8

describe("Property 30: Reduced motion never animates", () => {
  test("no sleep, at most one paint for each Tile each send, and the same bytes, results and Tiles as an animated Job", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, async (document, profile) => {
        const animated = await printDocument({ document, profile, clock: createFakeClock() });

        const clock = createFakeClock();
        const paintsPerSend: string[][] = [];
        let surfaceRef: MemorySurface | undefined;
        const reduced = await printDocument({
          document,
          profile,
          clock,
          reducedMotion: () => true,
          prepare: (_printer, surface) => void (surfaceRef = surface),
          wrap: (printer): Transport => ({
            id: printer.id,
            open: () => printer.open(),
            send: async (chunk) => {
              const before = surfaceRef!.calls.length;
              const result = await printer.send(chunk);
              paintsPerSend.push(surfaceRef!.calls.slice(before).filter((call) => call.startsWith("paint ")));
              return result;
            },
            close: () => printer.close(),
          }),
        });

        expect(clock.sleeps).toEqual([]);
        for (const paints of paintsPerSend) {
          const tiles = paints.map((call) => call.split(" ")[1]);
          expect(new Set(tiles).size).toBe(tiles.length);
        }
        expect(reduced.state).toEqual(animated.state);
        expect(reduced.sends).toEqual(animated.sends);
        expect(reduced.bytes).toEqual(animated.bytes);
        expect(reduced.printer.consumedBytes()).toBe(animated.printer.consumedBytes());
        expect(reduced.surface.joined()).toEqual(animated.surface.joined());
      }),
      { numRuns: 100 },
    );
  });

  test("absent or false animates", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.boolean(), async (document, profile, give) => {
        const clock = createFakeClock();
        await printDocument({ document, profile, clock, ...(give ? { reducedMotion: () => false } : {}) });
        expect(clock.sleeps.length).toBeGreaterThan(0);
      }),
      { numRuns: 100 },
    );
  });

  test("the setting is read at open(): a change in the middle of a Job has no effect until the next open()", async () => {
    await fc.assert(
      fc.asyncProperty(arbDocument, arbProfile, fc.boolean(), async (document, profile, startReduced) => {
        const baseClock = createFakeClock();
        await printDocument({ document, profile, clock: baseClock });

        let value = startReduced;
        let reads = 0;
        const clock = createFakeClock();
        let sent = 0;
        const printed = await printDocument({
          document,
          profile,
          clock,
          reducedMotion: () => {
            reads++;
            return value;
          },
          wrap: (printer): Transport => ({
            id: printer.id,
            open: () => printer.open(),
            send: async (chunk) => {
              const result = await printer.send(chunk);
              if (sent++ === 0) value = !value;
              return result;
            },
            close: () => printer.close(),
          }),
        });
        expect(reads).toBe(1);
        if (startReduced) expect(clock.sleeps).toEqual([]);
        else expect(clock.sleeps).toEqual(baseClock.sleeps);
        expect(printed.state.kind).toBe("done");

        // The next open() reads it again.
        value = true;
        expect((await printed.printer.open()).ok).toBe(true);
        expect(reads).toBe(2);
      }),
      { numRuns: 100 },
    );
  });
});
