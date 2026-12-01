# Requirements Document

## Introduction

The Morning Paper prints each to-do as its own tear-off stub, at the foot of the paper. The to-do text must be big enough to read on a fridge door. The kit cannot do this as built. It has one text size, a `cut` part that is only a feed row, no way to say "tear here" or "cut partway", and a screen printer that can only tear off the whole slip.

This spec makes four changes to existing parts and adds no part:

1. A `size` option on `textLine`. Size 2 draws the body face at double size, about 6 mm tall. It is not a new font.
2. A `style` option on `cut`: `full` (today), `partial` or `tear`. `tear` prints the dashed Tear_Line and no command, on any printer. `partial` sends a partial cut, and only when the printer profile says it can.
3. A screen printer that tears off one stub at any tear line or partial cut, not only the whole slip.
4. The `stub` piece gets big wrapping text, and its `code` becomes optional. A to-do stub is a stub with big wrapping text.

Today a `cut` in the middle of a document is only a blank feed row. The one real cut command is written at the end of each receipt, by the ESC/POS encoder. So a partial cut in the middle of a page needs the encoder to know where the cuts are. This spec adds that, with a new byte sequence for a cut in the middle of a receipt, so that the decoder never confuses it with the cut that ends a receipt.

The Morning Paper must not depend on this spec. If this spec gets stuck, the to-dos fall back to what the kit has today (Requirement 9).

Conventions used in this document:

- A dot is one pixel of the print head. Sizes are in dots. Columns are always worked out from dots with `metrics` in `kit/core/src/layout/metrics.ts`.
- "Existing tests" means every test file in the repository when this spec starts, except the two type assertions named in Requirement 8.2.
- This spec is built only after `component-library` and `browser-printing` are merged. If `kit/core/src/components/stub.ts`, `kit/core/src/components/sizes.ts`, `kit/web/src/screen-printer.ts` or `kit/web/src/run-job.ts` is missing, the builder stops and reports which. No task is skipped.

## Glossary

- **Size**: The `size` option of `textLine`. 1 is today's text. 2 is the same face with every glyph dot drawn as 2 by 2 dots.
- **Cut_Style**: The `style` option of `cut`: `full`, `partial` or `tear`.
- **Tear_Line**: The dashed line of `tearLineBitmap` in `kit/core/src/raster/escpos-encode.ts`: `TEAR_LINE_ROWS` (8) rows tall, dashes 8 dots on and 8 dots off, ink on rows 3 and 4.
- **Tear_Row**: The Row that a `cut` of style `tear` lays out. It is `TEAR_ROW_DOTS` (8) dots tall and draws the Tear_Line across the Content_Width.
- **Cut_Row**: The Row of a `cut` of style `full` or `partial`. One feed Row, `cutterMm` tall, as today.
- **Partial_Cut_Flag**: `partialCut`, a boolean of the printer profile. True means the printer can make a partial cut.
- **Mid_Cut**: The command `GS V 66 0` (`1D 56 42 00`) that a partial cut in the middle of a receipt is sent as.
- **Cut_Mark**: `{ style: "tear" | "partial"; row: number }`. `row` is the dot row of the Bitmap where the paper below the mark begins: the `y` plus the `height` of the cut item.
- **Stub_Section**: The rows of the paper from one Cut_Mark down to the next Cut_Mark, or to the end of the paper when there is none.
- **Big_Stub**: A `stub` with `big` set to true.

## Requirements

### Requirement 1: Large text

**User Story:** As someone who reads a to-do from a fridge door, I want the text to be about 6 mm tall, so that I can read it from a step away.

#### Acceptance Criteria

