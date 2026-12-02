import { dayNumber, yearOf } from "./date.js";
import type { DateKey } from "./types.js";

export type CountdownTarget = "Halloween" | "Christmas Eve";

/** Nights to Halloween up to 31 October, to Christmas Eve from 1 November, then to next Halloween. */
export function countdown(date: DateKey): { nights: number; target: CountdownTarget } {
  const y = yearOf(date);
  const halloween = `${y}-10-31`;
  const christmasEve = `${y}-12-24`;
  const day = dayNumber(date);
  if (day <= dayNumber(halloween)) return { nights: dayNumber(halloween) - day, target: "Halloween" };
  if (day <= dayNumber(christmasEve)) return { nights: dayNumber(christmasEve) - day, target: "Christmas Eve" };
  return { nights: dayNumber(`${y + 1}-10-31`) - day, target: "Halloween" };
}

export function countdownLine(date: DateKey): string {
  const { nights, target } = countdown(date);
  if (nights === 0) return `Tonight is ${target}.`;
  if (nights === 1) return `1 night until ${target}.`;
  return `${nights} nights until ${target}.`;
}
