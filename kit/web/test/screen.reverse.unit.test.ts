import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { STEP_ROWS } from "../src/feed-step.js";
import { TILE_ROWS } from "../src/geometry.js";
import { createFakeClock } from "./fake-clock.js";
import { printDocument, webProfile } from "./screen-helpers.js";

// Feature: downward-feed. Property 1: the screen feeds in reverse (Requirement 1.3).
// Property 2: the bytes are the same, top to bottom (Requirement 5.1). Property 7: reduced motion (Requirement 4.3).

const receipt = (lines: number): ReceiptDocument =>
  ({ version: CURRENT_VERSION, parts: Array.from({ length: lines }, (_, i) => ({ name: "textLine", text: [{ text: `Line ${i} of the paper`, bold: false }] })) }) as unknown as ReceiptDocument;

const doc = receipt(130);

describe("the reverse feed", () => {
  test("rows come out from the bottom: reveal grows in steps of 32 rows from 0 to the whole receipt, last tiles first", async () => {
    const printed = await printDocument({ document: doc, profile: webProfile(), clock: createFakeClock(), totalRows: true, finalBitmap: true });
    const total = printed.bitmap.height;
    expect(total).toBeGreaterThan(TILE_ROWS);
    const reveals = printed.surface.calls.filter((c) => c.startsWith("reveal ")).map((c) => Number(c.slice(7)));
    expect(reveals[0]).toBe(0);
    expect(reveals.at(-1)).toBe(total);
    for (let i = 1; i < reveals.length; i++) {
      expect(reveals[i]!).toBeGreaterThan(reveals[i - 1]!);
      expect(reveals[i]! - reveals[i - 1]!).toBeLessThanOrEqual(STEP_ROWS);
    }
    const painted = printed.surface.calls.filter((c) => c.startsWith("paint ")).map((c) => Number(c.split(" ")[1]));
    expect(painted[0]).toBe(Math.ceil(total / TILE_ROWS) - 1);
    expect([...painted].sort((a, b) => b - a)).toEqual(painted);
  });

  test("after the last step the screen holds the finished receipt, row for row", async () => {
    const printed = await printDocument({ document: doc, profile: webProfile(), clock: createFakeClock(), totalRows: true, finalBitmap: true });
    const joined = printed.surface.joined();
    expect(joined.height).toBe(printed.bitmap.height);
    expect(Array.from(joined.data)).toEqual(Array.from(printed.bitmap.data));
    expect(printed.surface.revealed()).toBe(printed.bitmap.height);
  });

  test("the bytes the printer takes are the document's bytes, top to bottom, with or without the reverse feed", async () => {
    const forward = await printDocument({ document: doc, profile: webProfile(), clock: createFakeClock(), totalRows: true });
    const reverse = await printDocument({ document: doc, profile: webProfile(), clock: createFakeClock(), totalRows: true, finalBitmap: true });
    expect(Array.from(reverse.bytes)).toEqual(Array.from(forward.bytes));
    expect(reverse.printer.consumedBytes()).toBe(reverse.bytes.length);
    expect(reverse.printer.consumedBytes()).toBe(forward.printer.consumedBytes());
    expect(reverse.state).toEqual(forward.state);
  });

  test("the waits are the same steps as the forward feed", async () => {
    const a = createFakeClock();
    const b = createFakeClock();
    await printDocument({ document: receipt(20), profile: webProfile(), clock: a, totalRows: true });
    await printDocument({ document: receipt(20), profile: webProfile(), clock: b, totalRows: true, finalBitmap: true });
    expect(b.sleeps).toHaveLength(a.sleeps.length);
    for (const ms of b.sleeps) expect(ms).toBeGreaterThanOrEqual(0);
  });

  test("with reduced motion the whole receipt shows at once and nothing waits", async () => {
    const clock = createFakeClock();
    const printed = await printDocument({ document: doc, profile: webProfile(), clock, reducedMotion: () => true, totalRows: true, finalBitmap: true });
    expect(clock.sleeps).toEqual([]);
    expect(printed.surface.revealed()).toBe(printed.bitmap.height);
    expect(printed.surface.joined().height).toBe(printed.bitmap.height);
  });
});
