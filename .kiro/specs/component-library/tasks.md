# Implementation Plan: Component Library

## Overview

All code goes in `kit/core/src/components/` (TypeScript), with scripts in `kit/core/scripts/` and tests in `kit/core/test/components/`. The spec changes two existing files only: `kit/core/src/expand.ts` (one optional argument, task 1) and `kit/core/src/index.ts` (exports, task 15), plus one line in the root `package.json` (task 16). Layout, raster and the standard Parts stay as they are.

Order of work: the paper context for `expand`, then the shared base (types, sizes, options, skins, and the generated test harness), then one task for each piece in priority order, then the library list, the gallery with its golden images, and a record.

The pieces are in priority order, which is the cut order: masthead, section bar, field, stub, tick list, drop cap, ornament, badge, callout, bar chart. The first seven (tasks 4 to 10) are the safe minimum, because the apps use them. Tasks 4 to 10 and 12 to 14 do not depend on each other, so each piece is its own task. If time runs short, cut from the end, as `.kiro/steering/roadmap.md` says: delete the piece's files and its line in `COMPONENTS` (task 15), and its sub-tasks here.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: component-library, Property N: ...` tag on each. A test that is named after its property says so in its name.

Every test task is required. Within each task the test sub-tasks come first. Nothing is marked optional.

Run `pnpm test` from the repo root for every checkpoint.

## Tasks

- [x] 1. Let `expand` pass the paper to a piece
  - [x] 1.1 Write the tests
    - File: `kit/core/test/components/expand.context.property.test.ts`: for random contexts (including none) and a definition that returns its two arguments, the definition receives exactly the context given, and `undefined` when none is given; documents with no custom parts give equal results with and without a context. **Property 16: A context passes through unchanged. Validates: Requirements 1.1, 1.2**
    - File: `kit/core/test/components/context.unit.test.ts`: `contextFor(PROFILE_58MM.printer)` gives `columns` 32 and `contentWidth` 384; `PROFILE_80MM.printer` gives 48 and 576; a profile with `contentWidth` 300 gives `columns` 25; a bad `paperWidth` returns the failure of `validateProfile` with `field` set; the input profile is unchanged
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 1.2 Add the argument and `contextFor`
    - In `kit/core/src/expand.ts` add `context?: unknown` as the fifth parameter of `expand` and as the second parameter of `CustomPartDefinition.expand`, and pass it on in the one place that calls `definition.expand`. Change nothing else in that file
    - Create `kit/core/src/components/types.ts` with `ComponentContext`, and `kit/core/src/components/context.ts` with `contextFor`, which calls `validateProfile` and `metrics`
    - Run the whole of `kit/core/test/` and check that every existing test still passes unchanged
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6_

