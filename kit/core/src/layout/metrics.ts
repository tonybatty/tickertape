import type { Font, LayoutNote, Metrics, PathSegment } from "./types.js";

/** The one place that turns a width in dots into a count of character cells. */
export function metrics(availableWidth: number, font: Font, scale = 1): Metrics {
  const width = Math.max(0, availableWidth);
  return { availableWidth: width, columns: Math.floor(width / (font.cellWidth * scale)) };
}

/** Reduces a parent's width by `reserveDots` (an indent, a list marker, a column gap). Never goes below 0. */
export function narrow(parent: Metrics, font: Font, reserveDots: number): Metrics {
  return metrics(parent.availableWidth - reserveDots, font);
}

/**
 * Limits an indent so that at least one character cell stays free. When the limit
 * applies, returns a `truncated` note. The note's `truncation` field is "indent"
 * (the `kind` field already holds "truncated").
 */
export function limitIndent(
  parent: Metrics,
  font: Font,
  indent: number,
  path: readonly PathSegment[],
): { indent: number; note?: LayoutNote } {
  const requested = Math.max(0, indent);
  const largest = Math.max(0, parent.availableWidth - font.cellWidth);
  if (requested <= largest) return { indent: requested };
  return {
    indent: largest,
    note: { kind: "truncated", path, truncation: "indent", requested, applied: largest },
  };
}