1. THE SYSTEM SHALL let `textLine` take an optional `size` option, a whole number from 1 to 2, with a default of 1. WHEN `size` is any other value, THE SYSTEM SHALL make `validate` return an error at the path of the `size` option.
2. WHEN `size` is 2, THE SYSTEM SHALL draw each glyph dot of the existing body face as 2 by 2 dots. It SHALL NOT add a font. A size-2 cell is `2 * cellWidth` dots wide and `2 * lineHeight` dots tall, which is 6 mm on the 8 dots per mm profiles.
3. WHEN `size` is 2, THE SYSTEM SHALL count the columns of the line as `floor(Available_Width / (2 * cellWidth))`, worked out by `metrics` with a scale argument, and SHALL NOT work out that count in any other place.
4. WHEN `size` is 2, THE SYSTEM SHALL wrap the line by that column count with the same word, punctuation and Numeric_Value rules as for size 1.
5. THE SYSTEM SHALL lay out each line of a size-2 `textLine` as one Row `2 * lineHeight` tall. Its text Placed_Items SHALL have `scale: 2`, a width of `characters * 2 * cellWidth` and a height of `2 * lineHeight`.
6. THE SYSTEM SHALL draw a Placed_Item that has `scale` with the existing `scale` of `drawText`, and SHALL check that its text fits its box using the scaled cell width.
7. WHEN the text of a size-2 line is bold, THE SYSTEM SHALL apply the bold rule to the glyph first and then double the result, so that bold never fills in a letter at either size.
8. THE SYSTEM SHALL write a size-2 line into `Page.plainText` as its characters one after another from the first cell, so that words stay whole for a screen reader. The line SHALL still be `columns` wide.
9. WHEN `size` is 1 or absent, THE SYSTEM SHALL give Placed_Items with no `scale` key, so that a Page is the same as it was before this spec.

### Requirement 2: Cut styles

**User Story:** As someone who tears the paper by hand, I want a cut that prints only a dashed line, so that it works on a printer with no cutter.

#### Acceptance Criteria

1. THE SYSTEM SHALL let `cut` take an optional `style` option with the values `full`, `partial` and `tear`, and a default of `full`. THE SYSTEM SHALL keep `cut` free of `priority`, `variants` and `indent`, and SHALL reject any other key as it does today.
2. WHEN the style is `full` or absent, THE SYSTEM SHALL lay out the same Cut_Row, the same Placed_Item and the same bytes as before this spec. A full cut in the middle of a document remains a feed Row only. The cut command is still written at the end of each receipt.
3. WHEN the style is `tear`, THE SYSTEM SHALL lay out one Tear_Row across the Content_Width. Its Placed_Item SHALL have `kind: "cut"` and `cutStyle: "tear"`. The Tear_Row SHALL have `isCut` false and no feed after it.
4. WHEN a Tear_Row is drawn, THE SYSTEM SHALL draw the Tear_Line dashes, from the same dash length and rows as `tearLineBitmap`, across the item's width. It SHALL write no cut command for it.
5. WHEN the style is `partial`, THE SYSTEM SHALL lay out one Cut_Row, the same height as a full cut, with `cutStyle: "partial"` on its Placed_Item.
6. WHEN a `cut` of style `partial` is anywhere in a document, at any depth, including in a `group`, a list item or a Variant, and the printer profile's Partial_Cut_Flag is not true, THE SYSTEM SHALL make `layout` return `{ ok: false, field, message }` and no Page. The `field` SHALL be the dotted path of the cut's `style`, for example `parts.3.children.1.style`. The message SHALL say what happened and what to do, as in design.md.
7. THE SYSTEM SHALL NOT turn a `tear` or a `partial` into a full cut anywhere. In the bytes of any job, a `GS V 0` or `GS V 1` SHALL appear only at the end of a receipt, and the number of them SHALL equal the number of receipts that the profile's `cutter` cuts.
8. THE SYSTEM SHALL NOT remove a Part that holds a `cut` of any style when it reduces a document to a length budget. This is true today and SHALL stay true.

### Requirement 3: The printer profile says whether it can cut partway

**User Story:** As someone who owns one printer, I want a partial cut offered only if my printer can make one, so that a stub is never cut through by mistake.

#### Acceptance Criteria

