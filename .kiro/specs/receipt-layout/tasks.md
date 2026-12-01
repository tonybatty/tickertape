# Implementation Plan: Receipt Layout

## Overview

All code goes in `kit/core/src/layout/` (TypeScript) and reads `ReceiptDocument`, `Part` and the option types from `kit/core/src/types.ts`, and the Part names from `standardRegistry` in `kit/core/src/parts`, through relative imports. Measurement and text shaping are built first because every Part layouter depends on them. The per-Part layouters (text, bar, cut, list, table, image, QR code) come next, then page assembly and the `layout` entry point, then budget reduction on top. Tests go in `kit/core/test/layout/`, using vitest and fast-check, with at least 100 runs per property and a `// Feature: receipt-layout, Property N: ...` tag on each.

Every test task is required. Within each task the test sub-tasks come first and sit in the same wave as, or an earlier wave than, the code they check.

## Tasks

- [x] 1. Set up layout types and test arbitraries
  - Create `kit/core/src/layout/types.ts` with `Font`, `PrinterProfile` (including the optional `qrModuleDots`), `NormalizedProfile`, `LayoutOptions` (only `lengthBudgetMm`), `LayoutResult`, `Page`, `Row` (with `isCut`), `PlacedItem` (kinds `text`, `rule`, `bar`, `image`, `qr` and `cut`), `PartSpan`, `LayoutNote`, `ShapedChar`, `ShapedLine`, `Metrics` and `LayoutContext`, as plain JSON-serializable data types per the design. Import `StyledRun` and the Part types from `../types.js` and do not redefine them
  - Create `kit/core/test/layout/arbitraries.ts` with `fontArbitrary`, `printerProfileArbitrary` (Paper_Width from 384/512/576, optional Content_Width in range, Print_Head_Width ≥ Paper_Width, optional `qrModuleDots`), `layoutOptionsArbitrary`, a Styled_Run text arbitrary that can include Invisible_Characters and Line_Break_Characters, and targeted bar run, table, list (1 to 120 items), image, qrCode and cut arbitraries; reuse the receipt-document Test_Input_Generator for whole documents
  - _Requirements: 1.1, 1.2, 1.3, 8.1, 16.1, 17.1, 18.1, 20.1_

- [x] 2. Implement printer profile validation and measurement
  - [x] 2.1 Write property test for profile field rejection
    - File: `kit/core/test/layout/profile.property.test.ts`
    - Mutate exactly one field out of range per run (including `qrModuleDots`) and assert the failure names that field
    - **Property 5: Invalid printer profile fields are rejected by name**
    - **Validates: Requirements 1.5, 1.6, 1.7, 1.8**

  - [x] 2.2 Implement `validateProfile` in `kit/core/src/layout/profile.ts`
    - Check fields in the design's order: Paper_Width enum, positivity of Dots_Per_Mm, Band_Limit and Print_Head_Width, whole-number `qrModuleDots` when present, non-negative Cutter, Print_Head_Width ≥ Paper_Width, Content_Width between one cell width and Paper_Width
    - Return the first failure as `{ ok: false, field, message }`; on success default Content_Width to Paper_Width and `qrModuleDots` to 4, and compute `placementOffset = floor((printHeadWidth - paperWidth) / 2)`
    - _Requirements: 1.4, 1.5, 1.6, 1.7, 1.8, 13.1, 13.3, 14.8_

  - [x] 2.3 Write property test for the Columns formula
    - File: `kit/core/test/layout/metrics.property.test.ts`
    - Check `metrics` and `narrow` directly, including an indent larger than the Available_Width, which must leave one cell and report a `truncated` Layout_Note of kind `indent`
    - **Property 6: Columns formula**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.5, 2.6, 6.6**

  - [x] 2.4 Implement `metrics` and `narrow` in `kit/core/src/layout/metrics.ts`
    - `columns = floor(availableWidth / font.cellWidth)`; `narrow` clamps the reduced width at 0, and an indent helper limits an indent so that one cell remains and returns the `indent` note
    - Read every numeric input from the profile, font or Part options, with no literals tied to a Paper_Width
    - _Requirements: 1.9, 2.1, 2.2, 2.3, 2.4, 2.6_

