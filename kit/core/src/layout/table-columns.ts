import type { TableColumn } from "../types.js";
import type { LayoutNote, PathSegment } from "./types.js";

export interface ColumnPlan {
  /** Original indexes of the columns that stay, in their original order. */
  kept: readonly number[];
  /** Cells per kept column. Same length as `kept`; plus the gaps between columns, sums to the Table's Columns. */
  widths: readonly number[];
  /** One `column-dropped` note per dropped column, in the order they were dropped. */
  notes: readonly LayoutNote[];
  /** True when one column remains and its minimum width still exceeds the Table's Columns. */
  loneOverflow: boolean;
}

const DEFAULT_PRIORITY = 50;
/** Empty cells between two neighbouring kept columns, when the table gives no `gap`. */
export const COLUMN_GAP = 1;
const gapsFor = (count: number, gap: number): number => gap * Math.max(0, count - 1);
const DEFAULT_MIN_WIDTH = 1;

const priorityOf = (column: TableColumn): number => column.priority ?? DEFAULT_PRIORITY;
const minOf = (column: TableColumn): number => Math.max(1, column.minWidth ?? DEFAULT_MIN_WIDTH);

/** The column to drop next: lowest Priority, and the higher index on a tie. */
function dropCandidate(candidates: readonly number[], columns: readonly TableColumn[]): number {
  let best = candidates[0]!;
  for (const index of candidates) {
    const a = priorityOf(columns[index]!);
    const b = priorityOf(columns[best]!);
    if (a < b || (a === b && index > best)) best = index;
  }
  return best;
}

/**
 * Works out which columns stay and how wide each is, in character cells.
 * `numericNeeds[i]` is the width the widest Numeric_Value of column `i` needs, or 0.
 *
 * One gap of `gap` cells (COLUMN_GAP by default) sits between each pair of neighbouring kept columns.
 * It counts against `total`, so the widths plus the gaps sum to `total`.
 *
 * 1. Columns start at their minimum widths. The lowest-Priority column is
 *    dropped until the minimums fit or one column remains.
 * 2. Numeric columns are widened to their need. Only the leftover width is free,
 *    so non-numeric columns never go below their minimum for a number.
 * 3. If a number still does not fit, non-numeric columns are dropped by
 *    ascending Priority, until it fits or only numeric columns remain.
 * 4. Any width still left goes to the last non-numeric column (the last column when
 *    all are numeric), so the widths and gaps sum to `total`.
 */
export function resolveColumns(
  columns: readonly TableColumn[],
  numericNeeds: readonly number[],
  total: number,
  path: readonly PathSegment[],
  gap: number = COLUMN_GAP,
): ColumnPlan {
  const notes: LayoutNote[] = [];
  let kept = columns.map((_c, i) => i);
  const drop = (index: number): void => {
    kept = kept.filter((i) => i !== index);
    notes.push({ kind: "column-dropped", path, index });
  };
  const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
  const needOf = (i: number): number => numericNeeds[i] ?? 0;
  const required = (i: number): number => Math.max(minOf(columns[i]!), needOf(i));

  while (kept.length > 1 && sum(kept.map((i) => minOf(columns[i]!))) + gapsFor(kept.length, gap) > total) {
    drop(dropCandidate(kept, columns));
  }
  while (kept.length > 1 && sum(kept.map(required)) + gapsFor(kept.length, gap) > total) {
    const nonNumeric = kept.filter((i) => needOf(i) === 0);
    if (nonNumeric.length === 0) break;
    drop(dropCandidate(nonNumeric, columns));
  }

  if (kept.length === 0) return { kept, widths: [], notes, loneOverflow: false };

  const loneOverflow = kept.length === 1 && minOf(columns[kept[0]!]!) > total;
  const available = total - gapsFor(kept.length, gap);
  let widths: number[];
  if (sum(kept.map(required)) <= available) {
    widths = kept.map(required);
  } else {
    // Numbers that cannot all fit: minimums first, then numbers get what is left in order.
    widths = kept.map((i) => minOf(columns[i]!));
    let spare = available - sum(widths);
    kept.forEach((i, position) => {
      const extra = Math.max(0, Math.min(spare, needOf(i) - widths[position]!));
      widths[position] = widths[position]! + extra;
      spare -= extra;
    });
  }
  if (loneOverflow) widths = [total];
  else {
    // The remainder goes to the last non-numeric column, or to the last column when all are numeric.
    const slot = kept.map((i) => needOf(i) === 0).lastIndexOf(true);
    const target = slot === -1 ? widths.length - 1 : slot;
    widths[target] = widths[target]! + (available - sum(widths));
  }
  return { kept, widths, notes, loneOverflow };
}