1. THE SYSTEM SHALL let `PrinterProfile` take an optional `partialCut` boolean. `NormalizedProfile` SHALL always hold it, with a default of false.
2. WHEN `partialCut` is present and is not a boolean, THE SYSTEM SHALL make `validateProfile` fail with `field` set to `partialCut`.
3. WHEN a Device_Profile has `cutter` of `none` and `printer.partialCut` of true, THE SYSTEM SHALL make `validateDeviceProfile` fail with `field` set to `printer.partialCut`.
4. WHEN a Device_Profile has `cutter` of `partial` and no `printer.partialCut`, THE SYSTEM SHALL normalise `printer.partialCut` to true.
5. THE SYSTEM SHALL leave `PROFILE_58MM`, `PROFILE_80MM` and every profile in `kit/web` as they are, so that every existing profile stays valid and has a Partial_Cut_Flag of false. A profile for a real printer gets `partialCut: true` only after someone has seen that printer make a partial cut.

### Requirement 4: A partial cut in the middle of a receipt

**User Story:** As someone who prints a strip of stubs, I want each stub to hang by a tab, so that I can tear one off at a time.

#### Acceptance Criteria

1. THE SYSTEM SHALL let a Job take an optional `cuts` list: for each receipt, an ascending list of dot rows where a Mid_Cut goes. WHEN `cuts` is absent, THE SYSTEM SHALL encode, decode and round trip exactly as before.
2. THE SYSTEM SHALL provide `cutMarks(page)` in `kit/core/src/raster/cut-marks.ts`. It returns the Cut_Marks of a Page in ascending row order, one for each Placed_Item of kind `cut` whose `cutStyle` is `tear` or `partial`. It SHALL NOT return a mark for a full cut.
3. THE SYSTEM SHALL provide `partialCutRows(marks)`, which returns the `row` of every mark whose style is `partial`, so that a caller can fill `Job.cuts`.
4. WHEN the encoder meets a cut row that is below the first row and above the last row of the receipt, THE SYSTEM SHALL write the Bands down to that row, then the Mid_Cut, then go on. Each part SHALL respect the Band row limit. A cut row equal to the receipt's height SHALL be ignored, because the cut that ends the receipt follows it.
5. WHEN `cuts` holds a row that is not a whole number, is not in ascending order, is below 1 or is above the receipt's height, THE SYSTEM SHALL make `encode` return `invalid-cuts` with the receipt index, and no bytes.
6. WHEN `cuts` holds a mid-receipt row and the profile's Partial_Cut_Flag is not true, THE SYSTEM SHALL make `encode` return `partial-cut-not-supported` and no bytes.
7. THE SYSTEM SHALL make the decoder read a Mid_Cut as a mark inside the receipt and not as the end of it. The receipt SHALL go on after it. A `DecodedReceipt` SHALL have `partialCutRows` only when it has one or more, and the field SHALL hold the dot rows, in order. WHEN a Mid_Cut has no picture before it, or follows a feed, or its last byte is not 0, or the Partial_Cut_Flag is false, THE SYSTEM SHALL return `malformed-escpos` with the byte offset.
8. THE SYSTEM SHALL make `roundTrip` compare `partialCutRows` with the rows that went in. A receipt with no cuts SHALL have no `partialCutRows`. Any difference SHALL be a problem that names the receipt.
9. THE SYSTEM SHALL make the PNG driver ignore `cuts`.

### Requirement 5: The screen printer tears off one stub

**User Story:** As someone with no printer, I want to tap a to-do stub and tear it off the paper on screen, so that I can see how the real strip behaves.

#### Acceptance Criteria