- [x] 3. Implement text shaping
  - [x] 3.1 Write unit tests for character handling
    - File: `kit/core/test/layout/chars.unit.test.ts`
    - Cover £, €, the degree symbol, accented letters and curly quotes placed unchanged; a surrogate-pair character counted as one cell; an Unsupported_Character placeholder and its Layout_Note position counted in the source including Invisible_Characters; each Invisible_Character (U+00AD, U+200B, U+200C, U+200D, U+2060, U+FEFF) removed; each Line_Break_Character and the U+000D U+000A pair turned into one break; Numeric_Value grammar examples and non-examples
    - _Requirements: 3.1, 3.2, 3.7, 5.4, 20.1, 20.2, 20.4, 20.5_

  - [x] 3.2 Implement character resolution in `kit/core/src/layout/chars.ts`
    - Flatten Styled_Runs into `{ codePoint, bold, sourceIndex }` with `Array.from`, keeping each run's bold flag
    - Drop Invisible_Characters before anything else and turn Line_Break_Characters into break markers
    - Replace characters missing from `font.characters` with a one-cell placeholder and emit one `unsupported-character` Layout_Note per occurrence with the character, Path and source code-point position
    - Implement the Numeric_Value test
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.7, 5.4, 8.2, 8.4, 20.1, 20.2, 20.4, 20.5_

  - [x] 3.3 Write property test for word-preserving wrapping
    - File: `kit/core/test/layout/wrap.preserve.property.test.ts`
    - Compare against the source text with Invisible_Characters removed
    - **Property 16: Word wrapping preserves words and inserts nothing**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 15.4, 15.10, 15.18**

  - [x] 3.4 Write property test for wrap monotonicity
    - File: `kit/core/test/layout/wrap.monotonic.property.test.ts`
    - **Property 17: Wrapping is monotonic in available width**
    - **Validates: Requirements 15.5**

  - [x] 3.5 Write property test for line breaks
    - File: `kit/core/test/layout/wrap.breaks.property.test.ts`
    - **Property 19: Explicit line breaks always start a new Row**
    - **Validates: Requirements 7.7**

  - [x] 3.6 Write property test for bold runs across wraps
    - File: `kit/core/test/layout/styled.bold.property.test.ts`
    - **Property 20: Bold styling maps exactly onto its Styled_Run, across wraps**
    - **Validates: Requirements 8.2, 8.3**

  - [x] 3.7 Write property test for bold not moving breaks
    - File: `kit/core/test/layout/styled.breaks.property.test.ts`
    - **Property 21: Bold does not change where lines break**
    - **Validates: Requirements 8.4**

  - [x] 3.8 Write property test for invisible characters and line breaks
    - File: `kit/core/test/layout/text.invisible.property.test.ts`
    - Insert soft hyphens, zero-width characters and every Line_Break_Character at random positions and assert that none is printed, no Layout_Note is added for them, the lines equal those of the cleaned text, a trailing break adds no Row, and unsupported-character positions still count them
    - **Property 33: Invisible characters and line breaks never print**
    - **Validates: Requirements 3.2, 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 15.20**

  - [x] 3.9 Write unit tests for wrapping edge cases
    - File: `kit/core/test/layout/text.unit.test.ts`
    - Cover a word with interior punctuation, a text made only of Invisible_Characters (one empty Row), two breaks in a row (one empty Row between), and a Numeric_Value of exactly `columns` and of `columns + 1` characters (the Overflow_Cut boundary)
    - _Requirements: 5.7, 7.2, 20.6, 20.7_

  - [x] 3.10 Implement `shapeText` in `kit/core/src/layout/text.ts`
    - Split on break markers first, then greedily wrap each segment at `columns`
    - Break at the last fitting space and drop that space; for an over-long word break after interior punctuation, else hard-break at `columns`; never insert a character
    - Never wrap or split a Numeric_Value; when one is wider than `columns` apply the Overflow_Cut (first `columns - 1` code points plus the Truncation_Marker, a `truncated` Layout_Note of kind `overflow`)
    - Carry each character's bold flag through every break; return one empty line for text with nothing left and no extra line for a trailing break
    - _Requirements: 5.4, 5.7, 5.9, 5.10, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 8.3, 8.4, 20.3, 20.6, 20.7_

  - [x] 3.11 Write property tests for truncation and the Overflow_Cut
    - Files: `kit/core/test/layout/truncate.property.test.ts` and `kit/core/test/layout/overflow.property.test.ts`
    - Check that every Numeric_Value wider than `columns` becomes its first `columns - 1` code points plus the marker, never exceeds `columns`, and has a `truncated` Layout_Note of kind `overflow`
    - **Property 11: Truncation always ends in the marker and stays in bounds**
    - **Property 39: A number that cannot fit is cut with a mark, reported, and stays on the paper**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.7, 5.9, 5.10, 7.6, 15.11**

  - [x] 3.12 Implement single-line truncation in `kit/core/src/layout/truncate.ts`
    - For non-numeric text over a hard one-line budget, keep as many code points as fit alongside the ellipsis Truncation_Marker, append the marker, and emit a `truncated` Layout_Note with the Path and removed-character count
    - Route a Numeric_Value to the Overflow_Cut instead
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.7_

