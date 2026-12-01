# Design Document

## Overview

Receipt Layout is a pure function, `layout(document, profile, options) -> LayoutResult`, that turns a validated `Receipt_Document` (from the `receipt-document` spec) and a `Printer_Profile` into a `Page`: a flat list of `Placed_Item`s measured in dots, a `Part_Span` per Part that produced output, the total paper length in millimetres, a `Plain_Text` rendering, and a `Layout_Report` of anything dropped, truncated or unsupported along the way. The code lives in `kit/core`, alongside the `receipt-document` model it consumes.

Layout never talks to a printer, never encodes printer commands, and never rasterizes. It has no side effects: no network, file or device access, and no mutation of its inputs. A later stage (out of scope here) turns a `Page` into printer output.

The feature divides into four largely independent concerns, which map onto the components below:

1. **Measurement** — turning a `Printer_Profile` and `Font` into `Available_Width`, `Columns`, and dot/mm conversions (Requirements 1, 2, 13).
2. **Text shaping** — wrapping, truncation, Unsupported_Character handling, Styled_Runs, numeric-value protection (Requirements 3, 5, 7, 8).
3. **Part layout** — walking the Receipt_Document's Parts (textLine, blankLine, bar, image, group, list, listItem, table, qrCode and cut) and producing Rows and Placed_Items for each, reading each Part through the types in `kit/core/src/types.ts` (Requirements 4, 6, 9, 10, 11, 16, 17, 18, 19).
4. **Budget reduction** — iteratively shrinking a laid-out Page to fit a Length_Budget by substituting Variants and removing Parts (Requirement 12).

## Research

**Relationship to `receipt-document`.** This feature consumes the `ReceiptDocument` and `Part` types from `kit/core/src/types.ts`, which are computed from the standard Part definitions in `kit/core/src/parts`, and the Path convention (`readonly (string | number)[]`) used by `ValidationError` in `kit/core/src/result.ts`. Layout does not re-validate the document — Requirement 14.1 says the Layout_Engine accepts "any Receipt_Document that the Validator accepts," so `layout` takes an already-validated `ReceiptDocument` value (the success branch of `ValidationResult`) as its input type, not an `unknown`. This keeps the two features' responsibilities separate: `receipt-document` guarantees shape and option ranges; `receipt-layout` only has to guard against the printer-profile-specific failure modes in Requirement 1 and 14.8, and against a Part name it has no layouter for (Requirement 19), which are its own concern, not the document's.

The `Part` types are the ones the Builder and Validator already use: a Part is `{ name, ...options, priority?, variants? }` (a cut has neither `priority` nor `variants`), `StyledRun` is `{ text, bold }`, and `ImageData` is `{ data, width, height, byteSize }`. A `Layout_Note`'s Path and a `Validation_Error`'s Path are the same shape and can share formatting code later if needed.

**Font metrics and Unicode width.** The requirements fix a monospace model: "Each Font has a fixed advance width in dots per character cell and a fixed line height in dots" (Introduction), and "THE Layout_Engine SHALL count one Unicode code point as one character for width and position purposes" (3.7). This sidesteps the usual hard part of terminal-style text layout (variable-width East Asian characters, combining marks) by declaring every code point exactly one cell wide. The design counts characters with `Array.from(text)` (which iterates by code point, correctly handling surrogate pairs) rather than `text.length` (which counts UTF-16 code units and would double-count astral characters such as many emoji).

