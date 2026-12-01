import type { ListItemPart, ListPart } from "../types.js";
import { limitIndent, narrow } from "./metrics.js";
import { emptyRow, lineToRow } from "./rows.js";
import { shapeText } from "./text.js";
import type { LayoutNote, PartLayouter, PartSpan, PlacedItem, Row } from "./types.js";

/** Lays out a list: shared marker width, hanging indent, children under the item text. */
export const layoutList: PartLayouter = (part, metrics, ctx) => {
  const { items, markerStyle, indent } = part as ListPart;
  const { font } = ctx.profile;
  const { cellWidth } = font;
  const notes: LayoutNote[] = [];

  // A nested list sits one marker width plus one cell in from its parent's item text.
  const requested = (indent ?? 0) * cellWidth + (ctx.nestedListOffset ?? 0);
  const limited = limitIndent(metrics, font, requested, ctx.path);
  if (limited.note) notes.push(limited.note);
  const inner = narrow(metrics, font, limited.indent);
  const baseX = ctx.x + limited.indent;

  const numbered = markerStyle === "numbered";
  const markers = items.map((_item, i) => (numbered ? `${i + 1}.` : "-"));
  const widest = Math.max(1, ...markers.map((m) => m.length)) * cellWidth;

  // One cell of gap sits between the marker and the item text. Item text keeps at least one cell.
  // On paper too narrow for marker, gap and a text cell, the marker is cut first, then the gap goes.
  const wholeCells = (dots: number) => Math.floor(Math.max(0, dots) / cellWidth) * cellWidth;
  const roomWithGap = wholeCells(inner.availableWidth - 2 * cellWidth);
  const roomWithoutGap = wholeCells(inner.availableWidth - cellWidth);
  const markerWidth = roomWithGap > 0 ? Math.min(widest, roomWithGap) : Math.min(widest, roomWithoutGap);
  const gap = roomWithGap > 0 ? cellWidth : 0;
  const textX = baseX + markerWidth + gap;
  const textMetrics = narrow(inner, font, markerWidth + gap);
  if (markerWidth < widest || textMetrics.columns < 1) {
    notes.push({ kind: "truncated", path: ctx.path, truncation: "marker", requested: widest, applied: markerWidth });
  }
  const columns = Math.max(1, textMetrics.columns);
  const itemMetrics = { availableWidth: Math.max(cellWidth, textMetrics.availableWidth), columns };
  const markerCells = markerWidth / cellWidth;

  const rows: Row[] = [];
  const spans: PartSpan[] = [];
  (items as readonly ListItemPart[]).forEach((item, i) => {
    const itemPath = [...ctx.path, "items", i];
    const firstRow = rows.length;
    const shaped = shapeText(item.text, columns, font, false, itemPath);
    notes.push(...shaped.notes);
    const itemRows = shaped.lines.map((line) => lineToRow(line, textX, ctx));
    if (itemRows.length === 0) itemRows.push(emptyRow(ctx));

    // Right-aligned in the shared marker width; cut from the left if the width was clamped.
    const marker = markers[i]!.slice(Math.max(0, markers[i]!.length - markerCells));
    if (marker.length > 0) {
      const first = itemRows[0]!;
      const markerItem: PlacedItem = {
        kind: "text",
        x: textX - gap - marker.length * cellWidth,
        y: 0,
        width: marker.length * cellWidth,
        height: font.lineHeight,
        bold: false,
        text: marker,
      };
      itemRows[0] = { ...first, items: [markerItem, ...first.items] };
    }
    rows.push(...itemRows);

    const children = item.children;
    if (children && children.length > 0) {
      const result = ctx.layoutChildren(children, "children", itemMetrics, {
        ...ctx,
        path: itemPath,
        x: textX,
        nestedListOffset: markerWidth + cellWidth,
      });
      const childFirst = rows.length;
      rows.push(...result.rows);
      notes.push(...result.notes);
      for (const span of result.spans) spans.push({ ...span, firstRow: span.firstRow + childFirst });
    }
    spans.push({ path: itemPath, firstRow, rowCount: rows.length - firstRow });
  });

  if (rows.length === 0) rows.push(emptyRow(ctx));
  return { rows, notes, spans };
};