- [x] 4. Checkpoint - Ensure all tests pass
  - Run `pnpm test`. If any test fails, stop and say why, naming the failing tests. Do not ask the user for input

- [x] 5. Implement Part dispatch, unrecognised Parts, text, group, bar and cut
  - [x] 5.1 Write tests for unrecognised Part names
    - File: `kit/core/test/layout/unknown-part.property.test.ts`
    - Rename one Part at a random depth (top level, `children`, list `items`, `variants`) to a non-standard name and assert a failure naming its Path and name, with no Page
    - **Property 35: A Part name with no layouter fails by Path**
    - **Validates: Requirements 14.9, 19.1, 19.2, 15.22**

  - [x] 5.2 Implement `checkParts` in `kit/core/src/layout/check-parts.ts`
    - Walk top-level `parts`, `children`, list `items` and `variants` at any depth against the keys of the dispatch map and return the first unknown name as `{ ok: false, field, message }`
    - _Requirements: 14.8, 14.9, 19.1, 19.2_

  - [x] 5.3 Write tests for simple Parts, bars and cuts
    - Files: `kit/core/test/layout/parts.unit.test.ts`, `kit/core/test/layout/bar.property.test.ts`, `kit/core/test/layout/cut.property.test.ts`
    - Golden examples for a textLine with mixed bold, a blankLine, an indented group, a Bar_Run with negative values and a Bar_Run of zeros, and a cut that is first, repeated and inside a group; properties for bar scaling and for one Cut_Row per cut
    - **Property 38: Bars are scaled against their Bar_Run**
    - **Property 37: Every cut gets one feed Row and is never removed** (layout part: Cut_Rows, height and span; the Length_Budget part is checked in task 11)
    - **Validates: Requirements 2.3, 8.2, 11.7, 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 18.1, 18.2, 18.3, 15.24, 15.25**

  - [x] 5.4 Implement the Part_Layouter in `kit/core/src/layout/parts.ts`
    - Add the dispatch map typed `Record<Part["name"] | "listItem", PartLayouter>` and a `layoutParts` walk that visits Parts in document order, records each Part's Row range, and groups adjacent sibling bars with the same indent into a Bar_Run
    - Add layouters for textLine and blankLine, and a container layouter for group that recurses into children and applies indent through `narrow`; each produces at least one Row
    - Convert `ShapedLine`s into Rows with one text Placed_Item per same-bold span, using integer dots and never placing items in leftover dots past `columns * cellWidth`
    - Pass a child-dispatch function through `LayoutContext` so list, table and image layouters can recurse
    - _Requirements: 2.3, 2.5, 8.2, 11.1, 11.5, 11.7, 14.1, 19.3, 19.4_

  - [x] 5.5 Implement the Bar_Layouter in `kit/core/src/layout/bar.ts`
    - Scale each Bar_Run against its largest absolute value, with the zero axis at the left edge, or at half the Available_Width when any value is negative, one Row of one font line per bar
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_

  - [x] 5.6 Implement the Cut_Layouter in `kit/core/src/layout/cut.ts`
    - Produce one Row with `isCut: true`, height `round(cutterMm * dotsPerMm)` and one `cut` Placed_Item across the Content_Width, ignoring every enclosing indent
    - _Requirements: 18.1, 18.2, 18.3_

