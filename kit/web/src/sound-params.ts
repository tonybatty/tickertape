// The numbers of the printer sound (printer-sound spec, Requirements 2 and 3). Pure: no page, no clock, no audio.

export const FADE_IN_MS = 4;
export const FADE_OUT_MS = 12;
/** The buzz lasts this share of the step's wait, and never more than `MAX_BUZZ_MS`. */
export const BUZZ_SHARE_OF_STEP = 0.85;
export const MAX_BUZZ_MS = 250;
export const BUZZ_GAIN = 0.05;
export const BUZZ_BAND_HZ = 1400;
export const HISS_HIGH_PASS_HZ = 3000;

export interface StepSound {
  durationMs: number;
  /** Sawtooth pitch. */
  freqHz: number;
  bandHz: number;
  gain: number;
  hissHz: number;
  hissGain: number;
  fadeInMs: number;
  fadeOutMs: number;
}

/**
 * The buzz and hiss of one feed step, from its share of black dots (0 to 1, clamped) and its wait.
 * Null when the sound would be shorter than its two fades: nothing is played.
 */
export function stepSound(blackShare: number, waitMs: number): StepSound | null {
  const share = Number.isFinite(blackShare) ? Math.min(1, Math.max(0, blackShare)) : 0;
  const durationMs = Math.min(MAX_BUZZ_MS, BUZZ_SHARE_OF_STEP * (Number.isFinite(waitMs) ? waitMs : 0));
  if (durationMs < FADE_IN_MS + FADE_OUT_MS) return null;
  return {
    durationMs,
    freqHz: 950 - 380 * share,
    bandHz: BUZZ_BAND_HZ,
    gain: BUZZ_GAIN,
    hissHz: HISS_HIGH_PASS_HZ,
    hissGain: 0.02 + 0.03 * share,
    fadeInMs: FADE_IN_MS,
    fadeOutMs: FADE_OUT_MS,
  };
}

/** The cut: a square whirr, then a noise clack 250 ms after the whirr starts. */
export const CUT_SOUND = {
  whirr: { durationMs: 220, fromHz: 180, toHz: 240, lowPassHz: 900, gain: 0.06 },
  clack: { delayMs: 250, durationMs: 60, bandHz: 900, gain: 0.35 },
} as const;
