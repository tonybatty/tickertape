import type { Mark, Shelf } from "./types.js";

export const SHELVES: readonly Shelf[] = [1, 3, 5];
export const SHELF_LIMITS: Readonly<Record<Shelf, number>> = { 1: 250, 3: 750, 5: 1250 };
export const SHELF_MINUTES: Readonly<Record<Shelf, number>> = { 1: 1, 3: 3, 5: 5 };
/** The number of stories each shelf shows when it can. */
export const SHELF_TARGET = 10;
/** The number of dark tales (ghost stories count) each shelf should hold. */
export const DARK_TARGET = 4;

/** True for a ghost story and a dark tale. */
export function isDark(mark: Mark): boolean {
  return mark === "ghost" || mark === "dark";
}

/**
 * Splits on white space, em dashes and en dashes, and counts the pieces that hold a letter or a digit.
 * Poe joins clauses with dashes, so splitting on spaces alone would undercount him.
 */
export function countWords(text: string): number {
  let count = 0;
  for (const piece of text.split(/[\s\u2014\u2013]+/)) {
    if (/[\p{L}\p{N}]/u.test(piece)) count += 1;
  }
  return count;
}

/** The shortest shelf a story of this many words fits, or null when it is over 1,250. */
export function shelfFor(words: number): Shelf | null {
  if (words <= SHELF_LIMITS[1]) return 1;
  if (words <= SHELF_LIMITS[3]) return 3;
  if (words <= SHELF_LIMITS[5]) return 5;
  return null;
}