- [x] 2. Build the shared base
  - [x] 2.1 Write the tests for options, helpers and skins
    - File: `kit/core/test/components/options.unit.test.ts`: `checkOptions` accepts valid options and names the piece and the option for an unknown name, a wrong kind, a value over its limit, a missing required option, a `rows` count out of range and a bad field inside a row; `priority` is accepted when an integer from 0 to 100 and refused otherwise
    - File: `kit/core/test/components/text.unit.test.ts`: `run` applies bold and sets `a` to `z` to upper case and leaves `é`, digits and punctuation alone; `repeatTo` gives exactly the asked cells; `centreIndent` of 10 in 32 is 11 and of 40 in 32 is 0; `cells` counts code points
    - File: `kit/core/test/components/skin.property.test.ts`: replace one Mark of an accepted skin with a string of a different number of cells, remove a Mark, or use a character outside both faces, and assert `defineSkin` refuses with a Skin_Error naming the skin id, the piece and the field, and returns every error; a same-length printable replacement stays accepted. Use a small fake definition list so this task does not depend on the pieces. **Property 8: A skin that changes a column count is refused. Validates: Requirements 4.4, 4.5, 4.6, 4.7**
    - File: `kit/core/test/components/skin.unit.test.ts`: the message for a 3-cell `stub.perforation` holds the skin id, `stub`, `perforation`, `3` and `2`; a skin with no Mark for a field says so; the accepted skin type is not assignable from a plain `Skin` (a `// @ts-expect-error` line)
    - _Requirements: 2.5, 2.6, 3.2, 3.3, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 2.2 Write the self-tests of the harness
    - File: `kit/core/test/components/describeComponent.unit.test.ts`: with `componentFailures` and two or three fake definitions in `kit/core/test/components/fakes.ts`. A good fake (one `textLine` of its text) returns no failures at any width in both skins. Each broken fake must return a failure that names the matching check, the skin and the width: one whose `build` throws on a valid option (never fails); one that sets an indent so a line lies past the edge (inside the paper); one that drops the last word (no words lost); one that mutates its options (input unchanged); one that adds a row only on wide paper (never taller); one declared `keeps-size` that is wider on wider paper; one whose `widerPaper.says` is empty; one that draws a `bar` over 20 mm long (no black slab); and one whose Marks differ in height between skins
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.8**
    - _Requirements: 7.1 to 7.9_

  - [x] 2.3 Write the types, sizes, options and helpers
    - Extend `kit/core/src/components/types.ts` with `Role`, `RoleStyle`, `Skin`, `AcceptedSkin`, `SkinError`, `ComponentOption`, `SkinField`, `WiderPaper` and `ComponentDefinition`, as in the design
    - Create `kit/core/src/components/sizes.ts` (`BAND_MM`, `STUB_DOTS`, `SHORT_ORNAMENT_DOTS`, `bandColumns`, `stubColumns`, `shortColumns`), `options.ts` (`checkOptions`), `text.ts` (`run`, `mark`, `repeatTo`, `centreIndent`, `cells`, `line`) and `define.ts` (`toCustomPart`), as in the design. Messages say what happened, then what to do, and name the piece and the option
    - Use no randomness and no clock
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 2.4 Write the skins and `defineSkin`
    - Create `kit/core/src/components/skin.ts` with `defineSkin`, and `kit/core/src/components/skins.ts` with `everydaySkinData` and `halloweenSkinData` as plain data holding the role styles, using the starting values in the design. Each piece task adds that piece's marks. `index.ts` (task 15) turns the data into the accepted skins
    - Code must not test a skin's `id`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

  - [x] 2.5 Write the generated suite
    - Create `kit/core/test/components/arbitraries.ts` (`optionsArbitrary(definition)`), and `kit/core/test/components/describeComponent.ts` with `TEST_WIDTHS`, `profileFor`, `readingText`, `componentFailures` and `describeComponent`, as in the design. Each check in the design's table is one property of at least 100 cases. Put the ink-band scan in the same folder as a helper with its own unit test: a solid 160 by 8 block is found, a 156 by 24 block is not, and a row of `#` characters is not
    - Property tags: **Properties 1 to 6, 9, 11 to 15**, each on its own check, with the requirement numbers of the design
    - Make the self-tests of task 2.2 pass
    - _Requirements: 3.3, 5.1, 5.2, 5.4, 6.3, 6.4, 7.1 to 7.9, 20.1, 20.2_