- [x] 6. Implement lists
  - [x] 6.1 Write property test for list alignment
    - File: `kit/core/test/layout/list.align.property.test.ts`
    - **Property 14: List alignment is uniform across all items**
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4, 15.12**

  - [x] 6.2 Write property test for nested list indent
    - File: `kit/core/test/layout/list.nested.property.test.ts`
    - **Property 15: Nested list indent**
    - **Validates: Requirements 6.5**

  - [x] 6.3 Write unit tests for list boundaries
    - File: `kit/core/test/layout/list.unit.test.ts`
    - Cover the 9-to-10 marker transition, the one-cell Marker_Gap for bullets and numbers, a marker width that leaves less than one cell for item text, bullet and numbered `markerStyle`, a listItem with `children`, and a list with an `indent`
    - _Requirements: 6.3, 6.7, 6.8, 6.9, 6.10, 6.11_

  - [x] 6.4 Implement the List_Layouter in `kit/core/src/layout/list.ts`
    - Compute every marker (`<n>.` for `numbered`, `-` for `bullet`), take the widest as the shared marker width, right-align numeric markers within it
    - Start item text at `baseX + markerWidth + gap`, where `gap` is one cell (Marker_Gap), for every item and for continuation lines (Hanging_Indent), with Columns from `narrow(listMetrics, font, markerWidth + gap)`; lay out `children` below the item text at the same x
    - Offset a nested list's base x by the parent's marker width plus one cell, and shift the list by its `indent`
    - When fewer than one cell remains for item text, cut the marker and emit a `truncated` Layout_Note; when a marker cannot fit beside the gap and one text cell, leave out the gap
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10_

- [x] 7. Implement tables
  - [x] 7.1 Write property test for table Row width
    - File: `kit/core/test/layout/table.width.property.test.ts`
    - **Property 9: Table rows always fill the available width**
    - **Validates: Requirements 4.1, 15.8**

  - [x] 7.2 Write property test for column dropping
    - File: `kit/core/test/layout/table.drop.property.test.ts`
    - **Property 10: Column dropping follows Priority order and preserves remaining order**
    - **Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.7**

  - [x] 7.3 Write property test for Numeric_Value preservation
    - File: `kit/core/test/layout/table.numeric.property.test.ts`
    - Check that a Numeric_Value that fits is unchanged and unsplit, that columns widen and drop before any number is cut, and that a lone column cuts with the Overflow_Cut and an `overflow` note
    - **Property 12: Numeric values are never split, and never shortened without a mark**
    - **Validates: Requirements 5.4, 5.5, 5.6, 5.7, 7.6, 15.11**

  - [x] 7.4 Write property test for extra and missing cells
    - File: `kit/core/test/layout/table.cells.property.test.ts`
    - **Property 22: Extra and missing table cells are handled without data loss elsewhere**
    - **Validates: Requirements 9.1, 9.2, 9.3**

  - [x] 7.5 Write unit tests for table boundaries
    - File: `kit/core/test/layout/table.unit.test.ts`
    - Cover a single remaining column whose minimum still exceeds Columns, a numeric overflow cut, columns with no `priority` or `minWidth` (defaults 50 and 1), a table with header and footer rows, and a simple golden table
    - _Requirements: 4.6, 5.7_

  - [x] 7.6 Implement column width resolution in `kit/core/src/layout/table-columns.ts`
    - Start from `minWidth` in cells (default 1), with a one-cell Column_Gap between neighbouring columns counted against Columns; drop lowest-`priority` (default 50) columns, higher index first on ties, with a `column-dropped` Layout_Note each, until minimums fit or one column remains, keeping the original order
    - Distribute leftover width so numeric columns get the width their values need, taking from non-numeric columns first; drop non-numeric columns by ascending Priority if a number still does not fit
    - Flag a lone numeric column that still overflows for the Overflow_Cut, and a lone non-numeric column whose minimum exceeds Columns for truncation
    - Make the final widths sum to the Table's Columns, with any remainder going to the last column
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 4.8, 5.5, 5.6, 5.7_

  - [x] 7.7 Implement the Table_Layouter in `kit/core/src/layout/table.ts`
    - Lay out `headerRows`, `rows` and `footerRows` against the resolved column set, dropping cells of dropped columns in every Row
    - Shape each cell with `shapeText`, using the Numeric_Value test per cell and the truncation path where a column must not wrap
    - Drop cells beyond the column count with one `extra-cells` Layout_Note per Row naming the Row's Path and the count; pad short Rows with blank cells and no note
    - Produce every Row at exactly the Table's Available_Width
    - _Requirements: 4.1, 4.6, 4.7, 5.4, 5.7, 9.1, 9.2, 9.3_