1. THE SYSTEM SHALL let `runJob` fill `Job.cuts` from `partialCutRows(cutMarks(page))`, and report the Cut_Marks in `onReady` as `cuts`.
2. THE SYSTEM SHALL give the Screen_Printer a `setCutMarks(marks)` method. The marks SHALL stay until the next `setCutMarks`. `open()` SHALL NOT clear them.
3. THE SYSTEM SHALL give the Screen_Printer `tearPoints()`, which returns the Cut_Marks whose `row` is at most `shownRows()` and that have not been torn. A mark SHALL NOT appear before the paper has fed to it.
4. THE SYSTEM SHALL give the Screen_Printer `tearOffAt(index)`, where `index` counts `tearPoints()` from 0. It works only WHEN the paper has stopped, as `tearOff()` does, and WHEN `index` names a mark. It SHALL remove the Stub_Section that begins at that mark, tell the `onTear` listeners once, and return true. Otherwise it SHALL return false and change nothing.
5. WHEN a Stub_Section is removed, THE SYSTEM SHALL close the gap, leave every row above it as it was, and repaint the Tiles from the remaining rows through `paintTile`, and tell the Surface to drop any Tile that is no longer needed, through `trim`.
6. THE SYSTEM SHALL keep `tearOff()` for the whole slip. After one or more stubs are torn, `tearOff()` SHALL detach what is left.
7. THE SYSTEM SHALL provide `stubAtRow(marks, row)`, a pure function that returns the index of the last mark whose `row` is at most `row`, or null WHEN `row` is above the first mark.
8. THE SYSTEM SHALL make the `ScreenPrinter` Control send a tap on the paper to `stubAtRow`, using the geometry of `kit/web/src/geometry.ts` to turn the tap into a dot row, and call `tearOffAt` with the result.
9. THE SYSTEM SHALL draw the Tear_Line and the blank feed of a partial cut as part of the Bitmap, so that the screen shows tear lines without extra drawing. THE SYSTEM SHALL keep the hidden text copy for screen readers whole after a stub is torn.

### Requirement 6: The stub with big wrapping text

**User Story:** As someone who types a to-do, I want it printed large on a stub that wraps my words, so that a long to-do still fits.

#### Acceptance Criteria

1. THE SYSTEM SHALL let the `stub` piece take an optional `big` boolean, with a default of false. The option name SHALL NOT name a size (`component-library`, Requirement 3.1).
2. THE SYSTEM SHALL make the stub's `code` option optional. WHEN `code` is absent, THE SYSTEM SHALL leave out the code line and print no empty row in its place. WHEN `code` is given and `big` is absent, the stub SHALL give the same Rows as before this spec.
3. THE SYSTEM SHALL make the stub's `title` 1 to 60 characters, and SHALL break the title into lines itself at the stub's width. Without `big` the width is `stubColumns` size-1 cells. With `big` it is `bigStubColumns` size-2 cells, which is the column count that `metrics(STUB_DOTS, font, 2)` gives. `bigStubColumns` SHALL call `metrics` with a scale and SHALL NOT work out the count in any other place.
4. WHEN a title word is longer than a line, THE SYSTEM SHALL break the word at the line width. It SHALL NOT shorten it. Every character of the title SHALL reach the Page.
5. WHEN `big` is true, THE SYSTEM SHALL set the lines of the title as `textLine` Parts with `size` 2, centre a title of one line in the stub, and align a title of several lines to the left edge of the stub.
6. WHEN `big` is true, THE SYSTEM SHALL leave out the stub's own perforation rows, because the `cut` between stubs makes the line. The `code` and `note`, if given, are set at size 1.
7. THE SYSTEM SHALL keep the stub's `widerPaper` behaviour of `keeps-size`: no wider than `STUB_DOTS`, centred on wider paper, and the same height at every paper width. No line SHALL wrap in layout.

### Requirement 7: The to-do gallery and the demo

**User Story:** As Tony, I want to see the to-do stubs on a picture and on the screen printer, so that I can check them before the Morning Paper uses them.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `todoDocument()` in `kit/core/scripts/todo-document.ts`: a note line, then three Big_Stubs of different lengths, one with a title that needs three lines, each followed by a `cut` of style `tear`, in the order the Morning Paper uses (first to-do at the bottom).
2. THE SYSTEM SHALL provide `pnpm gallery:todo`, which writes `todo-58mm.png` and `todo-80mm.png` to `kit/core/out/gallery/`. On a failure it SHALL print `gallery:todo failed: <step>: <message>` and exit with 1.
3. THE SYSTEM SHALL commit golden images for the two pictures in `kit/core/test/components/golden/`, and SHALL NOT change the four existing gallery goldens.
4. THE SYSTEM SHALL add a second button to the demo page of `kit/web/demo/` that feeds `todoDocument()` out on the screen printer, where a tap on a stub tears it off.

