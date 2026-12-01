# Implementation Plan: Stub Additions

## Overview

Four changes to existing parts, no new part. Read `design.md`, "Files that change", before you start: it lists every built file this spec touches.

Order of work: the printer profile flag, large text, cut styles, then the bytes for a partial cut in the middle of a receipt. These are `kit/core` only and need nothing else built. Then the stub (needs `component-library`), the screen printer (needs `browser-printing`), the to-do gallery and demo, a record, and a final check.

This spec is built only after `component-library` and `browser-printing` are merged. Task 7 checks that the files tasks 8 to 11 change exist. If one is missing, the builder stops and reports which. No task is skipped.

Tasks 1 to 6 touch `kit/core/src/layout/` and `kit/core/src/raster/` and share files, so they run one after another. Task 8 (stub) and task 10 (screen printer) share no file and may run side by side. Task 11 depends on task 10 (it changes the Control that task 10 builds on) and on task 9 (the demo prints `todoDocument()`), so it does not run beside either.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: stub-additions, Property N: <title>` tag on each. A test named after its property says so in its name.

Every test task is required. Within each task the test sub-tasks come first. Nothing is marked optional.

Run `pnpm test` from the repo root for every checkpoint. It runs `tsc` and then vitest.

## Tasks

- [x] 1. Add the `partialCut` flag to the printer profile
  - [x] 1.1 Write the tests
    - File: `kit/core/test/layout/profile.partialcut.unit.test.ts`: `validateProfile` with `partialCut` absent gives `partialCut: false`; `true` and `false` are kept; `"yes"` and `1` fail with `field` `partialCut`; the existing profile property test inputs still pass
    - File: `kit/core/test/raster/profile.partialcut.unit.test.ts`: `validateDeviceProfile` with `cutter: "none"` and `printer.partialCut: true` fails with field `printer.partialCut` and a message that says what to do; `cutter: "partial"` with no flag normalises to `printer.partialCut` true; `cutter: "full"` with no flag gives false; `PROFILE_58MM` and `PROFILE_80MM` give false
    - File: `kit/core/test/stub-additions.source-scan.test.ts`: reads each new source file of this spec that exists (`kit/core/src/raster/cut-marks.ts`, `kit/web/src/stubs.ts`) and fails on `Math.random`, `Date.now`, `new Date`, `performance.now` or an import from `node:` or from a package not in `package.json`. It also makes two fixed checks of the content of named files, which give the same answer before and after the merge and read no branch history: `kit/core/src/raster/fonts/` (or the folder that holds the font files today) holds the same list of font files as the list written in the test, so a new font file fails it; and the `name` of every entry of `standardPartDefinitions` is in a fixed list of ten names written in the test, so a new part name fails it. The files that do not exist yet are not scanned, and task 13 runs the test again once all exist. **Validates: Requirement 8.4**
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 8.4_

  - [x] 1.2 Add the flag
    - `kit/core/src/layout/types.ts`: `PrinterProfile.partialCut?: boolean`, and `partialCut` in the `Required<Pick<...>>` list of `NormalizedProfile`
    - `kit/core/src/layout/profile.ts`: the boolean check after `qrModuleDots`, the default false, and the field in the returned profile
    - `kit/core/src/raster/profile.ts`: the `cutter` of `none` check and the `cutter` of `partial` default, as in the design
    - Run the whole of `kit/core/test/` and check that every existing test passes unchanged. If a test builds a `NormalizedProfile` by hand and `tsc` fails on it, stop and say which test
    - Done only when the full test command, `pnpm test`, passes
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 8.1_

- [ ] 2. Large text
  - [ ] 2.1 Write the tests
    - File: `kit/core/test/layout/size.unit.test.ts`: `Hello` at size 2 on 384 dots is one Row of 48 dots with one item of width 120, height 48 and `scale` 2; 16 characters fit a line at 384 dots and 24 at 576; a size-2 item has `scale` 2 and a size-1 item has no `scale` key; `plainText` of a size-2 line holds `Hello` whole; `validate` refuses `size` 0, 3 and 1.5 at the `size` path and accepts 1 and 2
    - File: `kit/core/test/layout/size.wrap.property.test.ts`: for random texts (with long words and digits), sizes 1 and 2, indents and the three Test_Widths, every size-2 Row is `2 * lineHeight` tall, has at most `floor((contentWidth - indent * cellWidth) / (2 * cellWidth))` characters, and every item is inside the Content_Width; the reading text of the size-2 Page equals that of size 1. **Property 1: A size-2 line wraps by its own columns and loses nothing. Validates: Requirements 1.3, 1.4, 1.5**
    - File: `kit/core/test/layout/size.default.property.test.ts`: with the existing document arbitraries, writing `size: 1` on every `textLine` gives a Page equal to the one without it, and a Page of a document without `size` has no `scale` key on any item. **Property 2 (size part): Absent options change nothing. Validates: Requirements 1.9, 8.1**
    - File: `kit/core/test/raster/size.render.property.test.ts`: for random single-line texts at size 2, bold and plain, the Bitmap region equals the size-1 region doubled in both directions, dot for dot; a size-2 item whose box is too narrow gives `item-out-of-bounds`. **Property 3: Size 2 is the doubled dots of size 1. Validates: Requirements 1.2, 1.6, 1.7**
    - File: `kit/core/test/components/count.unit.test.ts`: `standardPartDefinitions` holds exactly ten entries and `COMPONENTS` holds exactly ten entries. **Validates: Requirement 8.3**
    - _Requirements: 1.1 to 1.9, 8.3_

  - [ ] 2.2 Add large text
    - `kit/core/src/parts/textLine.ts`: the `size` option as in the design
    - `kit/core/src/layout/metrics.ts`: the `scale` argument
    - `kit/core/src/layout/rows.ts`: `lineToRow` takes `scale`
    - `kit/core/src/layout/parts.ts`: `layoutTextLine` reads `size`
    - `kit/core/src/layout/types.ts`: `PlacedItem.scale` and `PlacedItem.cutStyle`
    - `kit/core/src/layout/page.ts`: `plainLine` for a scaled item
    - `kit/core/src/raster/render.ts`: the scaled width check and the `scale` passed to `drawText`
    - `kit/core/test/types.test.ts`: widen `keyof TextLinePart` to include `"size"`, and change nothing else in the file yet
    - Run `pnpm test` and check that every existing test passes
    - Done only when the full test command, `pnpm test`, passes
    - _Requirements: 1.1 to 1.9, 8.1, 8.2_

- [ ] 3. Cut styles
  - [ ] 3.1 Write the tests
    - File: `kit/core/test/layout/cut.style.unit.test.ts`: `TEAR_ROW_DOTS` equals `TEAR_LINE_ROWS`; a `tear` is one Row of 8 dots with `isCut` false and an item with `cutStyle` `tear` across the Content_Width; a `partial` is one Row of `cutterMm` with `cutStyle` `partial`; a `full` and a `cut` with no style give the same Row as before (no `cutStyle` key); the budget never removes a Part with a `tear` or `partial` cut; the refusal message for a partial cut at `parts.3.children.1.style` is exactly the text in the design; `validate` accepts the three styles and refuses `"half"` at the `style` path; `cut` still refuses `priority`, `variants` and `indent`
    - File: `kit/core/test/layout/cut.refuse.property.test.ts`: documents with `partial` cuts at random depths, including in Variants, list items and groups: `layout` with `partialCut` false or absent returns `ok: false`, no Page, and a `field` equal to the dotted path of the first one in document order, ending in `.style`; with `partialCut` true it returns a Page; documents of only `full` and `tear` cuts are never refused. **Property 5: A partial cut is refused unless the profile allows it. Validates: Requirements 2.5, 2.6, 3.1**
    - File: `kit/core/test/layout/cut.default.property.test.ts`: with the existing document arbitraries, writing `style: "full"` on every `cut` gives a Page equal to the one without it. **Property 2 (cut part): Absent options change nothing. Validates: Requirements 2.2, 8.1**
    - File: `kit/core/test/raster/cut.tear.property.test.ts`: documents with `tear` cuts at random depths, laid out and rendered on the three Test_Widths: each Tear_Row item region of the Bitmap equals `tearLineBitmap(item.width)`; the Page is `TEAR_ROW_DOTS` taller for each tear and no more; encoding on `cutter` of `none`, `full` and `partial` writes no cut or Mid_Cut for it. **Property 4: A tear prints only its dashes. Validates: Requirements 2.3, 2.4, 2.7**
    - _Requirements: 2.1 to 2.8, 3.1_

  - [ ] 3.2 Add cut styles
    - `kit/core/src/parts/cut.ts`: the `style` option
    - `kit/core/src/layout/cut.ts`: `TEAR_ROW_DOTS` and `layoutCut(profile, style)`
    - `kit/core/src/layout/parts.ts`: `layoutCutPart` passes the style
    - `kit/core/src/layout/check-parts.ts`: the optional `profile` argument and the partial check
    - `kit/core/src/layout/layout.ts`: pass the normalised profile
    - `kit/core/src/raster/render.ts`: the Tear_Line for `cutStyle` `tear`
    - `kit/core/test/types.test.ts`: change `CutPart` to `{ name: "cut"; style?: "full" | "partial" | "tear" }`, rename the test `cut has only a name` to `cut has only a name and a style` (its check is widened), keep the three `not.toHaveProperty` lines, and change nothing else
    - Done only when the full test command, `pnpm test`, passes
    - Run `pnpm test` and check that every existing test passes, including `cut.property.test.ts`
    - _Requirements: 2.1 to 2.8, 8.1, 8.2_

- [ ] 4. Checkpoint - Ensure all tests pass
  - Check that `kit/core/src/layout/cut.ts` exports `TEAR_ROW_DOTS`, that `kit/core/src/parts/textLine.ts` has a `size` option and `kit/core/src/parts/cut.ts` has a `style` option, and that `git diff --stat master -- kit/core/test` lists only the new test files and `kit/core/test/types.test.ts`
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [ ] 5. A partial cut in the middle of a receipt
  - [ ] 5.1 Write the tests
    - File: `kit/core/test/raster/escpos.midcut.unit.test.ts`: a one-receipt job with one cut row on a profile with `partialCut` true gives Bands, `1D 56 42 00`, Bands, then `1D 56 00`; a cut row equal to the height writes no Mid_Cut; Bands on each side respect `bandRows`; the PNG driver gives the same PNG with and without `cuts`; `MID_CUT` is `[0x1d, 0x56, 0x42, 0x00]`
    - File: `kit/core/test/raster/escpos.midcut.property.test.ts`: random documents with a mix of `full`, `partial` and `tear` cuts, laid out, rendered and encoded on profiles with `cutter` of `full` and `partial` and `partialCut` true, using the test parser: `GS V 0` or `GS V 1` appears exactly once, at the end of the receipt; the Mid_Cut count equals the number of `partial` cuts with rows below them. Random documents of only `full` and `tear` cuts on a profile with `cutter` of `none` give bytes with no `GS V` command at all. **Property 6: A full cut is never used where tear or partial was asked. Validates: Requirements 2.7, 4.4**
    - File: `kit/core/test/raster/escpos.midcut.roundtrip.property.test.ts`: random Jobs of 1 to 3 receipts with random ascending cut rows, some equal to the receipt's height, on `cutter` of `full` and `partial` with `partialCut` true: `roundTrip` is ok; the decoded receipts have the same Bitmaps and `ended`; `partialCutRows` equals the rows that went in less any row equal to the height (Requirement 4.4 ignores it); a Job with no rows, or only rows equal to the height, decodes with no `partialCutRows` key; in `escpos.midcut.unit.test.ts`, a Job whose only cut row equals the height encodes to the same bytes as a Job with no `cuts`. **Property 7: Partial cuts survive the round trip. Validates: Requirements 4.1, 4.4, 4.7, 4.8**
    - File: `kit/core/test/raster/escpos.cuts.default.property.test.ts`: for random Jobs, `encode` with `cuts: [[]]` (one empty list per receipt) gives byte for byte the same bytes as `encode` with `cuts` absent, on `cutter` of `none`, `full` and `partial`. **Property 2 (bytes part): Absent options change nothing. Validates: Requirements 4.1, 8.1**
    - File: `kit/core/test/raster/escpos.midcut.reject.property.test.ts`: rows below 1, above the height, repeated, out of order or not whole give `invalid-cuts` with the receipt index and no bytes; a valid row with `partialCut` false gives `partial-cut-not-supported`; byte strings with a Mid_Cut before any picture, after a feed, with a last byte other than 0, or on a profile with `partialCut` false give `malformed-escpos` with an offset and never throw. **Property 8: A bad cut is an error and never bytes. Validates: Requirements 4.5, 4.6, 4.7**
    - File: `kit/core/test/raster/cut-marks.property.test.ts`: for random documents with all three styles, `cutMarks` has one mark for each `tear` and `partial` cut and none for `full`, in ascending order, with `row` equal to the item's `y` plus `height`; `partialCutRows` keeps those of style `partial`; encode and decode of the Job built from them gives `partialCutRows` equal to those rows less any equal to the Bitmap height. **Property 9: The cut marks are the cuts. Validates: Requirements 4.2, 4.3, 5.1**
    - Test support change (a helper, not a test): `kit/core/test/raster/escpos-parse.ts`: make its `cut` branch read four bytes with `mode` `0x42` when `b2` is `0x42`, and three bytes for every other mode as now. Its output for every existing job must not change
    - _Requirements: 4.1 to 4.9, 5.1, 8.1, 8.2_

  - [ ] 5.2 Add the Mid_Cut
    - `kit/core/src/raster/error.ts`: the codes `invalid-cuts` and `partial-cut-not-supported`
    - `kit/core/src/raster/driver.ts`: `Job.cuts`, `DecodedReceipt.partialCutRows` and the check in `checkJob`
    - `kit/core/src/raster/escpos-encode.ts`: `MID_CUT` and the segmented writing
    - `kit/core/src/raster/escpos-decode.ts`: the `1D 56 42 n` branch and `partialCutRows`
    - `kit/core/src/raster/round-trip.ts`: the comparison
    - `kit/core/src/raster/cut-marks.ts`: `CutMark`, `cutMarks`, `partialCutRows`
    - `kit/core/src/raster/index.ts`: export them
    - Run `pnpm test` and check that every existing test passes
    - Done only when the full test command, `pnpm test`, passes
    - _Requirements: 4.1 to 4.9, 5.1, 8.1_

- [ ] 6. Checkpoint - Ensure all tests pass
  - Check that `kit/core/src/raster/cut-marks.ts` exists and that `kit/core/src/index.ts` exports `cutMarks` and `partialCutRows` (through `raster/index.js`)
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input
  - The `kit/core` part of this spec is complete here. Tasks 7 onward need `component-library` and `browser-printing`

- [ ] 7. Check that `component-library` and `browser-printing` are merged
  - [ ] 7.1 Look for the files that tasks 8 to 11 change
    - Check that `kit/core/src/components/stub.ts` and `kit/core/src/components/sizes.ts` exist (tasks 8 and 9), and that `kit/web/src/screen-printer.ts` and `kit/web/src/run-job.ts` exist (tasks 10 and 11)
    - If any is missing, stop and report which file and that `component-library` or `browser-printing` is not merged. Do not skip a later task, and do not create their files in this spec
    - _Requirement: 9.3_

- [ ] 8. The stub with big wrapping text (needs `component-library`)
  - [ ] 8.1 Write the tests
    - File: `kit/core/test/components/stub.big.test.ts`: `Phone the dentist` with `big` at 384 dots is two lines (`Phone the`, `dentist`) of 48 dots with `size` 2; a 60-character word with no spaces is four lines; with `big`, no `code` and no `note` there is no perforation Row and no empty Row; with `code` absent and `big` absent there is no code line; a title of 24 characters or fewer with a `code` gives the same Parts as the stub of `component-library`; a one-line big title is centred to within one cell; a big title of several lines starts at the stub's left edge; the stub is at most `STUB_DOTS` wide at 576 dots; the title error message for 61 characters names `stub` and `title`
    - File: `kit/core/test/components/stub.big.property.test.ts`: random titles of 1 to 60 characters (long words, digits, spaces, line breaks), random `code` and `note` or none, `big` on and off, three Test_Widths: width at most `STUB_DOTS`, centred to within one cell on wider paper, equal height at the three widths, every Part gives one Row, `size` 2 on every title line with `big` and at most `bigStubColumns` characters, reading text of the title unchanged, no empty Row for a missing `code`. **Property 12: A big stub keeps its size and its words. Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.7**
    - File: `kit/core/test/components/sizes.big.unit.test.ts`: `bigStubColumns(context)` equals `metrics(STUB_DOTS, font, 2).columns` for cell widths 8, 12 and 16, and is 16 at cell width 12; the source of `kit/core/src/components/stub.ts` and `sizes.ts` holds no `STUB_DOTS /` and no `Math.floor(STUB_DOTS`. **Validates: Requirements 6.3**
    - The existing `kit/core/test/components/stub.test.ts` runs `describeComponent(stub)` and must pass unchanged. It now also checks the new options, because the generated suite reads the definition
    - _Requirements: 6.1 to 6.7_

  - [ ] 8.2 Change the stub
    - `kit/core/src/components/sizes.ts`: `bigStubColumns`, worked out by `metrics` with a scale of 2, as in the design, and not by its own division
    - `kit/core/src/components/stub.ts`: the options as in the design, `wrapTitle`, the `big` build, the optional `code`, `textOf`
    - Run the whole of `kit/core/test/components/` and check that every existing test passes unchanged. If a test asserts the old title limit of 24, stop and say which test
    - Done only when the full test command, `pnpm test`, passes
    - _Requirements: 6.1 to 6.7, 8.1_

- [ ] 9. The to-do gallery (needs task 8)
  - [ ] 9.1 Write the tests
    - File: `kit/core/test/components/todo.golden.test.ts`: for `todo-58mm` and `todo-80mm`, render `todoDocument()` and call `checkGolden(name, bitmap, GALLERY_GOLDEN_DIR)`; the document holds three stubs, each followed by a `cut` of style `tear`; `layout`, `render`, `encode` and `roundTrip` succeed on `PROFILE_58MM`, `PROFILE_80MM` and a profile with `cutter` of `none`, with no cut command between stubs. **Property 13: To-do stubs and a tear between them work on any printer. Validates: Requirements 2.3, 7.1**
    - File: `kit/core/test/components/todo.script.test.ts`, in the manner of `gallery.script.test.ts`: run `pnpm gallery:todo` into a temporary folder, expect exit 0 and two PNGs of widths 384 and 576; with an unwritable folder, expect exit 1 and a message that starts `gallery:todo failed:`
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ] 9.2 Write the script
    - `kit/core/scripts/todo-document.ts`, `kit/core/scripts/render-todo-gallery.ts`, and the `gallery:todo` line in the root `package.json`
    - Run `UPDATE_GOLDEN=1 pnpm vitest run kit/core/test/components/todo.golden.test.ts` once, to write `todo-58mm.png` and `todo-80mm.png`. This is the only time `UPDATE_GOLDEN=1` is used in this spec. Open each PNG and check by eye: the text is large, every word is whole, a long title wraps inside the stub, the dashes are between stubs and not inside them. If a picture is wrong, fix the stub, never the check. Then run the golden test without `UPDATE_GOLDEN`
    - Check that `git status --short` shows none of the four existing gallery goldens changed
    - Done only when the full test command, `pnpm test`, passes
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 10. The screen printer tears off one stub (needs `browser-printing`)
  - [ ] 10.1 Write the tests
    - File: `kit/web/test/stubs.property.test.ts`: `stubAtRow` returns the index of the last mark at or above a row and null above the first; `removeRows` takes out exactly `[from, to)` and closes the gap, with the rows above unchanged
    - File: `kit/web/test/screen.stubs.property.test.ts`: random Cut_Marks and paper, a stopped Screen_Printer: after `tearOffAt(i)` the joined Tiles equal the paper without `[mark_i.row, mark_{i+1}.row)` (or to the end), the rows above are the same dots, `tearPoints()` has one fewer mark, the listeners were told once, `surface.trim` was called with the Tile count of the new height; a second call for the same stub, a call with a bad index, and a call while a `send` waits return false and change nothing; `tearOff()` still detaches what is left. **Property 10: A stub tears off where it is tapped. Validates: Requirements 5.3, 5.4, 5.5, 5.6, 5.7**
    - File: `kit/web/test/screen.marks.property.test.ts`: jobs stopped after a random number of Chunks: every mark in `tearPoints()` has a `row` at most `shownRows()`, and `shownRows()` is at most the rows of the consumed bytes; `open()` does not clear the marks; a job with Mid_Cuts is read by `paperFromBytes` at every stop point, with the Bitmap of the whole rows before it. **Property 11: A tear point shows only when the paper has fed to it. Validates: Requirements 5.2, 5.3, 5.9**
    - File: `kit/web/test/run-job.cuts.unit.test.ts`: `runJob` with a document that has a `partial` cut on a profile with `partialCut` true calls `onReady` with `cuts` equal to `cutMarks(page)`, sends bytes that hold one Mid_Cut, and ends in `done`; the same document on a profile with `partialCut` false: `layout` returns a `LayoutFailure` (field ending in `.style`), which is the first step of `runJob` to fail, before `render`, `encode`, `onReady` and `transport.open()`. `runJob` reports `drawFailed` to `step`, so the final Job_State is `{ kind: "failed", reason: "draw-failed" }` (error code `draw-failed`), no byte is sent and `transport.open()` is never called
    - File: `kit/web/test/profiles.partialcut.unit.test.ts`: `MUNBYN_ITPP047` and every other profile exported by `kit/web/src` have `partialCut` false after `validateDeviceProfile`. **Validates: Requirement 3.5**
    - File: `kit/web/test/screen.hiddentext.unit.test.ts`: after a stub is torn with `tearOffAt`, the hidden text copy of the Screen_Printer (as `browser-printing` built it) holds the same text as before the tear, including the words of the torn stub. **Validates: Requirement 5.9**
    - Test support change (not a test): `kit/web/test/memory-surface.ts` records and applies `trim`. Its behaviour for every call that existed before must not change
    - _Requirements: 3.5, 5.1 to 5.9, 8.2_

  - [ ] 10.2 Change the screen printer
    - `kit/web/src/stubs.ts` (new), `surface.ts`, `screen-printer.ts`, `run-job.ts`, `paper.ts`, `index.ts` as in the design
    - Run the whole of `kit/web/test/` and check that every existing test passes unchanged
    - Done only when the full test command, `pnpm test`, passes
    - _Requirements: 5.1 to 5.9, 8.1_

- [ ] 11. The Control and the demo (needs task 10 and task 9)
  - [ ] 11.1 Write the tests
    - File: `kit/web/test/vue.screen-printer.stubs.unit.test.ts`: render the `ScreenPrinter` Control to a string with two torn-off-able stubs and check that there are two buttons, `Tear off stub 1 of 2` and `Tear off stub 2 of 2`, and that the text never holds `null` or `undefined`; with no tear points there is no button
    - File: `kit/web/test/vue.screen-printer.tap.unit.test.ts`: with a recording fake printer, a tap on the paper at a dot row calls `stubAtRow(printer.tearPoints(), row)` and then `printer.tearOffAt(index)` with the index it returned, once, in that order; a tap above the first mark calls neither `tearOffAt` nor `onTearStub`. **Validates: Requirement 5.8**
    - File: `kit/web/test/demo.todo.unit.test.ts`: with a hand-made recording `document`, the demo script adds a button labelled `Print to-do stubs`
    - _Requirements: 5.8, 7.4_

  - [ ] 11.2 Write the Control change and the demo button
    - `kit/web/src/text.ts`: the button label as data. `kit/web/src/vue/ScreenPrinter.ts`: the tap handler and the buttons. `kit/web/demo/main.ts`: the second button
    - Done only when the full test command, `pnpm test`, passes
    - _Requirements: 5.8, 7.4_

- [ ] 12. Write the stage record
  - [ ] 12.1 Add the record
    - File: `records/<date>-stub-additions.md`, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, the task and commit table, what each property test caught, what surprised us. State only what was measured
    - Done only when the full test command, `pnpm test`, passes with the record in place
    - _Requirement: 9.4_

- [ ] 13. Final checkpoint - Ensure all tests pass
  - Check that these exist: `kit/core/src/raster/cut-marks.ts`, `kit/core/scripts/todo-document.ts`, `kit/core/test/components/golden/todo-58mm.png` and `todo-80mm.png`, `kit/web/src/stubs.ts`, and `records/` holds the record
  - Run `pnpm test` (this runs the source scan of task 1.1 over every new file), then `pnpm gallery:todo`, and check that `git status --short` does not list `kit/core/out/`
  - Check `git diff --stat master` for any existing file not named in `design.md`, "Files that change". If there is one, stop and say which
  - If any test fails, a command fails, or a file or export is missing, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task
- Each task names the requirements it covers, for traceability
- The only existing test file this spec edits is `kit/core/test/types.test.ts`: two type assertions (tasks 2.2 and 3.2) and one test rename, `cut has only a name` to `cut has only a name and a style` (task 3.2). The test support files `kit/core/test/raster/escpos-parse.ts` (task 5.1) and `kit/web/test/memory-surface.ts` (task 10.1) also change, and give the same output as before for every input that existed before
- `UPDATE_GOLDEN=1` is for task 9.2 only. Never set it to make a failing golden pass
- Never edit an approved requirement or the design to make a task easier. If a task cannot be done as written, stop and say why
- The Morning Paper is not built here and does not wait for this spec

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2"] },
    { "id": 6, "tasks": ["4"] },
    { "id": 7, "tasks": ["5.1"] },
    { "id": 8, "tasks": ["5.2"] },
    { "id": 9, "tasks": ["6"] },
    { "id": 10, "tasks": ["7.1"] },
    { "id": 11, "tasks": ["8.1", "10.1"] },
    { "id": 12, "tasks": ["8.2", "10.2"] },
    { "id": 13, "tasks": ["9.1"] },
    { "id": 14, "tasks": ["9.2"] },
    { "id": 15, "tasks": ["11.1"] },
    { "id": 16, "tasks": ["11.2"] },
    { "id": 17, "tasks": ["12.1"] },
    { "id": 18, "tasks": ["13"] }
  ]
}
```
