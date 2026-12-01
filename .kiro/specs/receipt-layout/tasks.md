# Implementation Plan: Receipt Layout

## Overview

All code goes in `kit/core/src/layout/` (TypeScript) and consumes the `ReceiptDocument`, `PartInstance` and `Path` types from the receipt-document modules in `kit/core/src` through relative imports. Measurement and text shaping are built first because every Part layouter depends on them. The per-Part layouters (text, list, table, image) come next, then page assembly and the `layout` entry point, then budget reduction on top. Tests go in `kit/core/test/layout/`, using vitest and fast-check, with at least 100 runs per property and a `// Feature: receipt-layout, Property N: ...` tag on each.

This plan assumes the receipt-document Part Registry provides the Part shapes layout reads: a table Part (Table_Columns with priority, minimum width and width setting, header/footer Rows, cells), Styled_Runs with a bold flag on text-bearing Parts, an indent option, image options for alignment, fill and width in mm, and a list marker style. Those additions belong to the receipt-document spec and are not tasks here.

## Tasks

- [ ] 1. Set up layout types and test arbitraries
  - Create `kit/core/src/layout/types.ts` with `Font`, `PrinterProfile`, `NormalizedProfile`, `LayoutOptions`, `LayoutResult`, `Page`, `Row`, `PlacedItem`, `PartSpan`, `LayoutNote`, `StyledRun`, `ShapedChar`, `ShapedLine`, `Metrics` and `LayoutContext`, as plain JSON-serializable data types per the design
  - Create `kit/core/test/layout/arbitraries.ts` with `fontArbitrary`, `printerProfileArbitrary` (Paper_Width from 384/512/576, optional Content_Width in range, Print_Head_Width ≥ Paper_Width), `layoutOptionsArbitrary`, a Styled_Run text arbitrary, and targeted table, list (1 to 120 items) and image Part arbitraries; reuse `receiptDocumentArbitrary` from receipt-document for whole documents
  - _Requirements: 1.1, 1.2, 1.3, 8.1_

- [ ] 2. Implement printer profile validation and measurement
  - [ ] 2.1 Implement `validateProfile` in `kit/core/src/layout/profile.ts`
    - Check fields in the design's order: Paper_Width enum, positivity of Dots_Per_Mm, Band_Limit and Print_Head_Width, non-negative Cutter, Print_Head_Width ≥ Paper_Width, Content_Width between one cell width and Paper_Width
    - Return the first failure as `{ ok: false, field, message }`; on success default Content_Width to Paper_Width and compute `placementOffset = floor((printHeadWidth - paperWidth) / 2)`
    - _Requirements: 1.4, 1.5, 1.6, 1.7, 1.8, 13.1, 13.3, 14.8_

  - [ ]* 2.2 Write property test for profile field rejection
    - File: `kit/core/test/layout/profile.property.test.ts`
    - Mutate exactly one field out of range per run and assert the failure names that field
    - **Property 5: Invalid printer profile fields are rejected by name**
    - **Validates: Requirements 1.5, 1.6, 1.7, 1.8**

  - [ ] 2.3 Implement `metrics` and `narrow` in `kit/core/src/layout/metrics.ts`
    - `columns = floor(availableWidth / font.cellWidth)`; `narrow` clamps the reduced width at 0
    - Read every numeric input from the profile, font or Part options, with no literals tied to a Paper_Width
    - _Requirements: 1.9, 2.1, 2.2, 2.3, 2.4_

