// Feature: morning-paper, Property 16: The sudoku picture is exact and big enough
import { CURRENT_VERSION, getDot, pngDriver, render, layout, PROFILE_80MM, validateDeviceProfile, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { addDays } from "../../src/receipt/date.js";
import { DIGIT_HEIGHT, DIGIT_WIDTH } from "../../src/receipt/digits.js";
import { digitScale, drawSolution, drawSudoku, toImageData } from "../../src/receipt/sudoku-image.js";
import { puzzleFor } from "../../src/receipt/sudoku.js";
import { PROFILES } from "../support.js";

const device = validateDeviceProfile(PROFILE_80MM);
const dateArb = fc.integer({ min: 0, max: 3000 }).map((n) => addDays("2026-01-01", n));

describe("Property 16: The sudoku picture is exact and big enough", () => {
  it("fits, has the right squares and lines, and keeps digits inside", () => {
    fc.assert(
      fc.property(dateArb, fc.constantFrom(...PROFILES), (date, profile) => {
        const ctx = realKit.contextFor(profile.printer);
        if (!ctx.ok) throw new Error("profile");
        const width = ctx.context.contentWidth;
        const puzzle = puzzleFor(date);
        const { bitmap, cell, geometry } = drawSudoku(puzzle, width);
        expect(bitmap.width).toBeLessThanOrEqual(width);
        if (width === 384) expect(cell).toBe(40);
        else expect(cell).toBeLessThanOrEqual(48);
        // Lines: 3 dots at the box edges, 1 dot between squares, read across the top row of squares.
        const y = geometry.starts[0]! + 1;
        let x = 0;
        for (let i = 0; i <= 9; i++) {
          const w = i % 3 === 0 ? 3 : 1;
          for (let k = 0; k < w; k++) expect(getDot(bitmap, x + k, y)).toBe(1);
          if (i < 9) expect(getDot(bitmap, x + w, y)).toBe(0);
          x += w + cell;
        }
        // Every given lies inside its square with a margin of at least 2 dots.
        const s = digitScale(cell);
        const margin = Math.floor((cell - DIGIT_WIDTH * s) / 2);
        expect(margin).toBeGreaterThanOrEqual(2);
        expect(Math.floor((cell - DIGIT_HEIGHT * s) / 2)).toBeGreaterThanOrEqual(2);
        // The PNG holds the same dots.
        const png = toImageData(bitmap);
        if (!device.ok) throw new Error("device");
        const decoded = pngDriver.decode(Uint8Array.from(atob(png.data), (c) => c.charCodeAt(0)), device.profile);
        expect(decoded.ok && decoded.receipts[0]!.bitmap.data).toEqual(bitmap.data);
      }),
      { numRuns: 100 },
    );
  });

  it("is drawn by the kit dot for dot at the centred offset", () => {
    fc.assert(
      fc.property(dateArb, fc.constantFrom(...PROFILES), (date, profile) => {
        const ctx = realKit.contextFor(profile.printer);
        if (!ctx.ok) throw new Error("profile");
        const { bitmap } = drawSudoku(puzzleFor(date), ctx.context.contentWidth);
        const doc = { version: CURRENT_VERSION, parts: [{ name: "image", image: toImageData(bitmap), alignment: "center" }] } as unknown as ReceiptDocument;
        const laid = layout(doc, profile.printer);
        expect(laid.ok).toBe(true);
        if (!laid.ok) return;
        const drawn = render(laid.page, profile.printer);
        expect(drawn.ok).toBe(true);
        if (!drawn.ok) return;
        const item = laid.page.placedItems.find((i) => i.kind === "image")!;
        expect(item.width).toBe(bitmap.width);
        let differing = 0;
        for (let yy = 0; yy < bitmap.height; yy++) {
          for (let xx = 0; xx < bitmap.width; xx++) if (getDot(drawn.bitmap, item.x + xx, item.y + yy) !== getDot(bitmap, xx, yy)) differing++;
        }
        expect(differing).toBe(0);
      }),
      { numRuns: 100 },
    );
  });

  it("draws yesterday's answer small", () => {
    fc.assert(
      fc.property(dateArb, fc.constantFrom(...PROFILES), (date, profile) => {
        const ctx = realKit.contextFor(profile.printer);
        if (!ctx.ok) throw new Error("profile");
        const { bitmap, geometry } = drawSolution(puzzleFor(date).solution, ctx.context.contentWidth);
        expect(geometry.cell).toBe(18);
        expect(bitmap.width).toBe(176);
        expect(bitmap.width).toBeLessThanOrEqual(192);
      }),
      { numRuns: 100 },
    );
  });
});