- [x] 3. Checkpoint - Ensure all tests pass
  - Check that `kit/core/src/components/` holds `types.ts`, `sizes.ts`, `context.ts`, `options.ts`, `text.ts`, `define.ts`, `skin.ts` and `skins.ts`, and that `kit/core/test/components/describeComponent.ts` exports `describeComponent` and `componentFailures`
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [ ] 4. Masthead
  - [ ] 4.1 Write the tests
    - File: `kit/core/test/components/masthead.test.ts`: call `describeComponent(masthead)`; add an example for `The Evening Post` with the tagline `Printed fresh for you` that has 5 Rows at 384 and at 576 dots, with the title centred; and a long title that wraps at 384 and fits at 576
    - File: `kit/core/test/components/masthead.property.test.ts`: for titles and taglines that each fit on one line at 384 dots, the height is the same at 384, 512 and 576 dots, and the ornament row and rule row are `columns * cellWidth` dots wide at each. **Property 7: A masthead widens and does not grow. Validates: Requirements 8.3, 8.5**
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 7.7_

  - [ ] 4.2 Write the masthead
    - File: `kit/core/src/components/masthead.ts`, as in the design: options `title` and `tagline`, Skin_Fields `motif` (3) and `rule` (1), `widerPaper` of `fills` with a plain-words `says`, `textOf`, and a `sample` of `The Evening Post` and `Printed fresh for you`
    - Add the `masthead` marks to both skins in `skins.ts`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [ ] 5. Section bar
  - [ ] 5.1 Write the tests
    - File: `kit/core/test/components/sectionBar.test.ts`: call `describeComponent(sectionBar)`; example: a 60-character title wraps at 384 dots and keeps every word, and the rule row is `columns` cells wide at 384 and 576 dots
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [ ] 5.2 Write the section bar
    - File: `kit/core/src/components/sectionBar.ts`: option `title`, Skin_Field `rule` (1), `fills`, `sample` of `Tonight on the shelf`; add its marks to both skins
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [ ] 6. Field with leader dots
  - [ ] 6.1 Write the tests
    - File: `kit/core/test/components/field.test.ts`: call `describeComponent(field)`; examples: `Tea` and `2.40` is one Row of `columns` cells ending in `2.40` at 384 and at 576 dots; a 60-character label with a 12-character value is two Rows at 384 dots and one Row at 576 dots
    - File: `kit/core/test/components/field.property.test.ts`: for labels and values that fit with at least two leader cells, the field is one Row of exactly `columns` cells ending in the value; for all others, the label and the value are both on the Page, each on its own Row. **Property 17: A field fills its row. Validates: Requirements 14.2, 14.3**
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

  - [ ] 6.2 Write the field
    - File: `kit/core/src/components/field.ts`: options `label` and `value`, Skin_Field `leader` (1), `fills`, `sample` of `Tea` and `2.40`; add its marks to both skins
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ] 7. Tear-off stub
  - [ ] 7.1 Write the tests
    - File: `kit/core/test/components/stub.test.ts`: call `describeComponent(stub)`; examples: the stub box is 384 dots wide and the same height at 384, 512 and 576 dots; at 576 dots it is centred to within one cell; the first and last Rows are perforation Rows of `stubColumns` cells; with `note` it has 5 Rows and without it 4; no text line wraps at any width. (The generic keeps-size check, Property 6, runs through `describeComponent`.)
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

  - [ ] 7.2 Write the stub
    - File: `kit/core/src/components/stub.ts`: options `title`, `code` and `note`, Skin_Field `perforation` (2), `keeps-size`, `sample` of `Admit one`, `A 0042` and `Keep this part`; add its marks to both skins
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