- [x] 8. Implement images and QR codes
  - [x] 8.1 Write property test for image sizing
    - File: `kit/core/test/layout/image.size.property.test.ts`
    - Use the real options `image`, `fill`, `widthMm`, `alignment`; check that `fill` wins over `widthMm`
    - **Property 23: Image sizing respects fill, physical size and the available width**
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5, 15.13**

  - [x] 8.2 Write property test for image alignment
    - File: `kit/core/test/layout/image.align.property.test.ts`
    - **Property 24: Narrower images are placed according to alignment**
    - **Validates: Requirements 10.6**

  - [x] 8.3 Write property test for image banding
    - File: `kit/core/test/layout/image.bands.property.test.ts`
    - **Property 25: Tall images are tiled without gap or overlap**
    - **Validates: Requirements 10.7**

  - [x] 8.4 Write property test for image height across paper widths
    - File: `kit/core/test/layout/image.height.property.test.ts`
    - For each image and each pair of Paper_Widths `a <= b`, check that the height is `max(1, round(placedWidth * image.height / image.width))`, unchanged when not scaled or filled at `a`, not smaller at `b` when scaled or filled at `a`, and never above the unscaled height without `fill`
    - **Property 32: An image's height follows its placed width**
    - **Validates: Requirements 10.2, 10.3, 10.4, 10.5, 10.8, 15.6, 15.19**

  - [x] 8.5 Write tests for QR codes
    - Files: `kit/core/test/layout/qr.property.test.ts`, `kit/core/test/layout/qr.unit.test.ts`
    - Pin version 1 (17 bytes, 21 modules) and version 40 (2953 bytes, 177 modules), the boundary at 2953 and 2954 bytes, a multi-byte string sized by bytes not code points, a QR code that does not fit a narrow paper (`qr-unfit` and the `[QR code does not fit]` Row), a `qr-scaled` note, and a code taller than the Band_Limit
    - **Property 36: QR codes are sized in whole modules and stay on the paper**
    - **Validates: Requirements 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7, 15.23**

  - [x] 8.6 Implement the Image_Layouter in `kit/core/src/layout/image.ts`
    - Resolve width from `fill`, then `round(widthMm * dotsPerMm)`, then `image.width`; then scale down to Available_Width keeping aspect ratio with an `image-scaled` Layout_Note; compute height as `max(1, round(width * image.height / image.width))`
    - Place a narrower image by `alignment` (`left` default, `center` rounded down, `right`)
    - Split an image taller than Band_Limit into consecutive Placed_Items no taller than Band_Limit with no gap or overlap
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_

  - [x] 8.7 Implement the QR_Layouter in `kit/core/src/layout/qr.ts`
    - Add the `QR_CAPACITY_L` table for versions 1 to 40, choose the smallest version for the UTF-8 byte length, compute `modules = 17 + 4 * version` and `moduleDots = min(qrModuleDots, floor(availableWidth / (modules + 8)))`
    - Place one square `qr` Placed_Item of `(modules + 8) * moduleDots` dots at the indent start; add `qr-scaled` when the module size was reduced; when nothing fits emit the `[QR code does not fit]` Row and a `qr-unfit` Layout_Note; split a tall code into bands that carry `offsetY`
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7_

