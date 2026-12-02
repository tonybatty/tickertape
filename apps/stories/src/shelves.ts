import type { Shelf } from "@tickertape/story-library";
import { shelfLabel } from "./text.js";

// shortcut: the shelves are copied here as numbers so that the library's runtime code stays out of the browser
// bundle. The unit test keeps them equal to the library's SHELVES and SHELF_MINUTES.
export const SHELF_NUMBERS: readonly Shelf[] = [1, 3, 5];

export interface ShelfButton {
  shelf: Shelf;
  minutes: 1 | 3 | 5;
  label: string;
}

export const SHELF_BUTTONS: readonly ShelfButton[] = [
  { shelf: 1, minutes: 1, label: shelfLabel(1) },
  { shelf: 3, minutes: 3, label: shelfLabel(3) },
  { shelf: 5, minutes: 5, label: shelfLabel(5) },
];

/** The candidate whose minutes differ least from `from`'s. A tie goes to the shorter. `from` itself is never returned. */
export function nearestShelf(from: Shelf, candidates: readonly Shelf[]): Shelf | null {
  let best: Shelf | null = null;
  for (const candidate of candidates) {
    if (candidate === from) continue;
    if (best === null) {
      best = candidate;
      continue;
    }
    const a = Math.abs(candidate - from);
    const b = Math.abs(best - from);
    if (a < b || (a === b && candidate < best)) best = candidate;
  }
  return best;
}