- [ ] 3. Implement text shaping
  - [ ] 3.1 Implement character resolution and numeric detection in `kit/core/src/layout/chars.ts`
    - Flatten Styled_Runs into `{ codePoint, bold }` pairs with `Array.from`, keeping each run's bold flag
    - Replace characters missing from `font.characters` with a one-cell placeholder and emit one `unsupported-character` Layout_Note per occurrence with the character, Path and code-point position
    - Implement `isNumeric` for the grammar of digits, sign, decimal separator, grouping separator, currency symbol, percent sign and spaces
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.7, 5.4, 8.2, 8.4_

  - [ ] 3.2 Implement `shapeText` wrapping in `kit/core/src/layout/text.ts`
    - Split on explicit line breaks first, then greedily wrap each segment at `columns`
    - Break at the last fitting space and drop that space; for an over-long word break after interior punctuation, else hard-break at `columns`; never insert a character
    - Return numeric text as a single untruncated line regardless of `columns`
    - Carry each character's bold flag through every break
    - _Requirements: 5.4, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 8.3, 8.4_

  - [ ] 3.3 Implement single-line truncation in `kit/core/src/layout/truncate.ts`
    - For non-numeric text over a hard one-line budget, keep as many code points as fit alongside the ellipsis Truncation_Marker, append the marker, and emit a `truncated` Layout_Note with the Path and removed-character count
    - Refuse to truncate numeric text
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 3.4 Write property test for word-preserving wrapping
    - File: `kit/core/test/layout/wrap.preserve.property.test.ts`
    - **Property 16: Word wrapping preserves words and inserts nothing**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 15.4, 15.10, 15.18**

  - [ ]* 3.5 Write property test for wrap monotonicity
    - File: `kit/core/test/layout/wrap.monotonic.property.test.ts`
    - **Property 17: Wrapping is monotonic in available width**
    - **Validates: Requirements 15.5**

  - [ ]* 3.6 Write property test for explicit line breaks
    - File: `kit/core/test/layout/wrap.breaks.property.test.ts`
    - **Property 19: Explicit line breaks always start a new Row**
    - **Validates: Requirements 7.7**

  - [ ]* 3.7 Write property test for bold runs across wraps
    - File: `kit/core/test/layout/styled.bold.property.test.ts`
    - **Property 20: Bold styling maps exactly onto its Styled_Run, across wraps**
    - **Validates: Requirements 8.2, 8.3**

  - [ ]* 3.8 Write property test for bold not moving breaks
    - File: `kit/core/test/layout/styled.breaks.property.test.ts`
    - **Property 21: Bold does not change where lines break**
    - **Validates: Requirements 8.4**

  - [ ]* 3.9 Write property test for truncation
    - File: `kit/core/test/layout/truncate.property.test.ts`
    - **Property 11: Truncation always ends in the marker and stays in bounds**
    - **Validates: Requirements 5.1, 5.2, 5.3**

  - [ ]* 3.10 Write unit tests for text shaping edge cases
    - File: `kit/core/test/layout/text.unit.test.ts`
    - Cover £, €, the degree symbol, accented letters and curly quotes placed unchanged; a surrogate-pair character counted as one cell; numeric grammar examples and non-examples; a word with interior punctuation
    - _Requirements: 3.1, 3.7, 5.4, 7.2_

- [ ] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement Part dispatch and simple Parts
  - [ ] 5.1 Implement the Part_Layouter in `kit/core/src/layout/parts.ts`
    - Add the `Record<string, PartLayouter>` dispatch map and a `layoutParts` walk that visits Parts in document order and records each Part's Row range, skipping Parts that produce no Rows
    - Add layouters for text line, blank line and bar, and a container layouter for group that recurses into children and applies indent through `narrow`
    - Convert `ShapedLine`s into Rows with one text Placed_Item per same-bold span, using integer dots and never placing items in leftover dots past `columns * cellWidth`
    - Treat an unrecognized Part name as a container fallback that lays out children and produces no own output
    - Pass a child-dispatch function through `LayoutContext` so list, table and image layouters can recurse
    - _Requirements: 2.3, 2.5, 8.2, 11.1, 11.5, 11.7, 14.1_

  - [ ]* 5.2 Write unit tests for simple Parts
    - File: `kit/core/test/layout/parts.unit.test.ts`
    - Golden examples for a text line with mixed bold, a blank line, a bar, and an indented group
    - _Requirements: 2.3, 8.2, 11.7_

- [ ] 6. Implement lists
  - [ ] 6.1 Implement the List_Layouter in `kit/core/src/layout/list.ts`
    - Compute every marker, take the widest as the shared marker width, right-align numeric markers within it
    - Start item text at `baseX + markerWidth` for every item and for continuation lines (Hanging_Indent), with Columns from `narrow(listMetrics, font, markerWidth)`
    - Offset a nested list's base x by the parent's marker width plus one cell
    - When fewer than one cell remains for item text, force one cell and emit a `truncated` Layout_Note
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [ ]* 6.2 Write property test for list alignment
    - File: `kit/core/test/layout/list.align.property.test.ts`
    - **Property 14: List alignment is uniform across all items**
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4, 15.12**

  - [ ]* 6.3 Write property test for nested list indent
    - File: `kit/core/test/layout/list.nested.property.test.ts`
    - **Property 15: Nested list indent**
    - **Validates: Requirements 6.5**

  - [ ]* 6.4 Write unit tests for list boundaries
    - File: `kit/core/test/layout/list.unit.test.ts`
    - Cover the 9-to-10 marker transition and a marker width that leaves less than one cell for item text
    - _Requirements: 6.3, 6.7_

