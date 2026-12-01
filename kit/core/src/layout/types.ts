import type { ImageData, ListItemPart, Part, StyledRun } from "../types.js";

// Data types for receipt-layout (design.md, "Components and Interfaces"). They
// are plain data: no classes, no functions, no references into the input
// document. `StyledRun` and the Part types come from `../types.js` and are
// not redefined here.

/** The bitmap font as layout sees it: which characters have a Glyph and the cell size. */
export interface Font {
  /** Code points that have a Glyph. */
  characters: ReadonlySet<string>;
  /** Dots per character cell, horizontally. */
  cellWidth: number;
  /** Dots per line. */
  lineHeight: number;
}

export interface PrinterProfile {
  /** Dots. Must be 384, 512 or 576. */
  paperWidth: number;
  /** Dots. Defaults to `paperWidth`. */
  contentWidth?: number;
  dotsPerMm: number;
  cutterMm: number;
  /** Dots. */
  bandLimit: number;
  /** Dots. */
  printHeadWidth: number;
  font: Font;
  /** Largest dots per QR module. Defaults to 4. */
  qrModuleDots?: number;
  /** True when the printer can make a partial cut in the middle of a receipt. Defaults to false. */
  partialCut?: boolean;
}

export interface NormalizedProfile
  extends Required<
    Pick<
      PrinterProfile,
      "paperWidth" | "dotsPerMm" | "cutterMm" | "bandLimit" | "printHeadWidth" | "font" | "qrModuleDots" | "partialCut"
    >
  > {
  /** Always present after normalization. */
  contentWidth: number;
  /** `floor((printHeadWidth - paperWidth) / 2)`. */
  placementOffset: number;
}

export type FieldFailure = { ok: false; field: string; message: string };

export interface LayoutOptions {
  lengthBudgetMm?: number;
}

export type LayoutFailure = { ok: false; field: string; message: string };
export type LayoutSuccess = { ok: true; page: Page };
export type LayoutResult = LayoutSuccess | LayoutFailure;

export type PathSegment = string | number;

export interface Metrics {
  /** Dots, net of any indent passed in. */
  availableWidth: number;
  /** `floor(availableWidth / font.cellWidth)`. */
  columns: number;
}

export interface ShapedChar {
  codePoint: string;
  bold: boolean;
  /** True for an Unsupported_Character substitution. */
  isPlaceholder: boolean;
}

export interface ShapedLine {
  /** Length is at most `columns`. */
  chars: readonly ShapedChar[];
  truncated: boolean;
}

export interface LayoutContext {
  readonly profile: NormalizedProfile;
  /** Path of the Part being laid out. */
  readonly path: readonly PathSegment[];
  /** Left edge, in dots, of the Available_Width that `metrics` describes. */
  readonly x: number;
  /**
   * Dots added to the base x of a list laid out inside a list item, so a nested
   * list sits one marker width plus one cell in from the item text. Set by the
   * List_Layouter for the children of an item.
   */
  readonly nestedListOffset?: number;
  /**
   * Lays out child Parts under the Part at `ctx.path`, under the key `key`
   * ("children", "items", "parts"). Container layouters call it to recurse.
   * `metrics` and `ctx.x` describe the area the children fill.
   */
  readonly layoutChildren: (
    parts: readonly (Part | ListItemPart)[],
    key: string,
    metrics: Metrics,
    ctx: LayoutContext,
  ) => PartLayoutResult;
}

export type PlacedItemKind = "text" | "rule" | "bar" | "image" | "qr" | "cut";

export interface PlacedItem {
  kind: PlacedItemKind;
  /** Integer dots. In a Row, `y` counts from the top of that Row. In a Page, from the top of the page. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** For kind "text". Absent means 1. */
  scale?: number;
  /** For kind "cut". Absent means full. */
  cutStyle?: "partial" | "tear";
  /** For kind "text". */
  bold?: boolean;
  /** For kind "text". */
  text?: string;
  /** For kind "bar". */
  value?: number;
  /** For kind "qr". */
  data?: string;
  /**
   * For kind "image": a copy of the Part's picture, shared by every band of that Part,
   * so a Page holds everything the raster stage needs (raster-encoding, Requirement 17).
   */
  image?: ImageData;
  modules?: number;
  moduleDots?: number;
  offsetY?: number;
}

export interface Row {
  /** Dots. */
  height: number;
  items: readonly PlacedItem[];
  /** True only for a Cut_Row. */
  isCut: boolean;
}

export interface PartLayoutResult {
  rows: readonly Row[];
  notes: readonly LayoutNote[];
  /** Spans of the Parts nested inside this one, with Row indexes relative to `rows`. */
  spans: readonly PartSpan[];
}

export type PartLayouter = (
  part: Part | ListItemPart,
  metrics: Metrics,
  ctx: LayoutContext,
) => PartLayoutResult;

export interface PartSpan {
  path: readonly PathSegment[];
  firstRow: number;
  rowCount: number;
}

export type LayoutNoteKind =
  | "unsupported-character"
  | "column-dropped"
  | "truncated"
  | "extra-cells"
  | "image-scaled"
  | "qr-scaled"
  | "qr-unfit"
  | "variant-used"
  | "part-removed"
  | "budget-exceeded";

export interface LayoutNote {
  kind: LayoutNoteKind;
  path: readonly PathSegment[];
  /** Kind-specific fields, for example `character`, `position`, `removedCount`, or `kind` for `truncated`. */
  [detail: string]: unknown;
}

export interface Page {
  placedItems: readonly PlacedItem[];
  partSpans: readonly PartSpan[];
  totalLengthMm: number;
  /** One line per Row, joined with "\n". */
  plainText: string;
  layoutReport: readonly LayoutNote[];
}

export type { StyledRun };