- [x] 9. Assemble the Page and add the `layout` entry point
  - [x] 9.1 Write tests for the Page and the entry point
    - Files under `kit/core/test/layout/`, one per property:
      - `layout.nothrow.property.test.ts`: **Property 1: Layout never throws, on valid or invalid input** (Validates: 14.2, 14.8, 15.1)
      - `layout.nomutation.property.test.ts`: **Property 2: Layout does not mutate its inputs** (Validates: 14.3, 15.2)
      - `layout.determinism.property.test.ts`: **Property 3: Layout is deterministic** (Validates: 14.4, 15.17)
      - `layout.bounds.property.test.ts`: **Property 4: Placed items stay within bounds, with integer dots**, including bars, QR codes and cuts (Validates: 2.5, 11.5, 14.5, 15.3)
      - `layout.columns.property.test.ts`: **Property 6**, checked through `layout` for Content_Width, indent, list marker and table column contexts (Validates: 2.1, 2.2, 2.3, 2.5, 2.6, 6.6)
      - `layout.unsupported.property.test.ts`: **Property 7: Unsupported characters are reported and placeholder-substituted** (Validates: 3.2, 3.3, 3.4, 3.5, 15.9)
      - `page.plaintext.property.test.ts`: **Property 8: Plain_Text mirrors the Page character-for-character** (Validates: 3.6, 8.5, 11.4)
      - `layout.widerpaper.property.test.ts`: **Property 18: Wider paper never grows a Part's height, absent reporting**, with the `image-scaled`, `qr-scaled` and `fill` exceptions (Validates: 15.6)
      - `page.consistency.property.test.ts`: **Property 26: Page bookkeeping is internally consistent**, with the Cutter left out after a trailing Cut_Row (Validates: 11.1, 11.2, 11.3, 11.6, 11.7, 12.11, 15.14)
      - `page.placement.property.test.ts`: **Property 27: Placement offset shifts x only, and only when the head is wider** (Validates: 13.1, 13.2, 13.3, 13.4, 15.7)
      - `layout.coverage.test.ts`: **Property 34: Every registered Part produces something on the page**; build a sample for every name in `standardRegistry`, assert at least one Row and a Part_Span, and a Placed_Item for every name except blankLine, and assert the dispatch keys equal the registered names (Validates: 19.3, 19.4, 15.21)
      - `layout.unit.test.ts`: lay out a small receipt on each of 384, 512 and 576 dots; assert an empty Layout_Report for a document with nothing to report; include one golden receipt with a text line, bar, list, table, image, QR code and cut (Validates: 1.4, 11.8, 14.2)

  - [x] 9.2 Register the list, table, image and QR layouters in the dispatch map in `kit/core/src/layout/parts.ts`
    - Confirm the map covers all ten standard Parts, with `listItem` reached through list
    - _Requirements: 6.1, 4.1, 10.1, 17.3, 19.3_

  - [x] 9.3 Implement `assemblePage` in `kit/core/src/layout/page.ts`
    - Compute `totalLengthMm` as total Row height divided by Dots_Per_Mm plus Cutter, leaving the Cutter out when the last Row is a Cut_Row
    - Build Part_Spans from the recorded Row ranges in document order
    - Render Plain_Text with one line per Row, text Rows exactly `columns` wide including placeholders and without style markup, and an empty line for image, bar, QR and cut Rows
    - Concatenate Placed_Items in Row order and add `placementOffset` to every x, changing nothing else
    - Return the accumulated Layout_Report, empty when nothing was reported
    - _Requirements: 3.6, 8.5, 11.1, 11.2, 11.3, 11.4, 11.6, 11.8, 13.2, 13.4_

  - [x] 9.4 Implement `layout(document, profile, options)` in `kit/core/src/layout/layout.ts`
    - Run `validateProfile`, then `checkParts`, and return either failure unchanged; otherwise lay out the Parts and call `assemblePage`
    - Never throw, never mutate or keep references to inputs in the Page, and import nothing that performs I/O or encodes printer commands
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9_