- [ ] 7. Implement tables
  - [ ] 7.1 Implement column width resolution in `kit/core/src/layout/table-columns.ts`
    - Start from minimum widths; drop lowest-Priority columns (higher index first on ties) with a `column-dropped` Layout_Note each until minimums fit or one column remains, keeping the original order
    - Distribute leftover width so numeric columns get the width their values need, taking from non-numeric columns first; drop non-numeric columns by ascending Priority if a number still does not fit
    - Flag a lone numeric column that still overflows for a `truncated` Layout_Note of kind `overflow`, and a lone non-numeric column whose minimum exceeds Columns for truncation
    - Make the final widths sum to the Table's Columns, with any remainder going to the last column
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 5.5, 5.6, 5.7_

  - [ ] 7.2 Implement the Table_Layouter in `kit/core/src/layout/table.ts`
    - Lay out header, body and footer Rows against the resolved column set, dropping cells of dropped columns in every Row
    - Shape each cell with `shapeText`, using `isNumeric` per cell and the truncation path where a column must not wrap
    - Drop cells beyond the column count with one `extra-cells` Layout_Note per Row naming the Row's Path and the count; pad short Rows with blank cells and no note
    - Produce every Row at exactly the Table's Available_Width
    - _Requirements: 4.1, 4.6, 4.7, 5.4, 5.7, 9.1, 9.2, 9.3_

  - [ ]* 7.3 Write property test for table Row width
    - File: `kit/core/test/layout/table.width.property.test.ts`
    - **Property 9: Table rows always fill the available width**
    - **Validates: Requirements 4.1, 15.8**

  - [ ]* 7.4 Write property test for column dropping
    - File: `kit/core/test/layout/table.drop.property.test.ts`
    - **Property 10: Column dropping follows Priority order and preserves remaining order**
    - **Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.7**

  - [ ]* 7.5 Write property test for numeric cell preservation
    - File: `kit/core/test/layout/table.numeric.property.test.ts`
    - **Property 12: Numeric values are never shortened or split**
    - **Validates: Requirements 5.4, 5.5, 5.6, 5.7, 7.6, 15.11**

  - [ ]* 7.6 Write property test for extra and missing cells
    - File: `kit/core/test/layout/table.cells.property.test.ts`
    - **Property 22: Extra and missing table cells are handled without data loss elsewhere**
    - **Validates: Requirements 9.1, 9.2, 9.3**

  - [ ]* 7.7 Write unit tests for table boundaries
    - File: `kit/core/test/layout/table.unit.test.ts`
    - Cover a single remaining column whose minimum still exceeds Columns, a numeric overflow note, and a simple golden table
    - _Requirements: 4.6, 5.7_

- [ ] 8. Implement images
  - [ ] 8.1 Implement the Image_Layouter in `kit/core/src/layout/image.ts`
    - Resolve width from fill, then `round(mm * dotsPerMm)`, then the declared dot width; then scale down to Available_Width keeping aspect ratio with an `image-scaled` Layout_Note
    - Place a narrower image by its alignment option (left default, center rounded down, right)
    - Split an image taller than Band_Limit into consecutive Placed_Items no taller than Band_Limit with no gap or overlap
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

  - [ ]* 8.2 Write property test for image sizing
    - File: `kit/core/test/layout/image.size.property.test.ts`
    - **Property 23: Image sizing respects fill, physical size and the available width**
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5, 15.13**

  - [ ]* 8.3 Write property test for image alignment
    - File: `kit/core/test/layout/image.align.property.test.ts`
    - **Property 24: Narrower images are placed according to alignment**
    - **Validates: Requirements 10.6**

  - [ ]* 8.4 Write property test for image banding
    - File: `kit/core/test/layout/image.bands.property.test.ts`
    - **Property 25: Tall images are tiled without gap or overlap**
    - **Validates: Requirements 10.7**

