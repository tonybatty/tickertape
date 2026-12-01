import { isNumericValue } from "./chars.js";
import type { LayoutNote, PathSegment, ShapedChar, ShapedLine } from "./types.js";

/** The mark placed where text was cut to fit. */
export const TRUNCATION_MARKER = "\u2026";

function cut(chars: readonly ShapedChar[], columns: number): { chars: ShapedChar[]; removedCount: number } {
  const keep = Math.max(0, columns - 1);
  const last = chars[keep - 1];
  const marker: ShapedChar = { codePoint: TRUNCATION_MARKER, bold: last?.bold ?? false, isPlaceholder: false };
  return { chars: [...chars.slice(0, keep), marker], removedCount: chars.length - keep };
}

/**
 * The Overflow_Cut: keeps the first `columns - 1` characters, then the marker, so
 * the result never passes `columns`. The note says it was a number.
 */
export function overflowCut(
  chars: readonly ShapedChar[],
  columns: number,
  path: readonly PathSegment[],
): { line: ShapedLine; notes: LayoutNote[] } {
  const { chars: kept, removedCount } = cut(chars, Math.max(1, columns));
  return {
    line: { chars: kept, truncated: true },
    notes: [{ kind: "truncated", path, truncation: "overflow", removedCount }],
  };
}

/**
 * Cuts one line to a hard one-line budget. A Numeric_Value gets the Overflow_Cut;
 * other text keeps as much as fits beside the marker.
 */
export function truncateLine(
  chars: readonly ShapedChar[],
  columns: number,
  path: readonly PathSegment[],
): { line: ShapedLine; notes: LayoutNote[] } {
  if (chars.length <= columns) return { line: { chars, truncated: false }, notes: [] };

  const text = chars.map((c) => c.codePoint).join("");
  if (!chars.some((c) => c.isPlaceholder) && isNumericValue(text, true)) {
    return overflowCut(chars, columns, path);
  }
  const { chars: kept, removedCount } = cut(chars, Math.max(1, columns));
  return {
    line: { chars: kept, truncated: true },
    notes: [{ kind: "truncated", path, truncation: "text", removedCount }],
  };
}
