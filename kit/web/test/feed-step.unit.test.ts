import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { BLACK_SLOWDOWN, MIN_STEP_MS, STEP_ROWS, planFeed, stepShares, stepWait } from "../src/index.js";

// Feature: press-slot, Properties 1 to 5: step size, slow-down math, floor, longest feed, speed.
// Validates: Requirements 2.1 to 2.4

const bitmap = (width: number, rows: number[][]) => {
  const stride = Math.ceil(width / 8);
  const data = new Uint8Array(rows.length * stride);
  rows.forEach((row, y) => row.forEach((v, x) => v === 1 && (data[y * stride + (x >> 3)]! |= 0x80 >> (x & 7))));
  return { width, height: rows.length, data };
};

describe("Property 1: Step size", () => {
  test("a step is 32 rows, one line of body text", () => {
    expect(STEP_ROWS).toBe(32);
  });

  test("stepShares gives one share for each 32 rows, the last one for what is left", () => {
    expect(stepShares(bitmap(8, Array.from({ length: 70 }, () => [0, 0, 0, 0, 0, 0, 0, 0])))).toHaveLength(3);
  });
});

describe("Property 2: The slow-down on black", () => {
  test("blank is normal, half black about twice, solid black about three times", () => {
    expect(stepWait(100, 0)).toBe(100);
    expect(stepWait(100, 0.5)).toBeCloseTo(210, 9);
    expect(stepWait(100, 1)).toBeCloseTo(100 * (1 + BLACK_SLOWDOWN), 9);
  });

  test("stepWait is the floored share times one plus 2.2 times the black share, for any input", () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1000, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (normal, share) => {
        expect(stepWait(normal, share)).toBeCloseTo(Math.max(70, normal) * (1 + 2.2 * share), 6);
      }),
    );
  });

  test("stepShares counts the black dots of each step", () => {
    const half = Array.from({ length: 32 }, () => [1, 1, 1, 1, 0, 0, 0, 0]);
    const blank = Array.from({ length: 32 }, () => [0, 0, 0, 0, 0, 0, 0, 0]);
    const solid = Array.from({ length: 32 }, () => [1, 1, 1, 1, 1, 1, 1, 1]);
    expect(stepShares(bitmap(8, [...half, ...blank, ...solid]))).toEqual([0.5, 0, 1]);
  });
});

describe("Property 3: The floor", () => {
  test("a receipt shorter than the longest feed never waits under 70 ms a step", () => {
    const shares = Array.from({ length: 100 }, () => 0);
    const plan = planFeed({ shares, rows: 3200, dotsPerSecond: 400, longestMs: 12000 });
    for (const ms of plan) expect(ms).toBeGreaterThanOrEqual(MIN_STEP_MS);
  });
});

describe("Property 4: The longest feed", () => {
  test("a receipt longer than the longest feed takes exactly the longest feed, whatever its black", () => {
    fc.assert(
      fc.property(fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 200, maxLength: 600 }), (shares) => {
        const rows = shares.length * STEP_ROWS;
        const dotsPerSecond = Math.max(400, rows / 12);
        const plan = planFeed({ shares, rows, dotsPerSecond, longestMs: 12000 });
        expect(plan.reduce((a, b) => a + b, 0)).toBeCloseTo(12000, 4);
        for (const ms of plan) expect(ms).toBeGreaterThanOrEqual(0);
      }),
    );
  });

  test("the black steps keep more of their time than the blank ones", () => {
    const shares = [...Array.from({ length: 150 }, () => 0), ...Array.from({ length: 150 }, () => 1)];
    const plan = planFeed({ shares, rows: 300 * 32, dotsPerSecond: 800, longestMs: 12000 });
    expect(plan[299]!).toBeGreaterThan(plan[0]!);
  });
});

describe("Property 5: Speed", () => {
  test("a short receipt takes at least rows / speed and at most 3.2 times the floored step for each step", () => {
    fc.assert(
      fc.property(fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 1, maxLength: 120 }), (shares) => {
        const rows = shares.length * STEP_ROWS;
        const total = planFeed({ shares, rows, dotsPerSecond: 400, longestMs: 12000 }).reduce((a, b) => a + b, 0);
        expect(total).toBeGreaterThanOrEqual((rows / 400) * 1000 - 1e-6);
        expect(total).toBeLessThanOrEqual(shares.length * 80 * 3.2 + 1e-6);
      }),
    );
  });
});