- [x] 10. Checkpoint - Ensure all tests pass
  - Run `pnpm test`. If any test fails, stop and say why, naming the failing tests. Do not ask the user for input

- [x] 11. Implement length budget reduction
  - [x] 11.1 Write tests for budget reduction
    - Files under `kit/core/test/layout/`, one per property:
      - `budget.variants.property.test.ts`: **Property 13: Variant substitution never adds a truncation marker** (Validates: 5.8)
      - `budget.outcome.property.test.ts`: **Property 28: A length budget is met or clearly reported, and never empties the document**, including documents where only cuts and cut-holding Parts remain (Validates: 12.7, 12.8, 12.12, 15.15)
      - `budget.order.property.test.ts`: **Property 29: Budget reduction is ordered, exhausts Variants before removal, and is minimal**, with Parts that have no `priority` counted as 50 (Validates: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 15.16)
      - `budget.none.property.test.ts`: **Property 30: No budget means no change** (Validates: 12.9)
      - `budget.fits.property.test.ts`: **Property 31: A document that already fits its budget is laid out unchanged** (Validates: 12.10)
      - `budget.cut.property.test.ts`: **Property 37: Every cut gets one feed Row and is never removed**, under any Length_Budget (Validates: 11.3, 12.13, 18.4, 18.5, 15.24)

  - [x] 11.2 Implement `reduce` in `kit/core/src/layout/budget.ts`
    - Select Reducible_Parts at the lowest remaining Priority (Default_Priority 50 when `priority` is absent), later document position first; never select a cut or a Part with a cut at any depth
    - Exhaust every Variant at that Priority (one `variant-used` Layout_Note each) before removing any Part at that Priority (one `part-removed` Layout_Note each)
    - Re-run the layout callback after every step and stop as soon as the length fits the budget
    - Never remove the last remaining Part; when no Reducible_Part can change any further and the Page is still too long, stop with a `budget-exceeded` Layout_Note
    - Add no Truncation_Marker or `truncated` Layout_Note because of a Variant substitution
    - _Requirements: 5.8, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.11, 12.13_

  - [x] 11.3 Wire `reduce` into `layout` in `kit/core/src/layout/layout.ts`
    - Skip reduction when no Length_Budget is supplied or the first layout already fits, returning that Page unchanged
    - Rebuild Part_Spans and Plain_Text from the remaining Parts through `assemblePage`
    - _Requirements: 12.9, 12.10, 12.11, 12.12_

- [x] 12. Export the layout API
  - Export `layout`, `validateProfile` and the public layout types (`PrinterProfile`, `Font`, `LayoutOptions`, `LayoutResult`, `Page`, `PlacedItem`, `PartSpan`, `LayoutNote`) from `kit/core/src/index.ts`, alongside the existing receipt-document exports
  - _Requirements: 1.1, 14.1_

- [x] 13. Final checkpoint - Ensure all tests pass
  - Run `pnpm test`. If any test fails, stop and say why, naming the failing tests. Do not ask the user for input

## Notes

- Every test task is required, including every property test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task references specific requirements for traceability
- Property tests validate the universal properties in the design; unit tests cover specific examples and boundaries
- The receipt-document spec is built and merged. The Part names and options used here are the ones in `kit/core/src/parts` and `kit/core/src/types.ts`
- Requirement 15's criteria are covered by the property-test sub-tasks listed against them

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "3.1", "3.2"] },
    { "id": 2, "tasks": ["3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "3.9", "3.10"] },
    { "id": 3, "tasks": ["3.11", "3.12"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1", "5.2", "5.3", "5.4", "5.5", "5.6"] },
    { "id": 6, "tasks": ["6.1", "6.2", "6.3", "6.4", "7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.7"] },
    { "id": 7, "tasks": ["7.7"] },
    { "id": 8, "tasks": ["9.1", "9.2", "9.3"] },
    { "id": 9, "tasks": ["9.4"] },
    { "id": 10, "tasks": ["10"] },
    { "id": 11, "tasks": ["11.1", "11.2"] },
    { "id": 12, "tasks": ["11.3"] },
    { "id": 13, "tasks": ["12"] },
    { "id": 14, "tasks": ["13"] }
  ]
}
```