- [ ] 8. Tick list
  - [ ] 8.1 Write the tests
    - File: `kit/core/test/components/tickList.test.ts`: call `describeComponent(tickList)`; add an example where an 80-character item wraps and its second line starts under the first line's text, not under the Mark
    - File: `kit/core/test/components/tickList.property.test.ts`: for all lists, the first cell of item `i` is the `done` Mark when `done` is true and the `todo` Mark otherwise. **Property 19: Each tick matches its flag. Validates: Requirements 12.2, 12.3**
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

  - [ ] 8.2 Write the tick list
    - File: `kit/core/src/components/tickList.ts`: option `items` (rows of `text` and `done`), Skin_Fields `todo` (1) and `done` (1), `fills`, `sample` of three items with one done; add its marks to both skins
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [ ] 9. Drop cap
  - [ ] 9.1 Write the tests
    - File: `kit/core/test/components/dropCap.test.ts`: call `describeComponent(dropCap)`; examples: `Once upon a time` has `O` in the cap cell, and `nce upon a time` after it; `"Once upon a time` has `"` then `O` in the first column, with `"` in the `body` Role and `O` in the `title` Role; `1999 was a year` and `...... Once` and `12 34` print as plain text with no cap and no error; the lines after the first have an empty first column
    - File: `kit/core/test/components/dropCap.property.test.ts`: for texts that start with a letter and for the same texts with 1 to 3 punctuation characters in front (chosen from `"`, `'`, `“`, `‘`, `(`, `…`, `-`), the `title`-Role cell holds exactly the first letter, and the punctuation is before it in the first column in the `body` Role; for texts that start with a digit, have more than three punctuation characters or no letter, there is no cap cell and the text is on the Page whole. **Property 10: A drop cap sets a letter and never a quotation mark. Validates: Requirements 17.3, 17.4**
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

  - [ ] 9.2 Write the drop cap
    - File: `kit/core/src/components/dropCap.ts`: option `text`, no Skin_Fields, `fills`, `sample` of the first sentence of a short story with an opening quotation mark, as described in the design
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

- [ ] 10. Ornament
  - [ ] 10.1 Write the tests
    - File: `kit/core/test/components/ornament.test.ts`: call `describeComponent(ornament)`; examples: `full` repeats the motif `floor(columns / 3)` times at 384 and 576 dots and is centred to within one cell; `short` is the same width at 384, 512 and 576 dots and is no wider than `SHORT_ORNAMENT_DOTS`; one Row high in every case
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [ ] 10.2 Write the ornament
    - File: `kit/core/src/components/ornament.ts`: option `length`, Skin_Field `motif` (3), `fills`, `sample` with no options; add its marks to both skins
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [ ] 11. Checkpoint - the safe minimum is complete
  - Check that `kit/core/src/components/` holds `masthead.ts`, `sectionBar.ts`, `field.ts`, `stub.ts`, `tickList.ts`, `dropCap.ts` and `ornament.ts`, each exporting a `ComponentDefinition` of the same name, and that each has a `<piece>.test.ts` that calls `describeComponent`
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input
  - The first seven pieces are the safe minimum, because the apps use them. Badge, callout and bar chart come after this task and may be cut, the bar chart first

- [ ] 12. Badge
  - [ ] 12.1 Write the tests
    - File: `kit/core/test/components/badge.test.ts`: call `describeComponent(badge)`; examples: `align` of left, centre and right give the badge at the left, the middle and the right edge at 384 and 576 dots; the badge box is the same width and height at 384, 512 and 576 dots (the generic keeps-size check, Property 6, runs through `describeComponent`); the largest text of 24 characters fits one line at 384 dots
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [ ] 12.2 Write the badge
    - File: `kit/core/src/components/badge.ts`: options `text` and `align`, Skin_Fields `open` (2) and `close` (2), `keeps-size`, `sample` of `Ghost story`; add its marks to both skins
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [ ] 13. Callout
  - [ ] 13.1 Write the tests
    - File: `kit/core/test/components/callout.test.ts`: call `describeComponent(callout)`; examples: a callout with and without a label has a rule row, an optional label row, the text rows and a rule row, in that order; each rule row starts and ends with the `corner` Mark and is `columns` cells wide; a 400-character text keeps every word at 384 dots
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [ ] 13.2 Write the callout
    - File: `kit/core/src/components/callout.ts`: options `text` and `label`, Skin_Fields `corner` (1) and `rule` (1), `fills`, `sample` of the label `Tip` and a one-sentence text; add its marks to both skins
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ] 14. Bar chart
  - [ ] 14.1 Write the tests
    - File: `kit/core/test/components/barChart.test.ts`: call `describeComponent(barChart)`; examples: a chart of `Mon 4`, `Tue 8`, `Wed 0` has bars in that order, the widest for `Tue`, and width 0 for `Wed`; no bar is wider than 156 dots at 384, 512 and 576 dots; the table and the bars list the items in the same order
    - File: `kit/core/test/components/barChart.property.test.ts`: for all charts, the bars are in the order of the items, a largest value has the widest bar, a value of 0 has width 0, and a bar's width is proportional to its value within one dot. **Property 18: The longest value gets the longest bar. Validates: Requirements 16.2, 16.3**
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

  - [ ] 14.2 Write the bar chart
    - File: `kit/core/src/components/barChart.ts`: options `title` and `items`, Skin_Field `axis` (1), `fills`, `sample` of a title and five days, `textOf` as in the design; add its marks to both skins
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

