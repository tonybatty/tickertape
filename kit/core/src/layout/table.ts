import type { StyledText, TablePart, TableRow } from "../types.js";
import { isBreakMarker, isNumericValue, resolveChars } from "./chars.js";
import { applyIndent, emptyRow, lineToRow } from "./rows.js";
import { COLUMN_GAP, resolveColumns } from "./table-columns.js";
import { shapeText } from "./text.js";
import { truncateLine } from "./truncate.js";
import type { Font, LayoutNote, PartLayouter, PathSegment, PlacedItem, Row, ShapedChar, ShapedLine } from "./types.js";

const SECTIONS = ["headerRows", "rows", "footerRows"] as const;
const UNBOUNDED = 1_000_000_000;

/** The width in cells a cell needs as a Numeric_Value, or 0 when it is not one. */
function numericNeed(text: StyledText, font: Font): number {
  const { items } = resolveChars(text, font, []);
  if (items.length === 0 || items.some((item) => isBreakMarker(item) || item.isPlaceholder)) return 0;
  const joined = items.map((item) => (isBreakMarker(item) ? "" : item.codePoint)).join("");
  return isNumericValue(joined, true) ? items.length : 0;
}

const space: ShapedChar = { codePoint: " ", bold: false, isPlaceholder: false };

/** Pads a line to `width` cells: numbers on the left, other text on the right. */
function pad(line: ShapedLine, width: number, numeric: boolean): ShapedChar[] {
  const fill = Array.from({ length: Math.max(0, width - line.chars.length) }, () => space);
  return numeric ? [...fill, ...line.chars] : [...line.chars, ...fill];
}

/**
 * The Table_Layouter. Every produced Row is made of one text item group per kept
 * column, each padded to its column width, so the Row spans `Columns` cells.
 * Cells that wrap make taller table rows, which are several Rows of one line each.
 */
export const layoutTable: PartLayouter = (part, metrics, ctx) => {
  const { columns, headerRows, rows, footerRows, indent } = part as TablePart;
  const gap = (part as TablePart).gap ?? COLUMN_GAP;
  const font = ctx.profile.font;
  const { inner, x, notes: indentNotes } = applyIndent(indent, metrics, ctx);
  const total = Math.max(1, inner.columns);
  const sections: Record<(typeof SECTIONS)[number], readonly TableRow[]> = {
    headerRows: headerRows ?? [],
    rows,
    footerRows: footerRows ?? [],
  };

  const numericNeeds = columns.map((_c, i) =>
    Math.max(0, ...SECTIONS.flatMap((s) => sections[s].map((row) => (row[i] ? numericNeed(row[i]!, font) : 0)))),
  );
  const plan = resolveColumns(columns, numericNeeds, total, ctx.path, gap);
  const notes: LayoutNote[] = [...indentNotes, ...plan.notes];
  const starts = plan.widths.map((_w, i) => plan.widths.slice(0, i).reduce((a, b) => a + b, 0));

  const outRows: Row[] = [];
  for (const section of SECTIONS) {
    sections[section].forEach((row, rowIndex) => {
      const rowPath: PathSegment[] = [...ctx.path, section, rowIndex];
      if (row.length > columns.length) {
        notes.push({ kind: "extra-cells", path: rowPath, count: row.length - columns.length });
      }
      const cells = plan.kept.map((original, position) => {
        const text = row[original];
        if (!text) return { lines: [] as readonly ShapedLine[], numeric: false };
        const cellPath = [...rowPath, original];
        const numeric = numericNeed(text, font) > 0;
        if (plan.loneOverflow) {
          // The one column cannot hold even its minimum: cut each line to the Columns.
          const shaped = shapeText(text, UNBOUNDED, font, false, cellPath);
          const lines = shaped.lines.map((line) => {
            const cut = truncateLine(line.chars, plan.widths[position]!, cellPath);
            notes.push(...cut.notes);
            return cut.line;
          });
          notes.push(...shaped.notes);
          return { lines, numeric };
        }
        const shaped = shapeText(text, plan.widths[position]!, font, false, cellPath);
        notes.push(...shaped.notes);
        return { lines: shaped.lines, numeric };
      });

      const height = Math.max(1, ...cells.map((c) => c.lines.length));
      for (let line = 0; line < height; line++) {
        const items: PlacedItem[] = [];
        cells.forEach((cell, position) => {
          const isLast = position === cells.length - 1;
          const chars = pad(cell.lines[line] ?? { chars: [], truncated: false }, plan.widths[position]!, cell.numeric);
          // The gap is a blank cell at the end of every column but the last, so Placed_Items stay edge to edge.
          if (!isLast) chars.push(...Array.from({ length: gap }, () => space));
          items.push(...lineToRow({ chars, truncated: false }, x + (starts[position]! + gap * position) * font.cellWidth, ctx).items);
        });
        outRows.push({ height: font.lineHeight, items, isCut: false });
      }
    });
  }
  return { rows: outRows.length > 0 ? outRows : [emptyRow(ctx)], notes, spans: [] };
};
