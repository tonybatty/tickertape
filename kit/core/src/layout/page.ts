import type { LayoutNote, NormalizedProfile, Page, PartSpan, PlacedItem, Row } from "./types.js";

/** One Plain_Text line for a Row: text Rows are exactly `columns` wide, every other Row is empty. */
function plainLine(row: Row, columns: number, cellWidth: number): string {
  if (row.isCut || row.items.some((item) => item.kind !== "text")) return "";
  const cells: string[] = Array.from({ length: columns }, () => " ");
  for (const item of row.items) {
    const start = Math.floor(item.x / cellWidth);
    Array.from(item.text ?? "").forEach((character, offset) => {
      if (start + offset < columns) cells[start + offset] = character;
    });
  }
  return cells.join("");
}

/**
 * Folds the Rows of every laid-out Part into a Page. This is the one place the
 * Placement_Offset is applied, so every layouter works without it.
 *
 * Spans are sorted by first Row, with a container ahead of the Parts inside it,
 * so they read in document order. A span either holds another or is apart from it.
 */
export function assemblePage(
  rows: readonly Row[],
  spans: readonly PartSpan[],
  profile: NormalizedProfile,
  notes: readonly LayoutNote[],
): Page {
  const { cellWidth } = profile.font;
  const columns = Math.floor(profile.contentWidth / cellWidth);
  const totalDots = rows.reduce((sum, row) => sum + row.height, 0);
  const last = rows[rows.length - 1];
  const feedMm = last?.isCut ? 0 : profile.cutterMm;

  const placedItems: PlacedItem[] = [];
  let top = 0;
  for (const row of rows) {
    for (const item of row.items) {
      placedItems.push({ ...item, x: item.x + profile.placementOffset, y: top + item.y });
    }
    top += row.height;
  }

  const orderedSpans = spans
    .map((span, index) => ({ span, index }))
    .sort((a, b) => a.span.firstRow - b.span.firstRow || b.span.rowCount - a.span.rowCount || a.index - b.index)
    .map(({ span }) => ({ path: [...span.path], firstRow: span.firstRow, rowCount: span.rowCount }));

  return {
    placedItems,
    partSpans: orderedSpans,
    totalLengthMm: totalDots / profile.dotsPerMm + feedMm,
    plainText: rows.map((row) => plainLine(row, columns, cellWidth)).join("\n"),
    layoutReport: notes.map((note) => ({ ...note, path: [...note.path] })),
  };
}
