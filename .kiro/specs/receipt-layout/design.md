# Design Document

## Overview

Receipt Layout is a pure function, `layout(document, profile, options) -> LayoutResult`, that turns a validated `Receipt_Document` (from the `receipt-document` spec) and a `Printer_Profile` into a `Page`: a flat list of `Placed_Item`s measured in dots, a `Part_Span` per Part that produced output, the total paper length in millimetres, a `Plain_Text` rendering, and a `Layout_Report` of anything dropped, truncated or unsupported along the way. The code lives in `kit/core`, alongside the `receipt-document` model it consumes.

Layout never talks to a printer, never encodes printer commands, and never rasterizes. It has no side effects: no network, file or device access, and no mutation of its inputs. A later stage (out of scope here) turns a `Page` into printer output.

The feature divides into four largely independent concerns, which map onto the components below:

1. **Measurement** — turning a `Printer_Profile` and `Font` into `Available_Width`, `Columns`, and dot/mm conversions (Requirements 1, 2, 13).
2. **Text shaping** — wrapping, truncation, Unsupported_Character handling, Styled_Runs, numeric-value protection (Requirements 3, 5, 7, 8).
3. **Part layout** — walking the Receipt_Document's Parts (text lines, lists, tables, images, groups) and producing Rows and Placed_Items for each, consulting the receipt-document Part Registry's shape only (not its validation) (Requirements 4, 6, 9, 10, 11).
4. **Budget reduction** — iteratively shrinking a laid-out Page to fit a Length_Budget by substituting Variants and removing Parts (Requirement 12).

## Research

**Relationship to `receipt-document`.** This feature consumes the `ReceiptDocument`/`PartInstance` types and the `Path` convention (`readonly (string | number)[]`) defined in `.kiro/specs/receipt-document/design.md`. Layout does not re-validate the document — Requirement 14.1 says the Layout_Engine accepts "any Receipt_Document that the Validator accepts," so `layout` takes an already-validated `ReceiptDocument` value (the success branch of `ValidationResult`) as its input type, not an `unknown`. This keeps the two features' responsibilities separate: `receipt-document` guarantees shape and option ranges; `receipt-layout` only has to guard against the printer-profile-specific failure modes in Requirement 1 and 14.8, which are its own concern, not the document's.

The receipt-document design's `PartInstance` shape (`{ name, options, priority?, variants? }`) and its `Path` type (array of string/number keys from the document root) are reused as-is, so a `Layout_Note`'s Path and a `Validation_Error`'s Path are the same shape and can share formatting/debugging code later if needed.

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
    end
```

- **`validateProfile`** checks Requirement 1's field-level rules (Paper_Width enum, Content_Width bounds, positivity, Print_Head_Width ≥ Paper_Width) and returns a `LayoutResult` failure naming the first invalid field, or the normalized profile (with `Content_Width` defaulted to `Paper_Width`) on success.
- **Measurement** derives `Available_Width`, `Columns`, `Placement_Offset` once from the profile (Requirements 2, 13) and threads them down, recomputing `Available_Width`/`Columns` locally wherever a Part narrows them (indent, list marker, table column).
- **Part_Layouter** walks the Parts of the document (and recursively, Container Parts) in order, dispatching by Part name to one of four sub-layouters, each returning Rows (with embedded Placed_Items) plus any `Layout_Note`s for that Part. The dispatch table only needs the small, closed set of layout-relevant Part shapes (text-bearing, list, list item, table, image, container) — it reads `part.name`/`part.options` the same way the receipt-document Builder does, with no dependency on `receipt-document`'s Zod schemas at runtime.
- **Text_Shaper** is shared by every Part that renders text (text lines, list items, table cells): it resolves Unsupported_Characters to placeholders, wraps lines, truncates non-numeric overflow, and carries Styled_Run boundaries through wrapping.
- **Table_Layouter** and **List_Layouter** build on Text_Shaper for cell/item text, adding column-width/dropping logic and marker-alignment logic respectively.
- **Image_Layouter** computes image width/height and splits tall images into Band-sized Placed_Items.
- **Budget_Reducer** runs only when `Layout_Options.Length_Budget` is supplied and the initial total length exceeds it; it re-runs Part_Layouter on a reduced Part list/Variant selection rather than trying to shrink already-placed output in place, which keeps Part_Layouter the single source of truth for how a Part becomes Rows.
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
}

interface NormalizedProfile extends Required<Pick<PrinterProfile, "paperWidth" | "dotsPerMm" | "cutterMm" | "bandLimit" | "printHeadWidth" | "font">> {
  contentWidth: number;      // always present after normalization
  placementOffset: number;   // floor((printHeadWidth - paperWidth) / 2)
}

type FieldFailure = { ok: false; field: string; message: string };

function validateProfile(profile: PrinterProfile): { ok: true; profile: NormalizedProfile } | FieldFailure;
```

