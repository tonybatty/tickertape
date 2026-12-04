import { layout, render, type PrinterProfile } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { P384, P576 } from "./helpers/profiles.js";
import { FIXED } from "./receipt.golden.test.js";

// Spec ticket-and-site-finish, story ticket. Measured on the drawn receipt bitmap, in dots.

type Extent = { a: number; b: number };

/** The last five blocks of consecutive inked rows: the credit line is above, then rule, three lines, rule. Each block's ink extent. */
function lastBlocks(printer: PrinterProfile): { width: number; blocks: Extent[] } {
  const built = buildReceipt(FIXED, printer);
  if (!built.ok) throw new Error(built.message);
  const laid = layout(built.document, printer);
  if (!laid.ok) throw new Error(laid.message);
  const drawn = render(laid.page, printer);
  if (!drawn.ok) throw new Error(drawn.error.message);
  const { width, height, data } = drawn.bitmap;
  const ink = (x: number, y: number): boolean => ((data[y * (width / 8) + (x >> 3)]! >> (7 - (x & 7))) & 1) === 1;
  const blocks: Extent[] = [];
  let open: Extent | null = null;
  for (let y = 0; y < height; y += 1) {
    let a = -1;
    let b = -1;
    for (let x = 0; x < width; x += 1) {
      if (ink(x, y)) {
        if (a < 0) a = x;
        b = x;
      }
    }
    if (a < 0) {
      if (open !== null) blocks.push(open);
      open = null;
    } else open = open === null ? { a, b } : { a: Math.min(open.a, a), b: Math.max(open.b, b) };
  }
  if (open !== null) blocks.push(open);
  return { width, blocks };
}

describe("the story ticket", () => {
  // Feature: ticket-and-site-finish, Property 1: The ticket is centred. Validates: Requirement 1
  // Feature: ticket-and-site-finish, Property 2: The rules are inset. Validates: Requirement 2
  for (const [name, printer] of [["58 mm", P384], ["80 mm", P576]] as const) {
    it(`centres its three lines within 1 dot and insets both rules 16 dots at ${name}`, () => {
      const { width, blocks } = lastBlocks(printer);
      // The ticket is one picture: rule, gap, three lines separated by blank rows, gap, rule. Blocks: rule, title, code, note, rule.
      const [topRule, title, code, note, bottomRule] = blocks.slice(-5) as [Extent, Extent, Extent, Extent, Extent];
      for (const rule of [topRule, bottomRule]) {
        expect(rule.a).toBe(16);
        expect(rule.b).toBe(width - 17);
      }
      for (const line of [title, code, note]) {
        expect(Math.abs((line.a + line.b) / 2 - (width - 1) / 2)).toBeLessThanOrEqual(1);
        expect(line.a).toBeGreaterThanOrEqual(16);
        expect(line.b).toBeLessThanOrEqual(width - 17);
      }
    });
  }
});
