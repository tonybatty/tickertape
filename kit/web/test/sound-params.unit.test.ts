import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { CUT_SOUND, stepSound } from "../src/sound-params.js";

// Feature: printer-sound. Properties 1 to 5.

describe("the sound of a feed step", () => {
  test("pitch is 950 Hz blank, 570 Hz solid black, and falls with the share (Requirement 2.2)", () => {
    expect(stepSound(0, 100)!.freqHz).toBe(950);
    expect(stepSound(1, 100)!.freqHz).toBe(570);
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        expect(stepSound(hi, 100)!.freqHz).toBeLessThanOrEqual(stepSound(lo, 100)!.freqHz);
      }),
    );
  });

  test("the buzz lasts 85 percent of the wait and at most 250 ms (Requirement 2.1)", () => {
    expect(stepSound(0, 100)!.durationMs).toBeCloseTo(85, 9);
    expect(stepSound(0, 1000)!.durationMs).toBe(250);
    fc.assert(
      fc.property(fc.double({ min: 20, max: 5000, noNaN: true }), (wait) => {
        expect(stepSound(0.5, wait)!.durationMs).toBeCloseTo(Math.min(250, 0.85 * wait), 9);
      }),
    );
  });

  test("buzz 5 percent through 1,400 Hz band-pass; hiss 2 to 5 percent above 3,000 Hz (Requirements 2.2, 2.3)", () => {
    const blank = stepSound(0, 100)!;
    const black = stepSound(1, 100)!;
    expect(blank.gain).toBe(0.05);
    expect(blank.bandHz).toBe(1400);
    expect(blank.hissHz).toBe(3000);
    expect(blank.hissGain).toBeCloseTo(0.02, 9);
    expect(black.hissGain).toBeCloseTo(0.05, 9);
    expect(stepSound(-3, 100)!.hissGain).toBeCloseTo(0.02, 9);
    expect(stepSound(9, 100)!.freqHz).toBe(570);
  });

  test("fades are 4 ms in and 12 ms out, and a sound shorter than both is dropped (Requirement 2.4)", () => {
    const s = stepSound(0, 100)!;
    expect([s.fadeInMs, s.fadeOutMs]).toEqual([4, 12]);
    expect(stepSound(0, 10)).toBeNull();
    expect(stepSound(0, 0)).toBeNull();
    expect(stepSound(0, Number.NaN)).toBeNull();
  });
});

describe("the sound of the cut (Requirements 3.1, 3.2)", () => {
  test("the numbers", () => {
    expect(CUT_SOUND.whirr).toEqual({ durationMs: 220, fromHz: 180, toHz: 240, lowPassHz: 900, gain: 0.06 });
    expect(CUT_SOUND.clack).toEqual({ delayMs: 250, durationMs: 60, bandHz: 900, gain: 0.35 });
  });
});