`validateProfile` checks, in this order (first failure wins, matching how `receipt-document`'s Validator reports one problem per call site rather than racing to report all profile problems — Requirement 1 only asks for *a* failure naming *the* field, not an exhaustive list):

1. `paperWidth` is one of `384 | 512 | 576` (1.4, 1.5).
2. `dotsPerMm`, `bandLimit`, `printHeadWidth` are finite and `> 0`; `cutterMm` is finite and `>= 0` (1.7).
3. `printHeadWidth >= paperWidth` (1.8).
4. `contentWidth`, if present, is `<= paperWidth` and `>= font.cellWidth` (1.6); if absent, defaults to `paperWidth`.

### Layout entry point

```ts
interface LayoutOptions {
  lengthBudgetMm?: number;
  imageFill?: boolean; // Requirement 10.5 default; can also be set per-image in the document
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

`layout` never throws (Requirement 14.2, 14.8): it calls `validateProfile` first and returns its failure unchanged on error; otherwise it clones nothing from its inputs into its output by reference in a way that would let a caller-side mutation of the output affect `document`/`profile` (Requirement 14.3 — achieved by only ever reading from `document`/`profile`, never storing a reference to a sub-object of either inside the returned `Page`; every `Placed_Item`, `Part_Span` and `Plain_Text` line is newly constructed).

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

1. **Flatten to code points.** `runs` is flattened into a single sequence of `{ codePoint, bold }` pairs via `Array.from` per run (Requirement 3.7), keeping each code point's originating run's `bold` flag (Requirement 8.2).
2. **Resolve Unsupported_Characters.** Each code point is looked up in `font.characters`. A miss becomes a `ShapedChar` with `isPlaceholder: true` and emits an `unsupported-character` Layout_Note carrying the character, the Part's Path and its code-point index in the source text (3.2, 3.3); the placeholder occupies exactly one cell so Row width is unaffected (3.4), and no other substitution is ever made (3.5).
3. **Numeric short-circuit.** If `isNumeric` is true (the text matched the numeric-cell grammar in Requirement 5.4 — digits, sign, decimal separator, grouping separator, currency symbol, percent sign, spaces, checked by the caller before calling `shapeText`), wrapping/truncation are skipped entirely: the whole value is returned as one `ShapedLine` regardless of `columns`, with `truncated: false`. The caller (Table_Layouter) is responsible for widening the column or emitting the `overflow` Layout_Note per 5.7 — `shapeText` just refuses to ever cut a numeric value, which is the invariant Requirement 5.4/7.6 need.
4. **Explicit breaks.** A literal line-break character in the source always starts a new `ShapedLine` (7.7), checked before the width-driven algorithm runs on each resulting segment.
5. **Width-driven wrapping**, per segment from step 4:
   - Greedily pack code points onto the current line while width stays `<= columns`.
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
}

interface PlacedItem {
  kind: "text" | "rule" | "bar" | "image";
  x: number; y: number; width: number; height: number; // integer dots
  bold?: boolean; // for kind "text"
  text?: string;  // for kind "text"
}

type PartLayouter = (part: PartInstance, metrics: Metrics, ctx: LayoutContext) => PartLayoutResult;
```

A dispatch map `Record<string, PartLayouter>` (keyed by `part.name`) covers every standard Part the receipt-document Part Registry defines that produces visible output; Container Parts (group, list, list item) recurse into their children's Rows and concatenate them, adjusting each child's `x`/indent via `narrow`. This dispatch map is the only place that needs to know Part *names*; everything else in Part_Layouter works on the generic `Row`/`PlacedItem` shape.

**List_Layouter** (Requirement 6): for a list, it first computes every item's marker text, takes the max marker width, and lays out each item with:
- marker right-aligned (numeric markers) within that max width, placed at the list's base x (6.2, 6.3);
- item text starting at `baseX + markerWidth` for every item, which is also the Hanging_Indent x used for continuation lines (6.1, 6.4);
- a nested list's own base x offset by `markerWidth + font.cellWidth` from its parent (6.5);
- Columns for item text from `narrow(listMetrics, font, markerWidth)` (6.6, an application of the shared `metrics`/`narrow` formula);
- if `narrow` would leave less than one cell, item text is forced to exactly one cell's width and a `truncated` Layout_Note is added for the Part (6.7).

**Table_Layouter** (Requirements 4, 5, 9): computes each column's width by:
1. Start every Table_Column at its declared minimum width.
2. While the sum exceeds `columns`, drop the lowest-Priority remaining column (ties broken by higher column index first), emitting a `column-dropped` Layout_Note per drop, until the remaining minimum widths fit or one column remains (4.2–4.5).
3. If, after dropping to one column, that column's minimum still exceeds `columns`, its cell text is truncated under the `shapeText` truncation path (4.6).
4. Distribute any leftover width (`columns` minus the sum of minimums) to non-numeric columns first, widening whichever numeric column(s) need more room to fit their value before any already-at-minimum non-numeric column is pushed below its minimum (5.5).
5. If a numeric value still doesn't fit with every non-numeric column at minimum, drop non-numeric columns in ascending Priority order (with a `column-dropped` Layout_Note each) until it fits or only the numeric column remains (5.6).
6. If the numeric value is still wider than `columns` with only its own column left, place it in full (`shapeText` with `isNumeric: true` never truncates it) and add a `truncated` Layout_Note with `kind: "overflow"` instead of shortening it (5.7).

Every Row of the table (including header/footer Rows, per 4.7) is then laid out against the same final column set: a Row with more cells than columns drops the extra cells from Placed_Items and adds one `extra-cells` Layout_Note with the count (9.1, 9.2); a Row with fewer cells is padded with blank cells and produces no note (9.3). Every produced Row's total width equals the table's `Available_Width` exactly (4.1), because column widths are computed to sum to `columns` (padding, if any, becomes part of the last column rather than being left unaccounted for).

**Image_Layouter** (Requirement 10): resolves width in this order — fill option (10.5) sets width to `Available_Width`; else a declared physical width in mm sets width to `round(mm * dotsPerMm)` (10.3); else the image's own declared dot width is used (10.4); then, whatever the source, if the resulting width exceeds `Available_Width` it is scaled down to `Available_Width` keeping aspect ratio and an `image-scaled` Layout_Note is added (10.2) — this scale-down step runs unconditionally after width resolution, so it also catches the case where a non-fill, non-mm image's own declared width happens to be too wide. Horizontal placement for a narrower-than-available image follows the Part's alignment option, defaulting to left (10.6): left places at indent start, center at `(availableWidth - imageWidth) / 2` rounded down, right at `availableWidth - imageWidth`. If the resulting height exceeds `bandLimit`, the image is split into consecutive Placed_Items each `<= bandLimit` tall that partition `[0, height)` with no gap or overlap (10.7).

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

1. Find the candidate set: Parts at the current lowest remaining Priority among Parts that still have an unused Variant or have not yet been removed.
2. Within that Priority, process Parts in reverse document order (later Parts first) (12.4).
3. For each candidate, if it has an unexhausted Variant, replace it with its next Variant, emit a `variant-used` Layout_Note, and re-run `layoutOnce` (12.2). All Variants of every Part at the current Priority are exhausted before any Part at that Priority is removed (12.5, 15.16) — the loop only advances to "remove" actions for a given Priority after a full pass finds no remaining Variants at that Priority.
4. A Part with no remaining Variant is removed (unless it is the only Part left in the document — 12.7), a `part-removed` Layout_Note is emitted with its Path, and `layoutOnce` is re-run (12.3).
5. After each step, if the new length is `<= lengthBudgetMm`, stop immediately (12.6) — no further steps run even if later, lower-priority-looking reductions were conceivable; "lowest remaining Priority first" combined with "stop as soon as it fits" is what makes the reduction minimal in the sense Requirement 12.6 asks for.
6. If the last remaining Part is at its shortest Variant and the Page still exceeds the budget, stop and add a `budget-exceeded` Layout_Note instead of removing it (12.8, 15.15).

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
      | "image-scaled" | "variant-used" | "part-removed" | "budget-exceeded";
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

- `totalLengthMm = sum(row.height for row in rows) / profile.dotsPerMm + profile.cutterMm` (11.3).
- `partSpans` comes directly from `partRowRanges`, built incrementally as Part_Layouter visits each Part (one entry per Part that produced `>= 1` Row; a Part producing zero Rows is never inserted — 11.1, 11.7); Parts are visited in document order so Part_Spans are emitted in that order with non-overlapping `[firstRow, firstRow + rowCount)` ranges by construction (11.2).
- `plainText` renders each Row as a line of `row.height`-independent, `columns`-wide text (text Rows) by projecting each Row's text `PlacedItem`s onto a character grid and reading off the characters including placeholders (3.6, 11.4); non-text Rows (rules, bars, images) contribute an empty or representative line so the line count still matches the Row count.
- `placedItems` is the concatenation of every Row's items with `x` shifted by `profile.placementOffset` (13.1–13.4) — this is the one place `placementOffset` is applied, so every other component works in placement-offset-free coordinates and Requirement 13.4 (nothing else changes because of the offset) holds structurally.
- `layoutReport` is the accumulated `notes` list, in the order notes were produced; an empty list when nothing was reported (11.8).

## Data Models

```ts
// Re-exported/consumed from the receipt-document design, not redefined here.
import type { ReceiptDocument, PartInstance } from "@tickertape/core/document";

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

For all `PrinterProfile`s mutated at exactly one of `paperWidth` (outside {384, 512, 576}), `contentWidth` (outside its valid range), `dotsPerMm`/`bandLimit`/`printHeadWidth` (not a positive number), `cutterMm` (negative), or `printHeadWidth` (less than `paperWidth`), `layout` returns a failure whose `field` names that exact field.

**Validates: Requirements 1.5, 1.6, 1.7, 1.8**

### Property 6: Columns formula

For all `availableWidth` and `font.cellWidth` combinations (including those arising from Content_Width, indents, list markers and table columns), the `columns` the Layout_Engine uses for that context equals `floor(availableWidth / cellWidth)`, and when `availableWidth` is not an exact multiple of `cellWidth` the leftover dots hold no `PlacedItem`.

**Validates: Requirements 2.1, 2.2, 2.3, 2.5, 6.6**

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

For all Tables whose Table_Column minimum widths exceed the Table's Columns, the Layout_Engine drops whole columns in ascending Priority order (ties broken by higher column index first) until the remaining minimums fit or one column remains; each drop produces a `column-dropped` Layout_Note naming the Table's Path and the dropped index; the surviving columns keep their original relative order; and every Row drops exactly the cells of dropped columns, including header and footer Rows.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.7**

### Property 11: Truncation always ends in the marker and stays in bounds

For all non-numeric text that the Layout_Engine truncates to fit, the result ends with the Truncation_Marker, the marker plus retained text together fit within the available width, and a `truncated` Layout_Note is added naming the Path and the number of characters removed.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 12: Numeric values are never shortened or split

For all numeric cells or runs (text matching the numeric grammar of digits, sign, decimal separator, grouping separator, currency symbol, percent sign and spaces), the text of that value in the resulting Page equals its source text exactly, no line break falls inside it, and if it would not otherwise fit, the Layout_Engine first widens its column by taking width from non-numeric columns, then drops non-numeric columns in ascending Priority order (each with a `column-dropped` Layout_Note), and if it still does not fit with only its own column remaining, places it in full with a `truncated` Layout_Note of kind `overflow` instead of cutting it.

**Validates: Requirements 5.4, 5.5, 5.6, 5.7, 7.6, 15.11**

### Property 13: Variant substitution never adds a truncation marker

For all Parts replaced by a Variant under a Length_Budget, the resulting text contains no Truncation_Marker that was not already present in the Variant's own source text, and no `truncated` Layout_Note is attributed to that substitution.

**Validates: Requirements 5.8**

### Property 14: List alignment is uniform across all items

For all lists with items numbering from 1 to 120, the x position of every item's text is equal across all items in the list, the right edge of every item marker is equal across all items, every marker is allotted the width of the widest marker in the list, and continuation lines of a wrapped item start at that same text x position (Hanging_Indent).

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

For all Parts and all `Paper_Width` values `a <= b`, the height of that Part laid out at `b` is no greater than its height laid out at `a`, unless layout at `a` produced a `column-dropped` or `truncated` Layout_Note for that Part.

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

For all valid `ReceiptDocument`s, the `Part_Span`s are ordered and non-overlapping and cover exactly the Parts that produced at least one Row; the Placed_Items' vertical order matches their Part_Spans' Row order top to bottom; and `totalLengthMm` equals total Row height in dots divided by `Dots_Per_Mm` plus `Cutter`.

**Validates: Requirements 11.1, 11.2, 11.3, 11.6, 11.7, 12.11, 15.14**

### Property 27: Placement offset shifts x only, and only when the head is wider

For all valid `ReceiptDocument`s and all profiles with a 58 mm-equivalent Paper_Width, the Page laid out with an 80 mm-equivalent Print_Head_Width equals the Page laid out with Print_Head_Width equal to Paper_Width, except that every Placed_Item's x is increased by `floor((printHeadWidth - paperWidth) / 2)`; when Print_Head_Width equals Paper_Width that offset is 0.

**Validates: Requirements 13.1, 13.2, 13.3, 13.4, 15.7**

### Property 28: A length budget is met or clearly reported, and never empties the document

For all valid `ReceiptDocument`s laid out with a Length_Budget, the resulting `totalLengthMm` is no greater than the Length_Budget, or the Page contains exactly one Part together with a `budget-exceeded` Layout_Note; in every case the Page contains at least one Part.

**Validates: Requirements 12.7, 12.8, 12.12, 15.15**

### Property 29: Budget reduction is ordered, exhausts Variants before removal, and is minimal

For all valid `ReceiptDocument`s laid out with a Length_Budget that forces at least one reduction, every reduction step touches the Part with the current lowest remaining Priority among not-yet-fully-reduced Parts (ties broken by later document position first); every Variant of every Part at a given Priority is used before any Part at that Priority is removed; and reduction stops at the first point the total length no longer exceeds the Length_Budget, so no Part changes after that point.

**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 15.16**

### Property 30: No budget means no change

For all valid `ReceiptDocument`s laid out without a Length_Budget, every Part is kept and every Part uses its first (full) version, with no `variant-used` or `part-removed` Layout_Notes.

**Validates: Requirements 12.9**

### Property 31: A document that already fits its budget is laid out unchanged

For all valid `ReceiptDocument`s whose unbudgeted total length already does not exceed a given Length_Budget, laying out that document with the Length_Budget produces a Page identical to laying it out without one.

**Validates: Requirements 12.10**

#### Property reflection

The prework surfaced several groups of acceptance criteria that collapse into one property each:

- Every field-level profile validation rule (1.5–1.8) is one instance of "mutate one field out of its valid range, expect a failure naming that field," so they are combined into **Property 5** with one mutation per field rather than four separate properties.
- The Columns formula (2.1) and its three contexts of use — Content_Width (2.2), indents (2.3), and the leftover-dots rule (2.5) — are the same formula applied to different `availableWidth` inputs, so they are combined into **Property 6**; the list-marker Columns rule (6.6) reuses the same formula and is folded in too rather than restated.
- Unsupported-character detection, per-occurrence reporting, placeholder substitution and the "no other substitution" rule (3.2–3.5) describe one mechanism from four angles and are combined into **Property 7**.
- Plain_Text's line count, line width and character-for-character correspondence to the Page (3.6, 11.4) and the "no style markup in Plain_Text" rule (8.5) are all instances of "Plain_Text is a faithful rendering of the Page," combined into **Property 8**.
- Column dropping's trigger (4.2), tie-break (4.3), reporting (4.4), order-preservation (4.5) and per-row cell removal (4.7) describe one algorithm and are combined into **Property 10**.
- Truncation's marker requirement (5.1), its Layout_Note (5.2) and its bounds requirement (5.3) are three facets of one truncation step, combined into **Property 11**.
- Numeric-value protection (5.4), the column-widening-before-dropping order (5.5), the drop-as-last-resort rule (5.6), the overflow fallback (5.7) and the "never break inside a number" rule (7.6) all describe the same "numbers are never shortened" guarantee applied at different levels of the table-sizing algorithm, combined into **Property 12**.
- List alignment (6.1–6.4) is restated directly from Requirement 15.12's own "for all lists with items 1 to 120" property rather than split into four; it already subsumes the per-criterion versions.
- The word-wrap break rules (7.1–7.5), the no-invention rule (7.4) and Requirement 15.4/15.18's own wrapping-preservation and no-invention properties describe the same mechanism from the algorithm's perspective and from the outside-observable perspective, combined into **Property 16** (one property, stated as the observable word-preserving, nothing-invented guarantee, which the break rules exist to satisfy).
- Bold-run correspondence (8.2) and its persistence across a wrap (8.3) are the same correspondence checked before and after wrapping, combined into **Property 20**.
- Image width resolution order (10.1, 10.3, 10.4), the fill option (10.5) and the scale-down/physical-size guarantee (15.13) are one width-resolution pipeline with several inputs, combined into **Property 23**.
- The budget mechanism's ordering (12.1, 12.4), Variant-before-removal rule (12.2, 12.3, 12.5) and stopping rule (12.6) are one reduction loop described from several angles, combined into **Property 29**; the outcome guarantees (12.7, 12.8, 12.12) are a separate, outcome-only property (**Property 28**) since they describe *what* holds at the end rather than *how* the loop gets there, and keeping them separate lets each be tested without re-deriving the whole reduction trace.
- The "no Length_Budget" baseline (12.9) and the "already fits" baseline (12.10) are two different starting conditions with two different expected baselines (full document vs. budgeted-but-untouched document), so they remain **Property 30** and **Property 31** rather than being merged — merging them would hide which baseline a failing test actually broke.

## Error Handling

- `layout` returns a `LayoutResult` — `{ ok: true; page }` or `{ ok: false; field; message }` — and never throws; this is the only error channel (Requirement 14.2, 14.8).
- Profile validation (`validateProfile`) runs before any Part is laid out, so a bad profile never gets partway through Part_Layouter; it returns the first field-level problem found, which is sufficient because Requirement 1 only asks for *a* failure naming *the* field, not an exhaustive list.
- Once the profile is valid, layout is unconditional: Requirement 14.1 guarantees the input document already passed `receipt-document`'s Validator, so Part_Layouter does not need its own failure path for malformed Parts — any Part shape it doesn't recognize by name is treated as a Container_Part fallback (lay out children, produce no own output) rather than an error, keeping the "no throw on valid input" guarantee simple to reason about.
- Internal invariants (e.g. a negative width reaching `narrow`) are prevented by construction — `narrow` clamps to `max(0, ...)` rather than ever producing a negative `availableWidth` that could cascade into a thrown `RangeError` from a downstream array allocation.
- Budget reduction's loop has an explicit termination guarantee independent of floating-point total-length comparisons never quite reaching the budget: the loop also stops once no candidate Parts remain (all Variants exhausted and only the last Part left), which is exactly the Requirement 12.7/12.8 condition, so the loop cannot spin forever even if a pathological `Length_Budget` can never be met.

## Testing Strategy

This feature is almost entirely pure functions over structured data — `layout`, `shapeText`, `metrics`, column-width resolution, image sizing — so it is a strong fit for property-based testing, and Requirement 15 directly specifies eighteen "for all" properties that this design's 31 properties above are built from (with folding, per the reflection).

**Library**: [`fast-check`](https://fast-check.dev), run through `vitest`, matching the `receipt-document` feature's existing choice and `kit/core`'s `vitest.config.ts`. Each property test:

- Runs a minimum of 100 iterations (`fc.assert(fc.property(...), { numRuns: 100 })`).
- Is tagged with a comment referencing its design property, e.g. `// Feature: receipt-layout, Property 12: Numeric values are never shortened or split`.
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

No printer hardware, network, or file I/O is involved in this feature, so no integration or smoke tests against a live service are needed — everything here is in-process logic over plain data, consistent with the Introduction's "pure function" framing and Requirement 14.7.
