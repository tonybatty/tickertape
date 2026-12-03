import { blit, createBitmap, fillRect, type Bitmap } from "../bitmap.js";
import { measureType, type TypeFaceId } from "./typeface.js";

// Two columns of text (spec two-columns). Pure: no clock, no random. The apps place the lines; this module decides where
// a column ends and joins the two columns into one picture.

/**
 * The one switch. True sets story text in two columns on 80 mm paper; false keeps one column everywhere.
 * It is true only when every check of the two-columns spec holds (records/2026-12-03-two-columns.md says which).
 */
export const TWO_COLUMNS_ON = true;

/** Dots between the two columns. A one dot rule runs down its middle. */
export const COLUMN_GUTTER = 24;
/** The fewest average characters a column must hold, or the text stays one column. */
export const MIN_COLUMN_CHARS = 28;

/** A thing a column holds: a line, a gap between paragraphs, or a block that never splits. A gap has `gap: true`. */
export interface ColumnUnit {
  height: number;
  gap?: boolean;
}

export const columnWidth = (textWidth: number): number => Math.floor((textWidth - COLUMN_GUTTER) / 2);

const SAMPLE = "The old clock on the stair struck nine, and nobody in the house stirred to answer it.";

/** How many average characters of the face, at the size, fit in `width` dots. */
export function charsPerColumn(face: TypeFaceId, size: number, width: number): number {
  const m = measureType(face, SAMPLE, { size });
  return m.ok ? (width * SAMPLE.length) / m.width : 0;
}

/** True when a column of `columnWidth(textWidth)` holds at least `MIN_COLUMN_CHARS` characters. */
export const columnsFit = (face: TypeFaceId, size: number, textWidth: number): boolean =>
  charsPerColumn(face, size, columnWidth(textWidth)) >= MIN_COLUMN_CHARS;

function heightOf(units: readonly ColumnUnit[], from: number, to: number): number {
  let start = from;
  let end = to;
  while (start < end && units[start]!.gap === true) start += 1;
  while (end > start && units[end - 1]!.gap === true) end -= 1;
  let sum = 0;
  for (let i = start; i < end; i += 1) sum += units[i]!.height;
  return sum;
}

/**
 * The index `k` that cuts `units` into `[0, k)` and `[k, n)` so that the higher column is as low as it can be.
 * A gap at the foot of the left column or at the top of the right column has no height. The first best `k` wins.
 */
export function balancedSplit(units: readonly ColumnUnit[]): number {
  let best = 0;
  let bestHeight = Number.POSITIVE_INFINITY;
  for (let k = 0; k <= units.length; k += 1) {
    const high = Math.max(heightOf(units, 0, k), heightOf(units, k, units.length));
    if (high < bestHeight) {
      best = k;
      bestHeight = high;
    }
  }
  return best;
}

export interface ColumnPage<T extends ColumnUnit> {
  left: T[];
  right: T[];
}

/**
 * Fills pages with units in order, up to `capacityOf(page)` dots in all, then splits each page at its balanced split.
 * A gap at the top of a page, the foot of the left column or the top of the right column is dropped.
 * A page takes at least one unit that is not a gap.
 */
export function columnPages<T extends ColumnUnit>(units: readonly T[], capacityOf: (page: number) => number): ColumnPage<T>[] {
  const pages: ColumnPage<T>[] = [];
  let current: T[] = [];
  let used = 0;
  const close = (): void => {
    const k = balancedSplit(current);
    const trim = (list: T[]): T[] => {
      let from = 0;
      let to = list.length;
      while (from < to && list[from]!.gap === true) from += 1;
      while (to > from && list[to - 1]!.gap === true) to -= 1;
      return list.slice(from, to);
    };
    const page = { left: trim(current.slice(0, k)), right: trim(current.slice(k)) };
    if (page.left.length + page.right.length > 0) pages.push(page);
    current = [];
    used = 0;
  };
  for (const unit of units) {
    if (used + unit.height > capacityOf(pages.length) && current.some((u) => u.gap !== true)) close();
    if (current.length === 0 && unit.gap === true) continue;
    current.push(unit);
    used += unit.height;
  }
  if (current.length > 0) close();
  return pages;
}

/**
 * Two columns side by side in a Bitmap `width` wide: the left at x 0, the right at the right edge, and a one dot rule
 * down the middle of the gutter. The height is the higher column.
 */
export function joinColumns(left: Bitmap, right: Bitmap, width: number): Bitmap {
  const w = columnWidth(width);
  const height = Math.max(1, left.height, right.height);
  const out = createBitmap(width, height);
  blit(out, left, 0, 0);
  blit(out, right, width - w, 0);
  fillRect(out, w + Math.floor((width - 2 * w) / 2), 0, 1, height, true);
  return out;
}