- [ ] 9. Assemble the Page and add the `layout` entry point
  - [ ] 9.1 Register the list, table and image layouters in the dispatch map in `kit/core/src/layout/parts.ts`
    - _Requirements: 6.1, 4.1, 10.1_

  - [ ] 9.2 Implement `assemblePage` in `kit/core/src/layout/page.ts`
    - Compute `totalLengthMm` as total Row height divided by Dots_Per_Mm plus Cutter
    - Build Part_Spans from the recorded Row ranges in document order
    - Render Plain_Text with one line per Row, text Rows exactly `columns` wide including placeholders and without style markup
    - Concatenate Placed_Items in Row order and add `placementOffset` to every x, changing nothing else
    - Return the accumulated Layout_Report, empty when nothing was reported
    - _Requirements: 3.6, 8.5, 11.1, 11.2, 11.3, 11.4, 11.6, 11.8, 13.2, 13.4_

  - [ ] 9.3 Implement `layout(document, profile, options)` in `kit/core/src/layout/layout.ts`
    - Run `validateProfile` and return its failure unchanged; otherwise lay out the Parts and call `assemblePage`
    - Never throw, never mutate or keep references to inputs in the Page, and import nothing that performs I/O or encodes printer commands
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8_

  - [ ]* 9.4 Write property test for never throwing
    - File: `kit/core/test/layout/layout.nothrow.property.test.ts`
    - **Property 1: Layout never throws, on valid or invalid input**
    - **Validates: Requirements 14.2, 14.8, 15.1**

  - [ ]* 9.5 Write property test for no input mutation
    - File: `kit/core/test/layout/layout.nomutation.property.test.ts`
    - **Property 2: Layout does not mutate its inputs**
    - **Validates: Requirements 14.3, 15.2**

  - [ ]* 9.6 Write property test for determinism
    - File: `kit/core/test/layout/layout.determinism.property.test.ts`
    - **Property 3: Layout is deterministic**
    - **Validates: Requirements 14.4, 15.17**

  - [ ]* 9.7 Write property test for Placed_Item bounds
    - File: `kit/core/test/layout/layout.bounds.property.test.ts`
    - **Property 4: Placed items stay within bounds, with integer dots**
    - **Validates: Requirements 2.5, 11.5, 14.5, 15.3**

  - [ ]* 9.8 Write property test for the Columns formula
    - File: `kit/core/test/layout/metrics.property.test.ts`
    - Check `metrics`/`narrow` directly and check through `layout` that no Placed_Item falls in leftover dots for Content_Width, indent, list marker and table column contexts
    - **Property 6: Columns formula**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.5, 6.6**

  - [ ]* 9.9 Write property test for unsupported character reporting
    - File: `kit/core/test/layout/layout.unsupported.property.test.ts`
    - **Property 7: Unsupported characters are reported and placeholder-substituted**
    - **Validates: Requirements 3.2, 3.3, 3.4, 3.5, 15.9**

  - [ ]* 9.10 Write property test for Plain_Text fidelity
    - File: `kit/core/test/layout/page.plaintext.property.test.ts`
    - **Property 8: Plain_Text mirrors the Page character-for-character**
    - **Validates: Requirements 3.6, 8.5, 11.4**

  - [ ]* 9.11 Write property test for wider paper not growing Parts
    - File: `kit/core/test/layout/layout.widerpaper.property.test.ts`
    - **Property 18: Wider paper never grows a Part's height, absent reporting**
    - **Validates: Requirements 15.6**

  - [ ]* 9.12 Write property test for Page bookkeeping
    - File: `kit/core/test/layout/page.consistency.property.test.ts`
    - **Property 26: Page bookkeeping is internally consistent**
    - **Validates: Requirements 11.1, 11.2, 11.3, 11.6, 11.7, 12.11, 15.14**

  - [ ]* 9.13 Write property test for Placement_Offset
    - File: `kit/core/test/layout/page.placement.property.test.ts`
    - **Property 27: Placement offset shifts x only, and only when the head is wider**
    - **Validates: Requirements 13.1, 13.2, 13.3, 13.4, 15.7**

  - [ ]* 9.14 Write unit tests for end-to-end layout
    - File: `kit/core/test/layout/layout.unit.test.ts`
    - Lay out a small receipt on each of 384, 512 and 576 dots; assert an empty Layout_Report for a document with nothing to report; include one golden receipt with a text line, list, table and image
    - _Requirements: 1.4, 11.8, 14.2_

