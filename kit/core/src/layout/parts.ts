import type { BarPart, GroupPart, ListItemPart, Part, TextLinePart } from "../types.js";
import { layoutBarRun } from "./bar.js";
import { layoutCut } from "./cut.js";
import { limitIndent, metrics as makeMetrics, narrow } from "./metrics.js";
import { shapeText } from "./text.js";
import type {
  LayoutContext,
  LayoutNote,
  Metrics,
  NormalizedProfile,
  PartLayouter,
  PartLayoutResult,
  PartSpan,
  PathSegment,
  PlacedItem,
  Row,
  ShapedLine,
} from "./types.js";

/** One empty line, for a Part with nothing to draw, so the Part still has a Row. */
function emptyRow(ctx: LayoutContext): Row {
  return { height: ctx.profile.font.lineHeight, items: [], isCut: false };
}

/** The indent of a Part in dots, limited so one cell stays free, and the Metrics inside it. */
function applyIndent(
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
function lineToRow(line: ShapedLine, x: number, ctx: LayoutContext): Row {
  const { cellWidth, lineHeight } = ctx.profile.font;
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

const layoutTextLine: PartLayouter = (part, metrics, ctx) => {
  const { text, indent } = part as TextLinePart;
  const { inner, x, notes } = applyIndent(indent, metrics, ctx);
  const shaped = shapeText(text, inner.columns, ctx.profile.font, false, ctx.path);
  return {
    rows: shaped.lines.map((line) => lineToRow(line, x, ctx)),
    notes: [...notes, ...shaped.notes],
    spans: [],
  };
};

const layoutBlankLine: PartLayouter = (_part, _metrics, ctx) => ({ rows: [emptyRow(ctx)], notes: [], spans: [] });

const layoutGroup: PartLayouter = (part, metrics, ctx) => {
  const { children, indent } = part as GroupPart;
  const { inner, x, notes } = applyIndent(indent, metrics, ctx);
  const result = ctx.layoutChildren(children, "children", inner, { ...ctx, x });
  // A hand-built group with no children still gets its Row.
  const rows = result.rows.length > 0 ? result.rows : [emptyRow(ctx)];
  return { rows, notes: [...notes, ...result.notes], spans: result.spans };
};

const layoutBar: PartLayouter = (part, metrics, ctx) => {
  const { indent } = part as BarPart;
  const { inner, x, notes } = applyIndent(indent, metrics, ctx);
  return { rows: layoutBarRun([part as BarPart], inner, x, ctx.profile.font.lineHeight), notes, spans: [] };
};

const layoutCutPart: PartLayouter = (_part, _metrics, ctx) => ({
  rows: [layoutCut(ctx.profile)],
  notes: [],
  spans: [],
});

// The list, listItem, table, image and qrCode layouters arrive in tasks 6 to 8
// of the receipt-layout spec. Until then each draws one empty line, so the
// dispatch map is complete and every Part still has a Row.
const pendingLayouter: PartLayouter = layoutBlankLine;

/** The only place that knows Part names. A Part added to the registry without an entry here fails to compile. */
export const PART_LAYOUTERS: Record<Part["name"] | "listItem", PartLayouter> = {
  textLine: layoutTextLine,
  blankLine: layoutBlankLine,
  bar: layoutBar,
  image: pendingLayouter,
  group: layoutGroup,
  list: pendingLayouter,
  listItem: pendingLayouter,
  table: pendingLayouter,
  qrCode: pendingLayouter,
  cut: layoutCutPart,
};

const indentOf = (part: Part | ListItemPart): number => (part as { indent?: number }).indent ?? 0;

/**
 * Lays out sibling Parts in document order under `ctx.path` + `key`. Each Part
 * that produces a Row gets a span, ahead of the spans of its own children.
 * Adjacent bars with the same indent form one Bar_Run and share one scale.
 */
export function layoutParts(
  parts: readonly (Part | ListItemPart)[],
  key: string,
  metrics: Metrics,
  ctx: LayoutContext,
): PartLayoutResult {
  const rows: Row[] = [];
  const notes: LayoutNote[] = [];
  const spans: PartSpan[] = [];
  const childPath = (index: number): PathSegment[] => [...ctx.path, key, index];

  let i = 0;
  while (i < parts.length) {
    const part = parts[i]!;
    const firstRow = rows.length;

    if (part.name === "bar") {
      let end = i + 1;
      while (end < parts.length && parts[end]!.name === "bar" && indentOf(parts[end]!) === indentOf(part)) end++;
      const run = parts.slice(i, end) as BarPart[];
      const { inner, x } = applyIndent(indentOf(part), metrics, { ...ctx, path: childPath(i) });
      rows.push(...layoutBarRun(run, inner, x, ctx.profile.font.lineHeight));
      run.forEach((_bar, offset) => {
        const path = childPath(i + offset);
        notes.push(...applyIndent(indentOf(part), metrics, { ...ctx, path }).notes);
        spans.push({ path, firstRow: firstRow + offset, rowCount: 1 });
      });
      i = end;
      continue;
    }

    const path = childPath(i);
    const result = PART_LAYOUTERS[part.name](part, metrics, { ...ctx, path });
    rows.push(...result.rows);
    notes.push(...result.notes);
    if (result.rows.length > 0) spans.push({ path, firstRow, rowCount: result.rows.length });
    for (const span of result.spans) spans.push({ ...span, firstRow: span.firstRow + firstRow });
    i++;
  }
  return { rows, notes, spans };
}

/** A context for laying out the top-level Parts of a document, at the left edge of the Content_Width. */
export function createContext(profile: NormalizedProfile): LayoutContext {
  return { profile, path: [], x: 0, layoutChildren: layoutParts };
}

/** The Metrics of the whole Content_Width. */
export function rootMetrics(profile: NormalizedProfile): Metrics {
  return makeMetrics(profile.contentWidth, profile.font);
}