- [ ] 15. Join the pieces into the library
  - [ ] 15.1 Write the tests
    - File: `kit/core/test/components/library.unit.test.ts`: `COMPONENTS` holds the ten names in the order of Requirement 18.1; every definition has a non-empty `widerPaper.says` and a `sample` that passes `checkOptions`; `componentParts(everydaySkin)` and `componentParts(halloweenSkin)` give ten `CustomPartDefinition`s that `expand` accepts together in one document; `kit/core/src/index.ts` exports the names in Requirement 18.5
    - File: `kit/core/test/components/skins.unit.test.ts`: both skins are accepted against `COMPONENTS`; Halloween has `bold` true in every Role and `upper` true in `title` and `heading`; every Mark of Halloween differs from the same Mark of everyday; the cell counts of the two skins match field for field; a skin that changes one Mark of any piece by one cell is refused naming that piece. **Validates: Requirements 4.2, 4.4, 4.8**
    - File: `kit/core/test/components/source-scan.unit.test.ts`: no file under `kit/core/src/components/` mentions `Math.random`, `Date.now`, `new Date`, `document.`, `window.` or `node:`. **Validates: Requirement 20.3**
    - _Requirements: 4.2, 4.4, 4.8, 18.1, 18.2, 18.3, 18.4, 18.5, 20.3, 20.4_

  - [ ] 15.2 Write the list and the exports
    - File: `kit/core/src/components/index.ts`: `COMPONENTS` in the order of Requirement 18.1, with the comment about the safe minimum, `componentParts`, `everydaySkin`, `halloweenSkin`; build `everydaySkin` and `halloweenSkin` from the data in `skins.ts` with `defineSkin` against `COMPONENTS`, and throw with every message on a refusal
    - In `kit/core/src/index.ts` export `componentParts`, `contextFor`, `defineSkin`, `everydaySkin`, `halloweenSkin` and the types `Skin`, `AcceptedSkin`, `ComponentDefinition` and `ComponentContext`, and change nothing else in the file
    - Add no dependency
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 20.4_

- [ ] 16. Gallery and golden images
  - [ ] 16.1 Write the tests
    - File: `kit/core/test/components/gallery.golden.test.ts`: for each of the four names `gallery-everyday-58mm`, `gallery-everyday-80mm`, `gallery-halloween-58mm` and `gallery-halloween-80mm`, render the gallery in memory and call `checkGolden(name, bitmap, GALLERY_GOLDEN_DIR)` from `kit/core/test/raster/golden.helpers.ts`. Also assert that the gallery document holds one part for each entry of `COMPONENTS`, in order
    - File: `kit/core/test/components/gallery.script.test.ts`, in the manner of `kit/core/test/raster/sample-script.test.ts`: run `pnpm gallery` into a temporary folder with `GALLERY_OUT_DIR`, expect exit 0 and four PNGs that decode to widths 384 and 576; with an unwritable folder, expect exit 1 and a message that names the step
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 20.1, 20.2_

  - [ ] 16.2 Write the script
    - File: `kit/core/scripts/gallery-document.ts`: `galleryDocument()` and the function that renders one gallery Bitmap for a skin and a device, shared with the golden test
    - File: `kit/core/scripts/render-gallery.ts`, in the shape of `render-sample.ts`: for each skin and for `PROFILE_58MM` and `PROFILE_80MM`, call `contextFor`, `expand`, `layout`, `render`, and write the PNG through `getDriver` and `pngDriver`; on a failure print `gallery failed: <step>: <message>` and exit 1
    - In the root `package.json` add `"gallery": "node --import ./kit/core/scripts/register.mjs kit/core/scripts/render-gallery.ts"` next to `sample:raster`
    - Check that `kit/core/out/` is already ignored by git
    - _Requirements: 19.1, 19.2, 19.3, 19.5, 19.6_

  - [ ] 16.3 Make the golden images
    - Run `UPDATE_GOLDEN=1 pnpm vitest run kit/core/test/components/gallery.golden.test.ts` once, to write the four PNGs in `kit/core/test/components/golden/`. This is the only time `UPDATE_GOLDEN=1` is used in this spec
    - Open each PNG and check by eye: every piece is there, nothing is cut off, the Halloween pictures are clearly different from the everyday ones (bold, upper case, heavier rules and other ornaments), and a bar is never longer than about 20 mm. If a picture is wrong, fix the piece or the skin, never the check, and write the PNG again. Then run the golden test without `UPDATE_GOLDEN`
    - _Requirements: 4.8, 19.4_

