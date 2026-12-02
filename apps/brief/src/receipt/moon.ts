import { dayNumber } from "./date.js";
import type { DateKey } from "./types.js";

// shortcut: the mean lunar month from a known new moon, off by up to about a day. Replace with a lunar
// theory if a printed phase is ever wrong by more than one day.

export type MoonPhase =
  | "New moon"
  | "Waxing crescent"
  | "First quarter"
  | "Waxing gibbous"
  | "Full moon"
  | "Waning gibbous"
  | "Last quarter"
  | "Waning crescent";

export interface Moon {
  ageDays: number;
  litPercent: number;
  phase: MoonPhase;
}

export const SYNODIC_MONTH = 29.530588853;
/** The new moon of 2000-01-06 18:14 UTC, as a Julian day. */
export const NEW_MOON_JD = 2451550.1;

const PHASES: readonly MoonPhase[] = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
];

/** The moon at 12:00 UTC of the date. */
export function moonPhase(date: DateKey): Moon {
  const jd = dayNumber(date) + 2440588;
  const ageDays = (((jd - NEW_MOON_JD) % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const litPercent = Math.round((100 * (1 - Math.cos((2 * Math.PI * ageDays) / SYNODIC_MONTH))) / 2);
  const bin = Math.round(ageDays / (SYNODIC_MONTH / 8)) % 8;
  return { ageDays, litPercent, phase: PHASES[bin]! };
}

export function moonLines(date: DateKey): string[] {
  const moon = moonPhase(date);
  return [`${moon.phase}, ${moon.litPercent} percent lit.`, "Worked out on this device from the date."];
}