**Line-breaking approach.** Requirement 7 describes a fairly standard greedy line-breaking algorithm (break at the last space that fits; if a single word is too long, break after interior punctuation or at the column boundary) with two added constraints: never invent characters (no hyphenation), and never break inside a numeric value. This is simple enough to hand-write (it's the same algorithm as a basic word-wrap) rather than pull in a text-shaping library, and hand-writing it keeps the "no inserted hyphen" and "no break inside a number" rules enforceable directly rather than fighting a library's own hyphenation.

## Architecture

```mermaid
graph TD
    RD[Receipt_Document] --> LE[layout]
    PP[Printer_Profile] --> PV[validateProfile]
    PV -->|ok| MEAS[Measurement: Available_Width, Columns, Placement_Offset]
    PV -->|fail| FAIL[Failure Result]
    MEAS --> PL[Part_Layouter]
    RD --> PL
    RD --> CP[checkParts]
    CP -->|unknown name| FAIL
    CP -->|ok| PL
    PL --> ROWS[Rows + Placed_Items + Layout_Notes]
    ROWS --> BUD[Budget_Reducer]
    LO[Layout_Options] --> BUD
    BUD --> PAGE[assemblePage]
    PAGE --> OUT[Page]

    subgraph Part_Layouter
      TXT[Text_Shaper] --> PL
      TBL[Table_Layouter] --> PL
      LST[List_Layouter] --> PL
      IMG[Image_Layouter] --> PL
      QRL[QR_Layouter] --> PL
      BARL[Bar_Layouter] --> PL
      CUTL[Cut_Layouter] --> PL
    end
```

- **`validateProfile`** checks Requirement 1's field-level rules (Paper_Width enum, Content_Width bounds, positivity, Print_Head_Width ≥ Paper_Width) and returns a `LayoutResult` failure naming the first invalid field, or the normalized profile (with `Content_Width` defaulted to `Paper_Width`) on success.
- **Measurement** derives `Available_Width`, `Columns`, `Placement_Offset` once from the profile (Requirements 2, 13) and threads them down, recomputing `Available_Width`/`Columns` locally wherever a Part narrows them (indent, list marker, table column).
- **Part_Layouter** walks the Parts of the document in order, and recursively the `children` of group and listItem and the `items` of list, dispatching by `part.name` to a sub-layouter: text (textLine, blankLine), bar (by Bar_Run), image, qr, cut, list, table and group. The dispatch map is typed `Record<Part["name"] | "listItem", PartLayouter>`, so a Part added to the registry without a layouter fails to compile, and a name outside the map is never reached because `checkParts` rejects it first (Requirement 19). It reads `part.name` and its options through the types in `kit/core/src/types.ts`, with no dependency on `receipt-document`'s Zod schemas at runtime.
- **Text_Shaper** is shared by every Part that renders text (text lines, list items, table cells): it resolves Unsupported_Characters to placeholders, wraps lines, truncates non-numeric overflow, and carries Styled_Run boundaries through wrapping.
- **Table_Layouter** and **List_Layouter** build on Text_Shaper for cell/item text, adding column-width/dropping logic and marker-alignment logic respectively.
- **Image_Layouter** computes image width/height and splits tall images into Band-sized Placed_Items. **QR_Layouter** sizes a QR code in whole dots per module and splits a tall one the same way. **Bar_Layouter** scales a Bar_Run. **Cut_Layouter** produces the feed Row.
- **Budget_Reducer** runs only when `Layout_Options.Length_Budget` is supplied and the initial total length exceeds it; it re-runs Part_Layouter on a reduced Part list/Variant selection rather than trying to shrink already-placed output in place, which keeps Part_Layouter the single source of truth for how a Part becomes Rows. It never touches a cut or a Part with a cut inside it.
- **`assemblePage`** computes Part_Spans from the Row ranges each Part produced, computes total length in mm, renders Plain_Text from the Rows, and packages the accumulated Layout_Report.

## Components and Interfaces

### Printer profile and validation

```ts
interface Font {
  characters: ReadonlySet<string>; // code points with a Glyph
  cellWidth: number;  // dots per character cell
  lineHeight: number; // dots per line
}

interface PrinterProfile {
  paperWidth: number;      // dots; must be 384, 512 or 576
  contentWidth?: number;   // dots; defaults to paperWidth
  dotsPerMm: number;
  cutterMm: number;
  bandLimit: number;       // dots
  printHeadWidth: number;  // dots
  font: Font;
  qrModuleDots?: number;   // largest dots per QR module; defaults to 4
}

interface NormalizedProfile extends Required<Pick<PrinterProfile, "paperWidth" | "dotsPerMm" | "cutterMm" | "bandLimit" | "printHeadWidth" | "font" | "qrModuleDots">> {
  contentWidth: number;      // always present after normalization
  placementOffset: number;   // floor((printHeadWidth - paperWidth) / 2)
}

type FieldFailure = { ok: false; field: string; message: string };

function validateProfile(profile: PrinterProfile): { ok: true; profile: NormalizedProfile } | FieldFailure;
```

`validateProfile` checks, in this order (first failure wins, matching how `receipt-document`'s Validator reports one problem per call site rather than racing to report all profile problems — Requirement 1 only asks for *a* failure naming *the* field, not an exhaustive list):

1. `paperWidth` is one of `384 | 512 | 576` (1.4, 1.5).
2. `dotsPerMm`, `bandLimit`, `printHeadWidth` are finite and `> 0`; `qrModuleDots`, if present, is a positive whole number; `cutterMm` is finite and `>= 0` (1.7).
3. `printHeadWidth >= paperWidth` (1.8).
4. `contentWidth`, if present, is `<= paperWidth` and `>= font.cellWidth` (1.6); if absent, defaults to `paperWidth`.

### Layout entry point

```ts
interface LayoutOptions {
  lengthBudgetMm?: number;
}

type LayoutFailure = { ok: false; field: string; message: string };
type LayoutSuccess = { ok: true; page: Page };
type LayoutResult = LayoutSuccess | LayoutFailure;

function layout(
  document: ReceiptDocument,
  profile: PrinterProfile,
  options?: LayoutOptions,
): LayoutResult;
```

`layout` never throws (Requirement 14.2, 14.8): it calls `validateProfile` first and returns its failure unchanged on error, then `checkParts` and returns its failure unchanged on error; otherwise it clones nothing from its inputs into its output by reference in a way that would let a caller-side mutation of the output affect `document`/`profile` (Requirement 14.3 — achieved by only ever reading from `document`/`profile`, never storing a reference to a sub-object of either inside the returned `Page`; every `Placed_Item`, `Part_Span` and `Plain_Text` line is newly constructed).

### Unrecognised Parts

```ts
function checkParts(document: ReceiptDocument): { ok: true } | { ok: false; field: string; message: string };
```

`checkParts` walks every Part before layout starts: the top-level `parts`, every `children` array (group and listItem), every `items` entry of a list, and every entry of `variants`, at any depth. Its set of known names is the keys of the Part_Layouter dispatch map. The first Part whose `name` is not in that set makes `layout` return `{ ok: false, field: <Path of the Part joined with dots>, message: 'Unknown Part name "<name>" at <Path>.' }` (Requirements 14.9, 19.1). Layout never lays such a Part out as an empty container and never skips it (19.2). Documents that came out of the Validator and the Expander never trigger it. It guards a hand-built value that bypassed the Validator and a Custom_Part the Expander did not expand. A test asserts that the dispatch keys equal the names in `standardRegistry`, so a Part added to the registry without a layouter fails a test as well as the type check (19.3).

### Measurement

```ts
interface Metrics {
  availableWidth: number; // dots, net of any indent passed in
  columns: number;        // floor(availableWidth / font.cellWidth)
}

function metrics(availableWidth: number, font: Font): Metrics;

function narrow(parent: Metrics, font: Font, reserveDots: number): Metrics;
// availableWidth' = max(0, parent.availableWidth - reserveDots); columns' = floor(availableWidth' / font.cellWidth)
```

An `indent` is applied through `narrow`, but it is first limited so that at least one character cell remains. When the limit applies, a `truncated` Layout_Note of kind `indent` is added for the Part (Requirement 2.6), so that no Placed_Item can fall outside the Available_Width on a narrow paper with a large indent.

`metrics` is the single formula behind Requirement 2: callers that need Columns after an indent, after a list marker, or inside a table column all call `narrow` (or build a fresh `Metrics` from a reduced width) rather than re-deriving the floor-division anywhere else. Requirement 2.4/2.9 ("no fixed Columns value for any Paper_Width", "no per-printer constants") is satisfied structurally: the only numeric inputs to `metrics` are values read from `profile`/`font` or Part options, never a literal tied to 384/512/576.

### Text shaping

```ts
interface StyledRun {
  text: string;   // one or more complete Unicode code points
  bold: boolean;
}

interface ShapedChar {
  codePoint: string;
  bold: boolean;
  isPlaceholder: boolean; // true for an Unsupported_Character substitution
}

interface ShapedLine {
  chars: readonly ShapedChar[]; // length <= columns; never includes a leading/trailing break space
  truncated: boolean;
}

function shapeText(
  runs: readonly StyledRun[],
  columns: number,
  font: Font,
  isNumeric: boolean,
): { lines: readonly ShapedLine[]; notes: readonly LayoutNote[] };
```

`shapeText` is the implementation of Requirements 3, 5, 7 and 8, used by text lines, list items and table cells alike:

1. **Flatten to code points.** `runs` is flattened into a single sequence of `{ codePoint, bold, sourceIndex }` triples via `Array.from` per run (Requirement 3.7), keeping each code point's originating run's `bold` flag (Requirement 8.2). Invisible_Characters (U+00AD, U+200B, U+200C, U+200D, U+2060, U+FEFF) are dropped here, before any width, break or Glyph logic runs, so they never take a cell, never get a placeholder and never change a break (20.1 to 20.3). `sourceIndex` still counts them, so a Layout_Note position is the code-point index in the source text (3.2). Each Line_Break_Character (U+000A, U+000D, U+0085, U+2028, U+2029, with U+000D U+000A as one) becomes a break marker and never a `ShapedChar` (20.4, 20.5).
2. **Resolve Unsupported_Characters.** Each code point is looked up in `font.characters`. A miss becomes a `ShapedChar` with `isPlaceholder: true` and emits an `unsupported-character` Layout_Note carrying the character, the Part's Path and its code-point index in the source text (3.2, 3.3); the placeholder occupies exactly one cell so Row width is unaffected (3.4), and no other substitution is ever made (3.5).
3. **Numeric_Value handling.** A Numeric_Value is a whole cell or whole Styled_Text that matches the grammar of Requirement 5.4, or a single space-delimited word that matches it, tested after step 1 so Invisible_Characters do not count. It is never wrapped and never split (7.6). If its width is `<= columns` it is returned whole as one `ShapedLine`. If it is wider, the **Overflow_Cut** applies: keep the first `columns - 1` code points, append the Truncation_Marker, return that as one `ShapedLine` with `truncated: true`, and emit a `truncated` Layout_Note with `kind: "overflow"`, the Path and the count of removed characters (5.7, 5.10). The edge rule wins over the whole-number rule: no `ShapedLine` is ever wider than `columns` (5.9). Callers widen a column or drop columns first (Table_Layouter, steps 4 to 6 below), so the cut runs only when nothing else can make the number fit.
4. **Line breaks.** A break marker from step 1 always starts a new `ShapedLine` (7.7), checked before the width-driven algorithm runs on each segment. Two breaks in a row yield an empty `ShapedLine` between them, and a break that is the last element of the text yields no extra line (20.6). Text with no code points left after step 1 yields one empty `ShapedLine` (20.7).
5. **Width-driven wrapping**, per segment from step 4:
   - Greedily pack code points onto the current line while width stays `<= columns`.
   - A word that is a Numeric_Value is never broken at punctuation or at the boundary (7.6). A wider one takes the Overflow_Cut of step 3.
   - On overflow, prefer breaking at the most recent space that leaves a non-empty line; drop that space (it appears on neither side of the break) (7.1, 7.5).
   - If no space exists and the pending word alone exceeds `columns`, scan backward from the `columns`-th character for a punctuation character (`.,;:!?-/` and similar) whose position still leaves a non-empty prefix; break after it (7.2). Otherwise, hard-break exactly at `columns` (7.3).
   - Never insert a character that wasn't in the source (7.4) — breaking only *omits* a space or *splits* a run, never adds anything, so this holds by construction rather than needing a separate check.
6. **Non-numeric truncation**, only invoked by callers that have a hard single-line budget (e.g. a table cell that must not wrap) rather than the multi-line wrapping path above: truncate code points to leave room for the `Truncation_Marker` (an ellipsis), append the marker, and emit a `truncated` Layout_Note with the Path and the count of removed characters (5.1, 5.2, 5.3).

### Part layout

```ts
interface LayoutContext {
  readonly profile: NormalizedProfile;
  readonly path: readonly (string | number)[]; // Path of the Part being laid out
}

interface PartLayoutResult {
  rows: readonly Row[];
  notes: readonly LayoutNote[];
}

interface Row {
  height: number; // dots
  items: readonly PlacedItem[];
  isCut: boolean; // true only for a Cut_Row
}

interface PlacedItem {
  kind: "text" | "rule" | "bar" | "image" | "qr" | "cut";
  x: number; y: number; width: number; height: number; // integer dots
  bold?: boolean; // for kind "text"
  text?: string;  // for kind "text"
  value?: number; // for kind "bar"
  data?: string; modules?: number; moduleDots?: number; offsetY?: number; // for kind "qr"
}

type PartLayouter = (part: Part | ListItemPart, metrics: Metrics, ctx: LayoutContext) => PartLayoutResult;
```

A dispatch map `Record<Part["name"] | "listItem", PartLayouter>` covers all ten standard Parts, so every registered Part has a layouter or the code does not compile. Container Parts (group, list, listItem) recurse into their children's Rows and concatenate them, adjusting each child's `x`/indent via `narrow`. This dispatch map is the only place that needs to know Part *names*; everything else in Part_Layouter works on the generic `Row`/`PlacedItem` shape. Every standard Part produces at least one Row (Requirement 19.4): a text-bearing Part whose text is empty after Invisible_Characters are removed produces one empty Row.

**List_Layouter** (Requirement 6): for a list, it first computes every item's marker text, takes the max marker width, and lays out each item with:
- marker right-aligned (numeric markers) within that max width, placed at the list's base x (6.2, 6.3);
- a Marker_Gap of one cell, `gap = font.cellWidth`, between the right edge of the markers and the item text, holding no Placed_Item (6.11);
- item text starting at `baseX + markerWidth + gap` for every item, which is also the Hanging_Indent x used for continuation lines (6.1, 6.4, 6.11);
- a nested list's own base x offset by `markerWidth + font.cellWidth` from the parent's item text x (6.5);
- Columns for item text from `narrow(listMetrics, font, markerWidth + gap)` (6.6, an application of the shared `metrics`/`narrow` formula);
- on paper too narrow for the marker, the gap and one text cell, the marker is cut to the whole cells that remain and a `truncated` Layout_Note of `truncation: "marker"` is added; when not even a one-cell marker fits beside the gap and one text cell, the gap is left out and the marker keeps at most the width that leaves one cell for the text (6.7).
- marker text is `<n>.` counted from 1 when `markerStyle` is `numbered`, and `-` for every item when it is `bullet`, the default (6.8);
- a listItem's `children` are laid out below the item text with their left edge at the item text x (6.9);
- the list's own `indent` shifts the whole list, markers included (6.10).

**Table_Layouter** (Requirements 4, 5, 9): computes each column's width by:
1. Start every Table_Column at its declared minimum width: `minWidth` in character cells (default 1) times the cell width. A column's Priority is its `priority` (default 50). One Column_Gap of one cell sits between each pair of neighbouring kept columns (4.8). Gaps count against `columns` in every step below.
2. While the sum plus the Column_Gaps exceeds `columns`, drop the lowest-Priority remaining column (ties broken by higher column index first), emitting a `column-dropped` Layout_Note per drop, until the remaining minimum widths fit or one column remains (4.2–4.5).
3. If, after dropping to one column, that column's minimum still exceeds `columns`, its cell text is cut to `columns` under the `shapeText` truncation path, or the Overflow_Cut for a Numeric_Value (4.6).
4. Distribute any leftover width (`columns` minus the Column_Gaps and the sum of minimums) to non-numeric columns first, widening whichever numeric column(s) need more room to fit their value before any already-at-minimum non-numeric column is pushed below its minimum (5.5).
5. If a numeric value still doesn't fit with every non-numeric column at minimum, drop non-numeric columns in ascending Priority order (with a `column-dropped` Layout_Note each) until it fits or only the numeric column remains (5.6).
6. If a Numeric_Value is still wider than `columns` with only its own column left, `shapeText` applies the Overflow_Cut: the value is cut to `columns`, ends with the Truncation_Marker, and a `truncated` Layout_Note with `kind: "overflow"` is added. The number is never placed past the edge and never shortened without the mark and the note (5.7, 5.9, 5.10).

Every Row of the table (including header/footer Rows, per 4.7) is then laid out against the same final column set: a Row with more cells than columns drops the extra cells from Placed_Items and adds one `extra-cells` Layout_Note with the count (9.1, 9.2); a Row with fewer cells is padded with blank cells and produces no note (9.3). The Column_Gap is one blank cell added to the end of every column's text but the last, so each column's Placed_Item is one cell wider than its text and the items still meet edge to edge. Every produced Row's total width equals the table's `Available_Width` exactly (4.1), because column widths are computed to sum to `columns` (padding, if any, becomes part of the last column rather than being left unaccounted for).

**Image_Layouter** (Requirement 10): reads `image` (`width` and `height` in dots), `alignment` (default `left`), `fill` (default false), `widthMm` and `indent`. It resolves the width in this order: `fill === true` sets the width to `Available_Width` and ignores `widthMm` (10.5); else a `widthMm` sets it to `round(widthMm * dotsPerMm)` (10.3); else it is `image.width` (10.4). Then, whatever the source, a width over `Available_Width` is scaled down to `Available_Width` keeping the aspect ratio, and an `image-scaled` Layout_Note is added (10.2). The height is `max(1, round(width * image.height / image.width))` (10.8), so for one image the height never decreases as the placed width grows. Horizontal placement for a narrower-than-available image follows `alignment` (10.6): `left` places at the indent start, `center` at `floor((availableWidth - imageWidth) / 2)`, `right` at `availableWidth - imageWidth`. If the resulting height exceeds `bandLimit`, the image is split into consecutive Placed_Items each `<= bandLimit` tall that partition `[0, height)` with no gap or overlap (10.7).

**Bar_Layouter** (Requirement 16): `layoutParts` groups adjacent sibling bar Parts with the same `indent` into a Bar_Run before dispatching, because a bar's length depends on its neighbours. For a Bar_Run, let `maxAbs` be the largest `|value|`, `hasNegative` whether any value is below 0, and `W` the Available_Width. The zero axis is at `indentX + (hasNegative ? floor(W / 2) : 0)` and the longest bar has `span = hasNegative ? floor(W / 2) : W` dots (16.3, 16.4). A bar's `length` is 0 when its value or `maxAbs` is 0, else `min(span, max(1, round(|value| / maxAbs * span)))` (16.5, 16.6). A positive bar has `x = axis`, a negative bar has `x = axis - length`, and the Placed_Item of kind `bar` carries `width = length` and the `value`. Each bar is one Row of `font.lineHeight` (16.1).

**QR_Layouter** (Requirement 17): reads `data` and `indent`. It sizes the symbol and never encodes it.
1. `bytes` is the UTF-8 byte length of `data`. `QR_CAPACITY_L` is a constant table of byte-mode capacities at error correction level L for versions 1 to 40 (17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644, 718, 792, 858, 929, 1003, 1091, 1171, 1273, 1367, 1465, 1528, 1628, 1732, 1840, 1952, 2068, 2188, 2303, 2431, 2563, 2699, 2809, 2953). The version is the first whose capacity is `>= bytes`, and `modules = 17 + 4 * version` (17.1). Level L is the level at which the default `maxQrDataLength` of 2953 is the capacity of version 40.
2. `moduleDots = min(profile.qrModuleDots, floor(availableWidth / (modules + 8)))`, and `side = (modules + 8) * moduleDots`. The 8 is the Quiet_Zone of 4 modules on each side (17.2).
3. If `moduleDots < 1`, or no version holds `bytes`, nothing is placed. The layouter produces one text Row reading `[QR code does not fit]`, cut to `columns` through the truncation path, and a `qr-unfit` Layout_Note with the Path, the width needed in dots and `availableWidth` (17.6).
4. Otherwise it produces one Row of height `side` with a Placed_Item of kind `qr` at the indent start, `width = height = side`, carrying `data`, `modules` and `moduleDots`. When `moduleDots < qrModuleDots` it adds a `qr-scaled` Layout_Note with the Path and `moduleDots` (17.3, 17.4, 17.5).
5. If `side > bandLimit`, the item is split into consecutive items that each carry the same `data`, `modules` and `moduleDots` plus an `offsetY` into the symbol, are each `<= bandLimit` tall, and cover `[0, side)` with no gap or overlap (17.7).

**Cut_Layouter** (Requirement 18): a cut produces one Row with `isCut: true`, `height = round(cutterMm * dotsPerMm)` and one Placed_Item of kind `cut` with `x = 0`, `width = contentWidth` and `height` equal to the Row height (18.1). It ignores the indent and narrowing of every ancestor, so it spans the paper inside a group or list item too (18.2). A cut always gets its Row and Part_Span, first or repeated (18.3).

### Budget reduction

```ts
interface ReductionStep {
  path: readonly (string | number)[];
  priority: number;
  kind: "variant" | "remove";
}

function reduce(
  document: ReceiptDocument,
  layoutOnce: (doc: ReceiptDocument) => { page: Page; lengthMm: number },
  lengthBudgetMm: number,
): { page: Page; notes: readonly LayoutNote[] };
```

`reduce` is only invoked when `Layout_Options.lengthBudgetMm` is set and the first `layoutOnce(document)` call exceeds it (12.1, 12.10 — when it already fits, `reduce` is skipped entirely and the Page is returned unchanged). It repeats:

1. Find the candidate set: the Reducible_Parts at the current lowest remaining Priority, where a Part with no `priority` option has the Default_Priority of 50 (12.1). A cut and a Part with a cut at any depth are never candidates (12.13). A candidate still has an unused Variant or has not yet been removed.
2. Within that Priority, process Parts in reverse document order (later Parts first) (12.4).
3. For each candidate, if it has an unexhausted Variant, replace it with its next Variant, emit a `variant-used` Layout_Note, and re-run `layoutOnce` (12.2). All Variants of every Part at the current Priority are exhausted before any Part at that Priority is removed (12.5, 15.16) — the loop only advances to "remove" actions for a given Priority after a full pass finds no remaining Variants at that Priority.
4. A Part with no remaining Variant is removed (unless it is the only Part left in the document — 12.7), a `part-removed` Layout_Note is emitted with its Path, and `layoutOnce` is re-run (12.3).
5. After each step, if the new length is `<= lengthBudgetMm`, stop immediately (12.6) — no further steps run even if later, lower-priority-looking reductions were conceivable; "lowest remaining Priority first" combined with "stop as soon as it fits" is what makes the reduction minimal in the sense Requirement 12.6 asks for.
6. If no Reducible_Part can change any further and the Page still exceeds the budget, stop and add a `budget-exceeded` Layout_Note. That state is: every Variant used, and every remaining Part is the last remaining Part, a cut, or a Part with a cut inside it (12.8, 15.15).

Because `layoutOnce` always re-runs Part_Layouter from scratch on the current (reduced) Part list, Part_Spans and Plain_Text are always recalculated consistently with whatever Parts remain (12.11) — there is no separate "patch the old Page" path to keep in sync.

### Page assembly

```ts
interface PartSpan {
  path: readonly (string | number)[];
  firstRow: number;
  rowCount: number;
}

interface LayoutNote {
  kind: "unsupported-character" | "column-dropped" | "truncated" | "extra-cells"
      | "image-scaled" | "qr-scaled" | "qr-unfit" | "variant-used" | "part-removed" | "budget-exceeded";
  path: readonly (string | number)[];
  [detail: string]: unknown; // kind-specific fields, e.g. character/position, index, removedCount
}

interface Page {
  placedItems: readonly PlacedItem[];
  partSpans: readonly PartSpan[];
  totalLengthMm: number;
  plainText: string; // one line per Row, joined with "\n"
  layoutReport: readonly LayoutNote[];
}

function assemblePage(rows: readonly Row[], partRowRanges: ReadonlyMap<string, { first: number; count: number }>, profile: NormalizedProfile, notes: readonly LayoutNote[]): Page;
```

`assemblePage` is a pure, non-recursive fold over the flat Row list that Part_Layouter (post-reduction) produced:

- `totalLengthMm = sum(row.height for row in rows) / profile.dotsPerMm + (lastRow.isCut ? 0 : profile.cutterMm)` (11.3). A trailing Cut_Row already holds the feed, so the Cutter is not added a second time.
- `partSpans` comes directly from `partRowRanges`, built incrementally as Part_Layouter visits each Part (one entry per Part that produced `>= 1` Row; a Part producing zero Rows is never inserted — 11.1, 11.7); Parts are visited in document order so Part_Spans are emitted in that order with non-overlapping `[firstRow, firstRow + rowCount)` ranges by construction (11.2).
- `plainText` renders each Row as a line of `row.height`-independent, `columns`-wide text (text Rows) by projecting each Row's text `PlacedItem`s onto a character grid and reading off the characters including placeholders (3.6, 11.4); non-text Rows (rules, bars, images, QR codes and cuts) contribute an empty line so the line count still matches the Row count (11.4).
- `placedItems` is the concatenation of every Row's items with `x` shifted by `profile.placementOffset` (13.1–13.4) — this is the one place `placementOffset` is applied, so every other component works in placement-offset-free coordinates and Requirement 13.4 (nothing else changes because of the offset) holds structurally.
- `layoutReport` is the accumulated `notes` list, in the order notes were produced; an empty list when nothing was reported (11.8).

## Data Models

```ts
// Consumed from kit/core/src/types.ts, not redefined here.
import type { ReceiptDocument, Part, ListItemPart } from "../types.js";

export interface PrinterProfile { /* see Components and Interfaces */ }
export interface LayoutOptions { /* see Components and Interfaces */ }
export interface Page { /* see Components and Interfaces */ }
export interface PlacedItem { /* see Components and Interfaces */ }
export interface PartSpan { /* see Components and Interfaces */ }
export interface LayoutNote { /* see Components and Interfaces */ }
export type LayoutResult =
  | { ok: true; page: Page }
  | { ok: false; field: string; message: string };
```

All types are plain, JSON-serializable data (no class instances, no functions), matching the receipt-document model's convention and keeping `Page` safe to pass across a worker/process boundary later if needed.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Layout never throws, on valid or invalid input

For all values generated as a `ReceiptDocument` (valid, from the Test_Input_Generator shared with `receipt-document`) paired with either a valid `PrinterProfile` or a `PrinterProfile` deliberately mutated to violate one field rule from Requirement 1, calling `layout(document, profile, options)` returns a `LayoutResult` and does not throw.

**Validates: Requirements 14.2, 14.8, 15.1**

### Property 2: Layout does not mutate its inputs

For all valid `ReceiptDocument`s, `PrinterProfile`s and `LayoutOptions`, a deep clone of each input taken before calling `layout` is deeply equal to that input after `layout` returns.

**Validates: Requirements 14.3, 15.2**

### Property 3: Layout is deterministic

For all valid `ReceiptDocument`s, `PrinterProfile`s and `LayoutOptions`, calling `layout` twice with the same (unmutated) arguments produces deeply equal `Page`s.

**Validates: Requirements 14.4, 15.17**

### Property 4: Placed items stay within bounds, with integer dots

For all valid `ReceiptDocument`s and `PrinterProfile`s, every `PlacedItem` in the resulting `Page` has integer `x`, `y`, `width`, `height`; `x >= 0`, `y >= 0`; and `x + width <= placementOffset + contentWidth`.

**Validates: Requirements 2.5, 11.5, 14.5, 15.3**

### Property 5: Invalid printer profile fields are rejected by name

For all `PrinterProfile`s mutated at exactly one of `paperWidth` (outside {384, 512, 576}), `contentWidth` (outside its valid range), `dotsPerMm`/`bandLimit`/`printHeadWidth` (not a positive number), `qrModuleDots` (not a positive whole number), `cutterMm` (negative), or `printHeadWidth` (less than `paperWidth`), `layout` returns a failure whose `field` names that exact field.

**Validates: Requirements 1.5, 1.6, 1.7, 1.8**

### Property 6: Columns formula

For all `availableWidth` and `font.cellWidth` combinations (including those arising from Content_Width, indents, list markers and table columns), the `columns` the Layout_Engine uses for that context equals `floor(availableWidth / cellWidth)`, and when `availableWidth` is not an exact multiple of `cellWidth` the leftover dots hold no `PlacedItem`. An `indent` that would leave less than one cell is reduced so that one cell remains, with a `truncated` Layout_Note of kind `indent`.

**Validates: Requirements 2.1, 2.2, 2.3, 2.5, 2.6, 6.6**

### Property 7: Unsupported characters are reported and placeholder-substituted

For all text containing Unsupported_Characters at known positions, the `Layout_Report` contains exactly one `unsupported-character` Layout_Note per occurrence, each with the correct character, Path and code-point position; the Page and Plain_Text contain a placeholder occupying exactly one character cell at each such position, and no other character is substituted.

**Validates: Requirements 3.2, 3.3, 3.4, 3.5, 15.9**

### Property 8: Plain_Text mirrors the Page character-for-character

For all valid `ReceiptDocument`s, `Plain_Text` has exactly one line per Row, each text Row's line is exactly `columns` characters wide, and the character at every position in `Plain_Text` equals the character placed at the corresponding position in the Page, including placeholders and excluding any style markup.

**Validates: Requirements 3.6, 8.5, 11.4**

### Property 9: Table rows always fill the available width

For all Tables and `PrinterProfile`s, every Row of the Table (including header and footer Rows) has a total width equal to the Table's `Available_Width`.

**Validates: Requirements 4.1, 15.8**

### Property 10: Column dropping follows Priority order and preserves remaining order

For all Tables whose Table_Column minimum widths, plus one Column_Gap between neighbours, exceed the Table's Columns, the Layout_Engine drops whole columns in ascending Priority order (ties broken by higher column index first) until the remaining minimums fit or one column remains; each drop produces a `column-dropped` Layout_Note naming the Table's Path and the dropped index; the surviving columns keep their original relative order; and every Row drops exactly the cells of dropped columns, including header and footer Rows.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.7, 4.8**

### Property 11: Truncation always ends in the marker and stays in bounds

For all non-numeric text that the Layout_Engine truncates to fit, the result ends with the Truncation_Marker, the marker plus retained text together fit within the available width, and a `truncated` Layout_Note is added naming the Path and the number of characters removed.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 12: Numeric values are never split, and never shortened without a mark

For all Numeric_Values that fit the Available_Width of their context, the text in the Page equals the source text with Invisible_Characters removed, and no line break falls inside it. Where one does not fit, the Layout_Engine first widens its column by taking width from non-numeric columns, then drops non-numeric columns in ascending Priority order (each with a `column-dropped` Layout_Note). A number that still does not fit is handled by Property 39 and is never shortened without a mark.

**Validates: Requirements 5.4, 5.5, 5.6, 7.6, 15.11**

### Property 13: Variant substitution never adds a truncation marker

For all Parts replaced by a Variant under a Length_Budget, the resulting text contains no Truncation_Marker that was not already present in the Variant's own source text, and no `truncated` Layout_Note is attributed to that substitution.

**Validates: Requirements 5.8**

### Property 14: List alignment is uniform across all items

For all lists with items numbering from 1 to 120, the x position of every item's text is equal across all items in the list, the right edge of every item marker is equal across all items, every marker is allotted the width of the widest marker in the list, the item text starts one cell (the Marker_Gap) to the right of the right edge of the markers, for bullet and numbered lists alike, and continuation lines of a wrapped item start at that same text x position (Hanging_Indent).

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 15.12**

### Property 15: Nested list indent

For all lists nested inside a list item, the nested list's base x position equals the parent item's text x position plus the parent's marker width plus one character cell.

**Validates: Requirements 6.5**

### Property 16: Word wrapping preserves words and inserts nothing

For all text, the sequence of words recovered by rejoining the wrapped lines (treating a break at a space as removing exactly that space, and a hard or punctuation break as rejoining the two pieces) equals the sequence of words in the source text, with none added, lost or reordered, and with no character present in the wrapped output that was not present in the source text; and no wrapped line begins or ends with the space at which it was broken.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 15.4, 15.10, 15.18**

### Property 17: Wrapping is monotonic in available width

For all text and for all `columns` values `n <= m`, the number of lines produced when wrapping at `m` columns is no greater than the number of lines produced when wrapping at `n` columns.

**Validates: Requirements 15.5**

### Property 18: Wider paper never grows a Part's height, absent reporting

For all Parts and all `Paper_Width` values `a <= b`, the height of that Part laid out at `b` is no greater than its height laid out at `a`, unless layout at `a` produced a `column-dropped`, `truncated`, `image-scaled` or `qr-scaled` Layout_Note for that Part, or the Part is an image with `fill` set to true. A picture scaled down on the narrower paper is allowed to be taller on the wider one, and Property 32 bounds how much taller.

**Validates: Requirements 15.6**

### Property 19: Explicit line breaks always start a new Row

For all text containing an explicit line-break character, a new Row begins exactly at each such position, with the text before and after the break placed on separate Rows.

**Validates: Requirements 7.7**

### Property 20: Bold styling maps exactly onto its Styled_Run, across wraps

For all text composed of one or more Styled_Runs with mixed bold/non-bold, the bold flag of every placed character equals the bold flag of the Styled_Run that covered that character's position in the source text, including after the text has wrapped across multiple Rows.

**Validates: Requirements 8.2, 8.3**

### Property 21: Bold does not change where lines break

For all text, replacing the bold flags of its Styled_Runs (without changing any character) does not change the positions at which the Layout_Engine breaks lines.

**Validates: Requirements 8.4**

### Property 22: Extra and missing table cells are handled without data loss elsewhere

For all table Rows with more cells than Table_Columns, the Layout_Engine lays out exactly one cell per column, leaves the extra cells out of the Placed_Items, and adds one `extra-cells` Layout_Note naming the Row's Path and the extra count; for all Rows with fewer cells than columns, the missing cells are filled with blank cells and no Layout_Note is added.

**Validates: Requirements 9.1, 9.2, 9.3**

### Property 23: Image sizing respects fill, physical size and the available width

For all images, the placed width is never greater than `Available_Width`; with a declared physical width in mm and no fill option, the placed width in dots equals `round(mm * Dots_Per_Mm)` unless that exceeds `Available_Width`, in which case it is scaled down keeping aspect ratio with an `image-scaled` Layout_Note added; with the fill option, the placed width equals `Available_Width` exactly, keeping aspect ratio; and without a declared physical width, the image's own declared dot width is used as the starting point for the same rules. Where the image fits `Available_Width` on two different Paper_Widths without triggering a scale-down on either, its physical width in mm is the same on both.

**Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5, 15.13**

### Property 24: Narrower images are placed according to alignment

For all images narrower than `Available_Width` with an alignment of left, center or right (left by default), the image's x position matches that alignment's formula relative to the available width.

**Validates: Requirements 10.6**

### Property 25: Tall images are tiled without gap or overlap

For all images taller than `Band_Limit`, the Placed_Items produced for that image each have height no greater than `Band_Limit`, and together they partition the image's full height range with no gap and no overlap.

**Validates: Requirements 10.7**

### Property 26: Page bookkeeping is internally consistent

For all valid `ReceiptDocument`s, the `Part_Span`s are ordered and non-overlapping and cover exactly the Parts that produced at least one Row; the Placed_Items' vertical order matches their Part_Spans' Row order top to bottom; and `totalLengthMm` equals total Row height in dots divided by `Dots_Per_Mm` plus `Cutter`, with the `Cutter` left out when the last Row is a Cut_Row.

**Validates: Requirements 11.1, 11.2, 11.3, 11.6, 11.7, 12.11, 15.14**

### Property 27: Placement offset shifts x only, and only when the head is wider

For all valid `ReceiptDocument`s and all profiles with a 58 mm-equivalent Paper_Width, the Page laid out with an 80 mm-equivalent Print_Head_Width equals the Page laid out with Print_Head_Width equal to Paper_Width, except that every Placed_Item's x is increased by `floor((printHeadWidth - paperWidth) / 2)`; when Print_Head_Width equals Paper_Width that offset is 0.

**Validates: Requirements 13.1, 13.2, 13.3, 13.4, 15.7**

### Property 28: A length budget is met or clearly reported, and never empties the document

For all valid `ReceiptDocument`s laid out with a Length_Budget, the resulting `totalLengthMm` is no greater than the Length_Budget, or the Page has a `budget-exceeded` Layout_Note and no Reducible_Part can change any further; in every case the Page contains at least one Part.

**Validates: Requirements 12.7, 12.8, 12.12, 15.15**

### Property 29: Budget reduction is ordered, exhausts Variants before removal, and is minimal

For all valid `ReceiptDocument`s laid out with a Length_Budget that forces at least one reduction, every reduction step touches the Reducible_Part with the current lowest remaining Priority (a Part with no `priority` counts as 50) among not-yet-fully-reduced Parts, with ties broken by later document position first; every Variant of every Part at a given Priority is used before any Part at that Priority is removed; reduction stops at the first point the total length no longer exceeds the Length_Budget, so no Part changes after that point; and no cut, and no Part with a cut inside it, is ever removed or replaced.

**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 15.16**

### Property 30: No budget means no change

For all valid `ReceiptDocument`s laid out without a Length_Budget, every Part is kept and every Part uses its first (full) version, with no `variant-used` or `part-removed` Layout_Notes.

**Validates: Requirements 12.9**

### Property 31: A document that already fits its budget is laid out unchanged

For all valid `ReceiptDocument`s whose unbudgeted total length already does not exceed a given Length_Budget, laying out that document with the Length_Budget produces a Page identical to laying it out without one.

**Validates: Requirements 12.10**

### Property 32: An image's height follows its placed width

For all images and all `Paper_Width` values `a <= b`, the placed height is `max(1, round(placedWidth * height / width))` at both widths. When the image was neither scaled down nor filled at `a`, its placed width and height at `b` equal those at `a`. When it was scaled down or filled at `a`, its height at `b` is greater than or equal to its height at `a`. For an image without `fill`, the height at `b` never exceeds the height the image has at its own unscaled width (`widthMm` converted, or `image.width`). This is the bound that Property 18 relies on when it excepts scaled and filled images.

**Validates: Requirements 10.2, 10.3, 10.4, 10.5, 10.8, 15.6, 15.19**

### Property 33: Invisible characters and line breaks never print

For all text that contains Invisible_Characters and Line_Break_Characters in any position and any mix, no `PlacedItem` text and no `Plain_Text` line contains any of them or a placeholder for them; the Layout_Report has no `unsupported-character` Layout_Note for them; the lines are the same as the lines of the text with the Invisible_Characters removed; a U+000D U+000A pair breaks once; a trailing line break adds no Row; and every unsupported-character position that is reported counts the Invisible_Characters before it.

**Validates: Requirements 3.2, 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8, 15.20**

### Property 34: Every registered Part produces something on the page

For every name in `standardRegistry` (read at run time, so a Part added later is covered), a valid sample Part of that name laid out by `layout` produces at least one Row and a Part_Span at its Path, and, for every name except `blankLine`, at least one Placed_Item. The keys of the dispatch map equal the registered names.

**Validates: Requirements 19.3, 19.4, 15.21**

### Property 35: A Part name with no layouter fails by Path

For all valid documents in which one Part at any depth (top level, `children`, list `items` or `variants`) has its `name` changed to a name that is not a standard Part name, `layout` returns a failure whose `field` is the Path of that Part and whose message contains the name, and returns no Page.

**Validates: Requirements 14.9, 19.1, 19.2, 15.22**

### Property 36: QR codes are sized in whole modules and stay on the paper

For all qrCode Parts and valid profiles, the QR Placed_Items together form a square of side `(modules + 8) * moduleDots` with `moduleDots` a whole number of dots, at most `qrModuleDots`, and `modules = 17 + 4 * version` for the smallest version at level L that holds the data; the square lies inside the Available_Width; a `qr-scaled` Layout_Note is present exactly when `moduleDots < qrModuleDots`; when not even 1 dot per module fits, no `qr` item is placed, a `qr-unfit` Layout_Note is present, and one text Row reads `[QR code does not fit]` cut to the Columns; and the bands of a tall code cover the side with no gap or overlap.

**Validates: Requirements 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7, 15.23**

### Property 37: Every cut gets one feed Row and is never removed

For all documents with cut Parts, in any nesting and under any Length_Budget, the Page has exactly one Cut_Row and one Part_Span per cut, in document order; each Cut_Row has height `round(cutterMm * dotsPerMm)` and one `cut` item spanning the Content_Width whatever the surrounding indent; and no cut, and no Part with a cut inside it, appears in a `part-removed` or `variant-used` Layout_Note.

**Validates: Requirements 11.3, 12.13, 18.1, 18.2, 18.3, 18.4, 18.5, 15.24**

### Property 38: Bars are scaled against their Bar_Run

For all Bar_Runs, the bar Placed_Items lie inside the Available_Width; positive bars grow right of the zero axis and negative bars grow left of it; the bar with the largest absolute value has the full span; every other length is `round(|value| / maxAbs * span)`, at least 1 for a non-zero value; and an all-zero Bar_Run has lengths of 0 and still has its Rows and Part_Spans.

**Validates: Requirements 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 15.25**

### Property 39: A number that cannot fit is cut with a mark, reported, and stays on the paper

For all Numeric_Values wider than the Available_Width of a context in which no other column can be dropped (a lone table column, a textLine, a listItem, or a word in wrapped text), the placed text is the first `columns - 1` code points of the source, with Invisible_Characters removed, followed by the Truncation_Marker; it is no wider than `columns`; it lies inside the paper edge; and the Layout_Report holds one `truncated` Layout_Note of kind `overflow` with the Path and the count of removed characters. No Numeric_Value is ever shortened without both the marker and the note.

**Validates: Requirements 5.4, 5.7, 5.9, 5.10, 7.6, 15.3, 15.11**

#### Property reflection

The prework surfaced several groups of acceptance criteria that collapse into one property each:

- Every field-level profile validation rule (1.5–1.8) is one instance of "mutate one field out of its valid range, expect a failure naming that field," so they are combined into **Property 5** with one mutation per field rather than four separate properties.
- The Columns formula (2.1) and its three contexts of use — Content_Width (2.2), indents (2.3), and the leftover-dots rule (2.5) — are the same formula applied to different `availableWidth` inputs, so they are combined into **Property 6**; the list-marker Columns rule (6.6) reuses the same formula and is folded in too rather than restated.
- Unsupported-character detection, per-occurrence reporting, placeholder substitution and the "no other substitution" rule (3.2–3.5) describe one mechanism from four angles and are combined into **Property 7**.
- Plain_Text's line count, line width and character-for-character correspondence to the Page (3.6, 11.4) and the "no style markup in Plain_Text" rule (8.5) are all instances of "Plain_Text is a faithful rendering of the Page," combined into **Property 8**.
- Column dropping's trigger (4.2), tie-break (4.3), reporting (4.4), order-preservation (4.5) and per-row cell removal (4.7) describe one algorithm and are combined into **Property 10**.
- Truncation's marker requirement (5.1), its Layout_Note (5.2) and its bounds requirement (5.3) are three facets of one truncation step, combined into **Property 11**.
- Numeric-value protection (5.4), the column-widening-before-dropping order (5.5), the drop-as-last-resort rule (5.6), and the "never break inside a number" rule (7.6) all describe the same "numbers are never split" guarantee applied at different levels of the table-sizing algorithm, combined into **Property 12**.
- List alignment (6.1–6.4) is restated directly from Requirement 15.12's own "for all lists with items 1 to 120" property rather than split into four; it already subsumes the per-criterion versions.
- The word-wrap break rules (7.1–7.5), the no-invention rule (7.4) and Requirement 15.4/15.18's own wrapping-preservation and no-invention properties describe the same mechanism from the algorithm's perspective and from the outside-observable perspective, combined into **Property 16** (one property, stated as the observable word-preserving, nothing-invented guarantee, which the break rules exist to satisfy).
- Bold-run correspondence (8.2) and its persistence across a wrap (8.3) are the same correspondence checked before and after wrapping, combined into **Property 20**.
- Image width resolution order (10.1, 10.3, 10.4), the fill option (10.5) and the scale-down/physical-size guarantee (15.13) are one width-resolution pipeline with several inputs, combined into **Property 23**.
- The budget mechanism's ordering (12.1, 12.4), Variant-before-removal rule (12.2, 12.3, 12.5) and stopping rule (12.6) are one reduction loop described from several angles, combined into **Property 29**; the outcome guarantees (12.7, 12.8, 12.12) are a separate, outcome-only property (**Property 28**) since they describe *what* holds at the end rather than *how* the loop gets there, and keeping them separate lets each be tested without re-deriving the whole reduction trace.
- The "no Length_Budget" baseline (12.9) and the "already fits" baseline (12.10) are two different starting conditions with two different expected baselines (full document vs. budgeted-but-untouched document), so they remain **Property 30** and **Property 31** rather than being merged — merging them would hide which baseline a failing test actually broke.
- The two gaps in the Page metamorphic rule are one property each: the picture that was scaled down (**Property 32**, with the Property 18 exception) and the characters that must never print (**Property 33**).
- The number rule was one property that could not be met together with the paper edge. It is now two: a number that fits is never split or changed (**Property 12**), and a number that cannot fit is cut with a mark and a note (**Property 39**).
- The QR code, cut and bar layouts each get their own property (**36**, **37**, **38**) because each has its own sizing rule. The coverage and unknown-name guards (**34**, **35**) are kept apart so a missing layouter and a bad name fail separately.

## Error Handling

- `layout` returns a `LayoutResult` — `{ ok: true; page }` or `{ ok: false; field; message }` — and never throws; this is the only error channel (Requirement 14.2, 14.8).
- Profile validation (`validateProfile`) runs before any Part is laid out, so a bad profile never gets partway through Part_Layouter; it returns the first field-level problem found, which is sufficient because Requirement 1 only asks for *a* failure naming *the* field, not an exhaustive list.
- Once the profile is valid and `checkParts` has passed, layout is unconditional: every Part name in the document has a layouter, because `checkParts` rejects any other name with a failure naming its Path (Requirement 19.1), and the dispatch map is typed `Record<Part["name"] | "listItem", PartLayouter>`, so adding a Part to the registry without a layouter does not compile and also fails the coverage test (19.3). An unrecognised name is never treated as an empty container and never skipped.
- Internal invariants (e.g. a negative width reaching `narrow`) are prevented by construction — `narrow` clamps to `max(0, ...)` rather than ever producing a negative `availableWidth` that could cascade into a thrown `RangeError` from a downstream array allocation.
- Budget reduction's loop has an explicit termination guarantee independent of floating-point total-length comparisons never quite reaching the budget: the loop also stops once no candidate Parts remain (all Variants exhausted and only the last Part left), which is exactly the Requirement 12.7/12.8 condition, so the loop cannot spin forever even if a pathological `Length_Budget` can never be met.

## Testing Strategy

This feature is almost entirely pure functions over structured data — `layout`, `shapeText`, `metrics`, column-width resolution, image sizing — so it is a strong fit for property-based testing, and Requirement 15 directly specifies twenty-five "for all" properties that this design's 39 properties above are built from (with folding, per the reflection).

**Library**: [`fast-check`](https://fast-check.dev), run through `vitest`, matching the `receipt-document` feature's existing choice and `kit/core`'s `vitest.config.ts`. Each property test:

- Runs a minimum of 100 iterations (`fc.assert(fc.property(...), { numRuns: 100 })`).
- Is tagged with a comment referencing its design property, e.g. `// Feature: receipt-layout, Property 12: Numeric values are never split, and never shortened without a mark`.
- Lives in `kit/core/test/`.
- Reuses the `receipt-document` feature's `receiptDocumentArbitrary`/`partArbitrary` (from its Test_Input_Generator) for the `ReceiptDocument` input, so this feature's tests never need their own document generator; a small `printerProfileArbitrary` and `layoutOptionsArbitrary` are added alongside it in `kit/core/test/` for the inputs unique to this feature.

**Unit and example-based tests** cover what the properties don't, per the "Unit Testing Balance" guidance:

- Specific characters named in Requirement 3.1 (£, €, °, accented letters, curly quotes) placed and round-tripped through Plain_Text.
- The three allowed Paper_Width values (384, 512, 576) each laid out successfully end-to-end (1.4).
- The empty `Layout_Report` case for a document with nothing to report (11.8).
- A hand-written astral-character (surrogate-pair) example to pin down code-point counting (3.7).
- The exact boundary where a list marker leaves less than one character cell for item text (6.7).
- The exact boundary where a single remaining table column's minimum width still exceeds Columns, forcing truncation (4.6).
- One golden-path example per major component: a simple text line, a simple table, a simple list, a simple image, and one full small receipt laid out end-to-end, to keep a readable baseline alongside the property tests.
- The registry coverage test (Property 34), which builds a sample for every name in `standardRegistry` and fails on a name with no layouter, and a unit test that an unknown name fails by Path (Property 35).
- QR capacity spot checks that pin version 1 (17 bytes, 21 modules) and version 40 (2953 bytes, 177 modules), the byte-length boundary at 2953 and 2954, and a QR code that does not fit a narrow paper.
- A Numeric_Value one cell wider than its column, and the same value one cell narrower, to pin the Overflow_Cut boundary.

No printer hardware, network, or file I/O is involved in this feature, so no integration or smoke tests against a live service are needed — everything here is in-process logic over plain data, consistent with the Introduction's "pure function" framing and Requirement 14.7.
