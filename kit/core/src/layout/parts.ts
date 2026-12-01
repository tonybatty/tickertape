import type { BarPart, CutPart, GroupPart, ListItemPart, Part, TextLinePart } from "../types.js";
import { layoutBarRun } from "./bar.js";
import { layoutCut } from "./cut.js";
import { layoutImage } from "./image.js";
import { layoutQr } from "./qr.js";
import { layoutList } from "./list.js";
import { layoutTable } from "./table.js";
import { metrics as makeMetrics } from "./metrics.js";
import { applyIndent, emptyRow, lineToRow } from "./rows.js";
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

const layoutTextLine: PartLayouter = (part, metrics, ctx) => {
  const { text, indent, size } = part as TextLinePart;
  const { inner, x, notes } = applyIndent(indent, metrics, ctx);
  // Paper too narrow for one size-2 cell keeps size 1, so no item leaves the Content_Width.
  const scale = (size ?? 1) > 1 && makeMetrics(inner.availableWidth, ctx.profile.font, size).columns >= 1 ? 2 : 1;
  const scaled = makeMetrics(inner.availableWidth, ctx.profile.font, scale);
  const shaped = shapeText(text, scaled.columns, ctx.profile.font, false, ctx.path);
  return {
    rows: shaped.lines.map((line) => lineToRow(line, x, ctx, scale)),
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

const layoutCutPart: PartLayouter = (part, _metrics, ctx) => ({
  rows: [layoutCut(ctx.profile, (part as CutPart).style)],
  notes: [],
  spans: [],
});

// A listItem is drawn by layoutList. A listItem met on its own (hand-built input)
// draws one empty line, so every Part still has a Row.
const pendingLayouter: PartLayouter = layoutBlankLine;

/** The only place that knows Part names. A Part added to the registry without an entry here fails to compile. */
export const PART_LAYOUTERS: Record<Part["name"] | "listItem", PartLayouter> = {
  textLine: layoutTextLine,
  blankLine: layoutBlankLine,
  bar: layoutBar,
  image: layoutImage,
  group: layoutGroup,
  list: layoutList,
  listItem: pendingLayouter,
  table: layoutTable,
  qrCode: layoutQr,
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
