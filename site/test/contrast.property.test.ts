import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { contrast } from "./helpers/page-facts";

// Feature: site, Property 17: Text is readable. Validates: Requirements 13.3
const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const colour = (name: string): string => {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(css);
  if (match === null) throw new Error(`--${name} is not a #rrggbb colour in style.css`);
  return match[1]!;
};

describe("Property 17: text is readable", () => {
  test("the pairs of the page are 4.5 to 1 or better", () => {
    for (const [fg, bg] of [["ink", "paper"], ["ink", "ground"], ["link", "ground"], ["link", "paper"]] as const) {
      expect(contrast(colour(fg), colour(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("the contrast helper is right on its known points and is symmetric", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#808080", "#808080")).toBeCloseTo(1, 5);
    const hex = fc.integer({ min: 0, max: 0xffffff }).map((n) => `#${n.toString(16).padStart(6, "0")}`);
    fc.assert(fc.property(hex, hex, (a, b) => {
      expect(contrast(a, b)).toBeCloseTo(contrast(b, a), 9);
    }), { numRuns: 100 });
  });
});