- [ ] 17. Write the stage record
  - [ ] 17.1 Add the record
    - File: `records/<date>-component-library.md`, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, the task and commit table, what each stage's property tests caught, what surprised us, anything cut and why, and the real heights of the four gallery pictures. State only what was measured, and label anything else as an estimate
    - _Requirement: none. `.kiro/steering/roadmap.md` asks for one short record at the end of every stage_

- [ ] 18. Final checkpoint - Ensure all tests pass
  - Check that these exist: `kit/core/src/components/index.ts`, `kit/core/src/components/skins.ts`, one `.ts` file for each piece in `COMPONENTS`, `kit/core/test/components/describeComponent.ts`, `kit/core/scripts/render-gallery.ts`, and four PNGs in `kit/core/test/components/golden/`; and that `kit/core/src/index.ts` exports `componentParts`, `contextFor`, `defineSkin`, `everydaySkin` and `halloweenSkin`
  - Run `pnpm test`, then `pnpm gallery`, and check that `kit/core/out/gallery/` holds the four PNGs and that `git status --short` does not list `kit/core/out/`
  - If any test fails, a command fails, or a file or export is missing, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task names the requirements it covers, for traceability
- This spec changes `kit/core/src/expand.ts` (task 1) and `kit/core/src/index.ts` (task 15) and nothing else in existing source. Layout, raster and the standard Parts stay as they are
- `UPDATE_GOLDEN=1` is for task 16.3 only. Never set it to make a failing golden pass
- Never edit an approved requirement or the design to make a task easier. If a task cannot be done as written, stop and say why
- Apps (the Story dispenser and the Morning Paper) are not built here, and the story library is not touched

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "2.2"] },
    { "id": 3, "tasks": ["2.3"] },
    { "id": 4, "tasks": ["2.4"] },
    { "id": 5, "tasks": ["2.5"] },
    { "id": 6, "tasks": ["3"] },
    { "id": 7, "tasks": ["4.1", "5.1", "6.1", "7.1", "8.1", "9.1", "10.1"] },
    { "id": 8, "tasks": ["4.2", "5.2", "6.2", "7.2", "8.2", "9.2", "10.2"] },
    { "id": 9, "tasks": ["11"] },
    { "id": 10, "tasks": ["12.1", "13.1", "14.1"] },
    { "id": 11, "tasks": ["12.2", "13.2", "14.2"] },
    { "id": 12, "tasks": ["15.1"] },
    { "id": 13, "tasks": ["15.2"] },
    { "id": 14, "tasks": ["16.1"] },
    { "id": 15, "tasks": ["16.2"] },
    { "id": 16, "tasks": ["16.3"] },
    { "id": 17, "tasks": ["17.1"] },
    { "id": 18, "tasks": ["18"] }
  ]
}
```