- [ ] 10. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Implement length budget reduction
  - [ ] 11.1 Implement `reduce` in `kit/core/src/layout/budget.ts`
    - Select candidates at the lowest remaining Priority, later document position first
    - Exhaust every Variant at that Priority (one `variant-used` Layout_Note each) before removing any Part at that Priority (one `part-removed` Layout_Note each)
    - Re-run the layout callback after every step and stop as soon as the length fits the budget
    - Never remove the last remaining Part; when it is at its shortest Variant and still too long, stop with a `budget-exceeded` Layout_Note
    - Add no Truncation_Marker or `truncated` Layout_Note because of a Variant substitution
    - _Requirements: 5.8, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.11_

  - [ ] 11.2 Wire `reduce` into `layout` in `kit/core/src/layout/layout.ts`
    - Skip reduction when no Length_Budget is supplied or the first layout already fits, returning that Page unchanged
    - Rebuild Part_Spans and Plain_Text from the remaining Parts through `assemblePage`
    - _Requirements: 12.9, 12.10, 12.11, 12.12_

  - [ ]* 11.3 Write property test for Variants adding no marker
    - File: `kit/core/test/layout/budget.variants.property.test.ts`
    - **Property 13: Variant substitution never adds a truncation marker**
    - **Validates: Requirements 5.8**

  - [ ]* 11.4 Write property test for meeting the budget
    - File: `kit/core/test/layout/budget.outcome.property.test.ts`
    - **Property 28: A length budget is met or clearly reported, and never empties the document**
    - **Validates: Requirements 12.7, 12.8, 12.12, 15.15**

  - [ ]* 11.5 Write property test for reduction order
    - File: `kit/core/test/layout/budget.order.property.test.ts`
    - **Property 29: Budget reduction is ordered, exhausts Variants before removal, and is minimal**
    - **Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 15.16**

  - [ ]* 11.6 Write property test for no budget
    - File: `kit/core/test/layout/budget.none.property.test.ts`
    - **Property 30: No budget means no change**
    - **Validates: Requirements 12.9**

  - [ ]* 11.7 Write property test for a document that already fits
    - File: `kit/core/test/layout/budget.fits.property.test.ts`
    - **Property 31: A document that already fits its budget is laid out unchanged**
    - **Validates: Requirements 12.10**

- [ ] 12. Export the layout API
  - Export `layout`, `validateProfile` and the public layout types (`PrinterProfile`, `Font`, `LayoutOptions`, `LayoutResult`, `Page`, `PlacedItem`, `PartSpan`, `LayoutNote`) from `kit/core/src/index.ts`, alongside the existing receipt-document exports
  - _Requirements: 1.1, 14.1_

- [ ] 13. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests validate the universal properties in the design; unit tests cover specific examples and boundaries
- The receipt-document spec must be implemented first, including the table Part, Styled_Runs, indent, image and list marker options this plan assumes it provides
- Requirement 15's criteria are covered by the property-test sub-tasks listed against them

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.3", "3.1"] },
    { "id": 2, "tasks": ["2.2", "3.2", "3.3"] },
    { "id": 3, "tasks": ["3.4", "3.5", "3.6", "3.7", "3.8", "3.9", "3.10"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["5.2", "6.1", "7.1", "8.1"] },
    { "id": 7, "tasks": ["7.2", "8.2", "8.3", "8.4"] },
    { "id": 8, "tasks": ["9.1", "9.2", "7.3", "7.4", "7.5", "7.6", "7.7"] },
    { "id": 9, "tasks": ["9.3", "6.2", "6.3", "6.4"] },
    { "id": 10, "tasks": ["9.4", "9.5", "9.6", "9.7", "9.8", "9.9", "9.10", "9.11", "9.12", "9.13", "9.14"] },
    { "id": 11, "tasks": ["10"] },
    { "id": 12, "tasks": ["11.1"] },
    { "id": 13, "tasks": ["11.2"] },
    { "id": 14, "tasks": ["11.3", "11.4", "11.5", "11.6", "11.7"] },
    { "id": 15, "tasks": ["12"] },
    { "id": 16, "tasks": ["13"] }
  ]
}
```