### Requirement 8: What does not change

**User Story:** As the owner of a working kit, I want every existing test to pass, so that nothing I built breaks.

#### Acceptance Criteria

1. THE SYSTEM SHALL pass every existing test unchanged at runtime. A document with no `size` and no `style` SHALL give the same Page, the same Bitmap and the same bytes as before, and the committed golden images SHALL still match.
2. THE SYSTEM SHALL change two type assertions in `kit/core/test/types.test.ts`, because a part with a new option cannot satisfy them: `keyof TextLinePart` gains `"size"`, and `CutPart` is `{ name: "cut"; style?: "full" | "partial" | "tear" }`. The test `cut has only a name` SHALL be renamed `cut has only a name and a style`, because its check is widened. Each assertion SHALL keep every other check it has, including that `CutPart` has no `priority`, `variants` or `indent`. THE SYSTEM SHALL also change two test support files, which are not tests: `kit/core/test/raster/escpos-parse.ts` (its `cut` branch reads the four-byte Mid_Cut) and `kit/web/test/memory-surface.ts` (it records and applies `trim`). Each SHALL give the same output as before for every input that existed before this spec.
3. THE SYSTEM SHALL add no part. `standardPartDefinitions` SHALL still hold the same ten parts, and `COMPONENTS` the same ten pieces.
4. THE SYSTEM SHALL add no dependency, no network call and no use of the clock or random numbers.
5. WHEN a task cannot be done without changing any other existing test, THE SYSTEM SHALL stop and say which test and why.

### Requirement 9: The Morning Paper does not depend on this spec

**User Story:** As Tony on Thursday night, I want the paper to print even if this spec is not finished, so that a hold-up here cannot stop the app.

#### Acceptance Criteria

1. THE SYSTEM SHALL NOT be a prerequisite of any task of the Morning Paper before its slice 1. The Morning Paper's own spec SHALL say how it uses the additions when they are built.
2. WHEN this spec is not built, THE Morning Paper SHALL print each to-do as one `stub` with normal bold text, with a dashed line made of characters between stubs, and with no `cut` between them. THE Morning Paper's morning record SHALL say that this fallback was used.
3. THE SYSTEM SHALL build in this order: `component-library`, `browser-printing`, this spec, then the Morning Paper. WHEN a file that a task changes is missing because `component-library` or `browser-printing` is not merged, THE builder SHALL stop and report which file. No task SHALL be skipped.
4. THE SYSTEM SHALL end with a record in `records/` that says what was built, with the test counts.

### Roadmap traceability

| Roadmap answer (stage 3b and stage 8) | Requirement |
| --- | --- |
| Large text: the body font at double size, about 6 mm, no new font | 1.2, 1.3, 1.5 |
| Big text wraps | 1.4, 6.3, 6.4 |
| `cut` style "tear": the dashed line only, any printer | 2.3, 2.4 |
| `cut` style "partial", offered only when the profile says the printer can | 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 4.6 |
| A full cut is never used between stubs | 2.7 |
| Partial cut: each stub hangs by a tab | 4.1 to 4.8 |
| Tear at any tear line on screen, tap a stub to tear it off | 5.3, 5.4, 5.5, 5.7, 5.8 |
| The screen printer shows the tear lines | 5.9 |
| Stubs with big wrapping text; the to-do is a stub | 6.1 to 6.7 |
| Changes existing parts and adds none | 8.3 |
| Keep it cheap | 1.2, 8.4 |
| The paper must not depend on it; the fallback; the morning record says so | 9.1, 9.2 |
| Built after browser printing and before the Morning Paper | 9.3 |
| To-do stubs in the gallery and on the screen printer | 7.1 to 7.4 |
| Use the existing stub piece and `cut` part | 6.2, 6.7, 8.3 |
