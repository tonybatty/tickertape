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

  // Item text keeps at least one cell. When the marker leaves less, the marker is cut to fit.
  const room = Math.max(0, inner.availableWidth - cellWidth);
  const markerWidth = Math.min(widest, Math.floor(room / cellWidth) * cellWidth);
  const textX = baseX + markerWidth;
  const textMetrics = narrow(inner, font, markerWidth);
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
        x: textX - marker.length * cellWidth,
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
