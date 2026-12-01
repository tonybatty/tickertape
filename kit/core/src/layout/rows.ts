import { limitIndent, narrow } from "./metrics.js";
import type { LayoutContext, LayoutNote, Metrics, PlacedItem, Row, ShapedLine } from "./types.js";

/** One empty line, for a Part with nothing to draw, so the Part still has a Row. */
export function emptyRow(ctx: LayoutContext): Row {
  return { height: ctx.profile.font.lineHeight, items: [], isCut: false };
}

/** The indent of a Part in dots, limited so one cell stays free, and the Metrics inside it. */
export function applyIndent(
  indentCells: number | undefined,
  metrics: Metrics,
  ctx: LayoutContext,
): { inner: Metrics; x: number; notes: LayoutNote[] } {
  const { font } = ctx.profile;
  const limited = limitIndent(metrics, font, (indentCells ?? 0) * font.cellWidth, ctx.path);
  return {
    inner: narrow(metrics, font, limited.indent),
    x: ctx.x + limited.indent,
    notes: limited.note ? [limited.note] : [],
  };
}

/** One Row for a shaped line, with one text Placed_Item for each run of same-bold characters. */
export function lineToRow(line: ShapedLine, x: number, ctx: LayoutContext, scale = 1): Row {
  const cellWidth = ctx.profile.font.cellWidth * scale;
  const lineHeight = ctx.profile.font.lineHeight * scale;
  const items: PlacedItem[] = [];
  let start = 0;
  while (start < line.chars.length) {
    const bold = line.chars[start]!.bold;
    let end = start;
    while (end < line.chars.length && line.chars[end]!.bold === bold) end++;
    items.push({
      kind: "text",
      x: x + start * cellWidth,
      y: 0,
      width: (end - start) * cellWidth,
      height: lineHeight,
      ...(scale > 1 ? { scale } : {}),
      bold,
      text: line.chars
        .slice(start, end)
        .map((c) => c.codePoint)
        .join(""),
    });
    start = end;
  }
  return { height: lineHeight, items, isCut: false };
}
