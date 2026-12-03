import { CURRENT_VERSION, type Bitmap, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { canvasSurface } from "../src/dom/index.js";
import {
  GENERIC_58MM,
  MUNBYN_ITPP047,
  PRESS_FEED_DOTS_PER_SECOND,
  PRESS_FEED_LONGEST_SECONDS,
  createScreenPrinter,
  runJob,
  stepShares,
} from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";

// Feature: press-feeding, Properties 1 to 4: one feed speed, the longest feed, the total given to the Surface, reduced motion.
// Validates: Requirements 1.2, 1.3, 1.4, 1.5, 4.1

/** A receipt of `lines` text lines. */
function receipt(lines: number): ReceiptDocument {
  const parts = Array.from({ length: lines }, (_, i) => ({ name: "textLine", text: [{ text: `Line ${i} of the paper`, bold: false }] }));
  return { version: CURRENT_VERSION, parts } as unknown as ReceiptDocument;
}

/** Prints one receipt the way `usePrinting` does: the total rows go to the printer when the job is ready. */
async function print(lines: number, o: { reduced?: boolean; profile?: typeof MUNBYN_ITPP047 } = {}) {
  const profile = o.profile ?? MUNBYN_ITPP047;
  const clock = createFakeClock();
  const surface = createMemorySurface();
  const printer = createScreenPrinter({ surface, profile, clock, reducedMotion: () => o.reduced === true });
  let rows = 0;
  await runJob({
    document: receipt(lines),
    profile,
    transport: printer,
    onState: () => {},
    onReady: (ready) => {
      rows = ready.bitmap.height;
      printer.setTotalRows(rows);
      printer.setBlackShares(stepShares(ready.bitmap));
    },
  });
  return { rows, seconds: clock.totalMs() / 1000, surface, sleeps: clock.sleeps };
}

describe("Property 1: One feed speed", () => {
  test("both web profiles take PRESS_FEED_DOTS_PER_SECOND", () => {
    expect(MUNBYN_ITPP047.web.feedDotsPerSecond).toBe(PRESS_FEED_DOTS_PER_SECOND);
    expect(GENERIC_58MM.web.feedDotsPerSecond).toBe(PRESS_FEED_DOTS_PER_SECOND);
  });

  test("a full Morning Paper of 35 cm (2,800 dots at 8 dots a millimetre) feeds in 6 to 10 seconds", () => {
    const seconds = 2800 / PRESS_FEED_DOTS_PER_SECOND;
    expect(seconds).toBeGreaterThanOrEqual(6);
    expect(seconds).toBeLessThanOrEqual(10);
  });

  // Changed in press-slot (Requirement 2): steps are 32 rows and slow down on black, so the time is at least the plain time
  // (rows / speed) and, for this text receipt, a little over it. Before: within one 16-row step of the plain time.
  test("a receipt of about 2,800 rows takes 7 to 10 seconds on the clock, longer than the plain time", async () => {
    const printed = await print(100);
    expect(printed.rows).toBeGreaterThan(2000);
    const plain = printed.rows / PRESS_FEED_DOTS_PER_SECOND;
    expect(printed.seconds).toBeGreaterThan(plain);
    expect(printed.seconds).toBeLessThanOrEqual(10);
  });
});

describe("Property 2: The longest feed", () => {
  // Changed in press-slot (Requirement 2.4): the longest feed is exact, not "plus one step". The extra time of black steps is taken from blank steps.
  test("a very long receipt takes exactly the longest feed", async () => {
    const printed = await print(900);
    expect(printed.rows / PRESS_FEED_DOTS_PER_SECOND).toBeGreaterThan(PRESS_FEED_LONGEST_SECONDS);
    expect(printed.seconds).toBeCloseTo(PRESS_FEED_LONGEST_SECONDS, 6);
  });
});

describe("Property 3: The Surface gets the total", () => {
  test("surface.begin gets totalRows equal to the bitmap height", async () => {
    const printed = await print(40);
    expect(printed.surface.begins[0]).toMatchObject({ totalRows: printed.rows });
  });

  test("a canvas Surface makes every canvas at its final height before the first row is painted", () => {
    const canvases: { width: number; height: number; style: Record<string, string> }[] = [];
    const doc = {
      createElement: () => {
        const canvas = {
          width: 0,
          height: 0,
          style: {} as Record<string, string>,
          getContext: () => ({
            createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
            putImageData: () => undefined,
          }),
        };
        canvases.push(canvas);
        return canvas;
      },
    };
    const added: unknown[] = [];
    const container = { clientWidth: 640, appendChild: (c: unknown) => added.push(c), removeChild: () => undefined, setAttribute: () => undefined, removeAttribute: () => undefined };
    const surface = canvasSurface(container, doc as never, 1);
    surface.begin({ widthDots: 576, marginLeftDots: 32, marginRightDots: 32, totalRows: 2800 });
    expect(canvases.map((c) => c.height)).toEqual([2000, 800]);
    expect(added).toHaveLength(2);
    expect(canvases[0]!.style.height).toBe("2000px");
    const tile: Bitmap = { width: 576, height: 16, data: new Uint8Array(72 * 16) };
    surface.paintTile(0, tile, 16);
    expect(canvases).toHaveLength(2);
    expect(canvases[0]!.height).toBe(2000);
  });

  test("onFeed gets the bottom of the newest row in CSS pixels", () => {
    const bottoms: number[] = [];
    const doc = {
      createElement: () => ({
        width: 0,
        height: 0,
        style: {} as Record<string, string>,
        getContext: () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: () => undefined }),
      }),
    };
    const container = { clientWidth: 640, appendChild: () => undefined, removeChild: () => undefined, setAttribute: () => undefined, removeAttribute: () => undefined };
    const surface = canvasSurface(container, doc as never, 1, (bottom) => bottoms.push(bottom));
    surface.begin({ widthDots: 576, marginLeftDots: 32, marginRightDots: 32, totalRows: 2800 });
    surface.paintTile(1, { width: 576, height: 100, data: new Uint8Array(72 * 100) }, 100);
    expect(bottoms).toEqual([2100]);
  });
});

describe("Property 4: Reduced motion shows all", () => {
  test("no sleep, every row on the Surface after the job", async () => {
    const printed = await print(100, { reduced: true });
    expect(printed.sleeps).toEqual([]);
    expect(printed.surface.totalVisibleRows()).toBe(printed.rows);
  });
});
