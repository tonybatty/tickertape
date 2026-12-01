# Design Document

## Overview

Four small changes, no new part. Each is an optional option or an optional field, so a document that does not use them gives the same Page, the same dots and the same bytes as today.

| Change | Where | Built files that change |
| --- | --- | --- |
| `textLine.size` of 1 or 2 | `kit/core` layout and render | see "Files that change" |
| `cut.style` of `full`, `partial`, `tear` and `partialCut` in the profile | `kit/core` layout, profile, raster | see below |
| Mid-receipt partial cut in the bytes, and `cutMarks` | `kit/core/src/raster` | see below |
| Tear off one stub on the screen printer | `kit/web` | see below |
| `stub` with `big` and an optional `code` | `kit/core/src/components` | `stub.ts`, `sizes.ts` |

```
document --expand(stub)--> parts --layout--> Page --cutMarks--> Cut_Marks
                                               |                   |
                                             render              partialCutRows
                                               |                   |
                                            Bitmap --- Job { receipts, cuts } --encode--> bytes
                                                                                            |
                                           Screen_Printer <-- send(chunk) -- runJob --------+
                                             decode(consumed bytes) + setCutMarks(marks)
                                             tearPoints() / tearOffAt(i) / stubAtRow()
```

### Build order

This spec is built only after `component-library` and `browser-printing` are merged. If a file it changes (`kit/core/src/components/stub.ts`, `sizes.ts`, `kit/web/src/screen-printer.ts`, `run-job.ts`) is missing, the builder stops and reports which one. No part of this spec is skipped.

### The Morning Paper does not depend on this

Nothing in the kit, the apps or the Morning Paper's slice 1 imports anything this spec adds. If this spec is not finished, the Morning Paper prints each to-do as one `stub` with normal bold text, a line of characters between stubs, and no `cut`. This spec's final record says what was built.

## Research

These facts come from reading the built code. Each shapes the design.

1. **A mid-page `cut` is only blank paper.** `layoutCut` in `kit/core/src/layout/cut.ts` makes one feed Row of `cutterMm`. `render` does nothing for kind `cut` (`kit/core/src/raster/render.ts`). The only cut command is written by `encodeEscpos` after the last Band of each receipt (`GS V 0` or `GS V 1`, by `profile.cutter`). A `partial` cut in the middle of a page therefore cannot be made from the Bitmap alone. The encoder has to be told the row.
2. **A Job is Bitmaps only.** `Job` in `kit/core/src/raster/driver.ts` is `{ receipts: Bitmap[] }`. Nothing turns a Page into a Job in `kit/core`. The caller does it (`runJob` in `kit/web`, the scripts). So the cut rows travel in a new optional `Job.cuts`.
3. **The decoder ends a receipt at every `GS V 0` and `GS V 1`.** `decodeEscpos` calls `finish("cut")` for both. A job of two receipts with `cutter: "partial"` is `Band, GS V 1, Band, GS V 1`. A mid-page partial cut written as `GS V 1` could not be told apart from the end of a receipt. The ESC/POS function B form `GS V 66 n` (partial cut after feeding to the cut position, plus `n` units) is a different byte sequence the decoder does not know yet. It is used for the mid-page cut. Four bytes: `1D 56 42 00`.
4. **The Tear_Line exists.** `tearLineBitmap(width)` and `TEAR_LINE_ROWS` (8) in `escpos-encode.ts` draw the dashes the encoder prints for a printer with no cutter. A `tear` cut reuses that picture in the middle of a page. `layout` must not import from `raster`, so `kit/core/src/layout/cut.ts` holds its own `TEAR_ROW_DOTS = 8` and a test checks it equals `TEAR_LINE_ROWS`.
5. **`drawText` already scales.** `TextStyle.scale` in `kit/core/src/raster/text.ts` draws each glyph dot as `scale` by `scale` dots, after the bold rule. `render` always passes `PLAIN` (scale 1). So size 2 needs no new drawing code, only a `scale` on the Placed_Item and the width check that uses it.
6. **Columns come from `metrics`.** `metrics(availableWidth, font)` in `kit/core/src/layout/metrics.ts` is the one place that turns dots into a column count. It gets an optional third argument `scale`.
7. **A Styled_Run is exactly `{ text, bold }`** (`kit/core/src/types.ts`, Requirement 15.1 of receipt-document, which this spec does not touch). So size cannot be a run option. It is an option of the `textLine` Part, like `indent`.
8. **Types are computed from the definitions.** `CutPart` and `TextLinePart` come from `parts/cut.ts` and `parts/textLine.ts`. Two assertions in `kit/core/test/types.test.ts` list their keys exactly (`keyof TextLinePart` and `CutPart` equal to `{ name: "cut" }`). `pnpm test` runs `tsc` over tests, so these two assertions fail the build after a new option. They are the only existing tests that cannot pass unchanged. The test `cut has only a name` is renamed `cut has only a name and a style`, because its check is widened. Requirement 8.2 names them.
9. **The screen printer holds bytes, not the Page.** `createScreenPrinter` (browser-printing design) decodes the consumed bytes to find the rows. The tear points come from the Page, not from the bytes, because a `tear` is only ink. `runJob` has the Page and hands the marks over. A Cut_Mark is shown only once its row has fed, so the paper still never runs ahead of the bytes.
10. **`paperFromBytes` walks commands by hand** and knows `GS V` as three bytes. It must learn the four-byte Mid_Cut, or it fails with `malformed-escpos` on a job that has one.
11. **Overflow cuts text.** `shapeText` gives a Numeric_Value that is too wide the Overflow_Cut (`…`, characters lost, `truncated` note). The stub breaks its own lines, so a long number in a to-do is split, not cut.
12. **Component rules.** `component-library` Requirement 3.1 says no option names a size. So the stub's option is `big`, not `size`. A stub keeps 384 dots wide on wider paper (`STUB_DOTS`), and each text line must fit, because a `textLine` wraps at the right paper edge, never at the stub's edge. So the stub breaks its title into lines itself.
13. **The generated suite makes options from the definition alone.** `describeComponent(stub)` makes any title from 1 to the limit, with or without `big` and `code`. The stub must therefore accept any such text without throwing and without losing a word.

## Components and Interfaces

### Large text (Requirement 1)

`kit/core/src/parts/textLine.ts` gets one option:

```ts
{ name: "size", kind: { kind: "number", min: 1, max: 2, integer: true }, required: false, default: 1,
  description: "Text size. 1 is normal. 2 is the same face at double size, about 6 mm tall." }
```

`TextLinePart` then has `size?: number`. The schema, the JSON schema and the builder follow from the definition.

`kit/core/src/layout/metrics.ts`:

```ts
export function metrics(availableWidth: number, font: Font, scale = 1): Metrics; // columns = floor(width / (font.cellWidth * scale))
```

`kit/core/src/layout/parts.ts`, `layoutTextLine`: read `size ?? 1`; `applyIndent` as before (indent stays in size-1 cells); then `scaled = metrics(inner.availableWidth, font, size)`; `shapeText(text, scaled.columns, ...)`; `lineToRow(line, x, ctx, size)`.

`kit/core/src/layout/rows.ts`, `lineToRow(line, x, ctx, scale = 1)`: row height `lineHeight * scale`; each item `x + start * cellWidth * scale`, `width: chars * cellWidth * scale`, `height: lineHeight * scale`, and `scale` only when it is above 1.

`kit/core/src/layout/types.ts`, `PlacedItem` gets `scale?: number` ("For kind text. Absent means 1.") and `cutStyle?: "partial" | "tear"` ("For kind cut. Absent means full.").

`kit/core/src/layout/page.ts`, `plainLine`: for an item with `scale` above 1 the characters are written one after another from the item's first cell (`floor(x / cellWidth)`), exactly as for size 1. The line stays `columns` wide.

`kit/core/src/raster/render.ts`, text case: `scale = item.scale ?? 1`; `needed = characters * cellWidth * scale`; call `drawText(bitmap, face, x, y, text, { ...PLAIN, bold, scale })`. Bold at scale: `glyphInk` applies the bold rule on the glyph, then each ink dot is doubled, so the rule "bold never fills in a letter" holds at both sizes.

Size 2 is 48 dots tall on the body face, which is 6 mm at 8 dots per mm. A body-face line of 12 by 24 dots has 32 columns at 384 dots and 48 at 576. At size 2 these are 16 and 24.

### Cut styles (Requirements 2 and 3)

`kit/core/src/parts/cut.ts` gets `options: [{ name: "style", kind: { kind: "enum", values: ["full", "partial", "tear"] }, required: false, default: "full", description: "full, partial or tear. ..." }]`. It stays `allowsPriorityAndVariants: false`.

`kit/core/src/layout/cut.ts`:

```ts
export const TEAR_ROW_DOTS = 8;
export function layoutCut(profile: NormalizedProfile, style: "full" | "partial" | "tear" = "full"): Row;
```

- `full`: exactly today's Row and item (no `cutStyle` key).
- `partial`: today's Row, with `cutStyle: "partial"` on the item.
- `tear`: `{ height: 8, isCut: false, items: [{ kind: "cut", cutStyle: "tear", x: 0, y: 0, width: contentWidth, height: 8 }] }`.

`layoutCutPart` in `parts.ts` passes `(part as CutPart).style`. `assemblePage` is unchanged: a Tear_Row is not a Cut_Row, so a document that ends in a tear still gets the trailing `cutterMm` feed, as any document that does not end in a cut does.

`kit/core/src/raster/render.ts`, case `cut`: when `item.cutStyle === "tear"`, `blit(bitmap, tearLineBitmap(item.width), x, y)`. Other cuts draw nothing, as today. The existing bounds check covers the item.

`kit/core/src/layout/types.ts`: `PrinterProfile.partialCut?: boolean`; `NormalizedProfile` gets `partialCut: boolean` (added to the `Required<Pick<...>>` list). `kit/core/src/layout/profile.ts`: the check runs after `qrModuleDots`: `partialCut` must be a boolean when present, else `fail("partialCut", "partialCut must be true or false.")`; the default is false.

`kit/core/src/raster/profile.ts`, `validateDeviceProfile`: after the `cutter` check, `printer.partialCut === true && cutter === "none"` fails with field `printer.partialCut` and the message `The printer has no cutter, so it cannot make a partial cut. Set cutter to "partial" or "full", or remove partialCut.` `cutter: "partial"` with `printer.partialCut` undefined normalises to true: the normalised `printer` is `{ ...printer.profile, partialCut: true }`.

`kit/core/src/layout/check-parts.ts`: `checkParts(document, profile?)`. The second argument is optional so the existing tests still call it with one. When it is given and `profile.partialCut` is false, the walk also looks at each part named `cut` whose `style` is `partial`, and returns the first one in document order:

```
field:   parts.3.children.1.style
message: The cut at parts.3.children.1 asks for a partial cut, but this printer profile does not say it can make one. Use style "tear", or set partialCut to true for a printer that can.
```

`kit/core/src/layout/layout.ts`: `checkParts(document, normal)`, after `validateProfile`. A failure returns before any layout.

### Cut marks and the Mid_Cut (Requirement 4)

New file `kit/core/src/raster/cut-marks.ts`:

```ts
export interface CutMark { style: "tear" | "partial"; row: number }
export function cutMarks(page: Page): CutMark[];            // ascending row, row = item.y + item.height
export function partialCutRows(marks: readonly CutMark[]): number[];
```

A Page's `placedItems` are in row order, and the Bitmap's rows are the Page's `y` values, so `row` is a Bitmap row. `kit/core/src/raster/index.ts` exports both and the type. `kit/core/src/index.ts` already re-exports `raster/index.js`.

`kit/core/src/raster/driver.ts`:

```ts
export interface Job { receipts: readonly Bitmap[]; cuts?: readonly (readonly number[])[] }
export interface DecodedReceipt { ...; partialCutRows?: readonly number[] }
```

`checkJob` checks `cuts` when present: an array of the same length as `receipts`, each a list of whole numbers, ascending, from 1 to that receipt's height. Else `fail("invalid-cuts", "Receipt 2: the cut rows must be whole numbers in ascending order, from 1 to the height of the receipt (1200).", { receiptIndex })`.

`kit/core/src/raster/error.ts`: two new codes, `invalid-cuts` and `partial-cut-not-supported`.

`kit/core/src/raster/escpos-encode.ts`:

```ts
export const MID_CUT: readonly number[] = [GS, 0x56, 0x42, 0x00]; // GS V 66 0: partial cut, mid receipt
```

For each receipt, with rows `cuts[i]` below its height: if there are any and `!profile.printer.partialCut`, fail `partial-cut-not-supported` with the receipt index (before any byte is built). Then write Bands for each segment between cut rows, each segment cut into Bands of at most `bandRowsFor(profile)` rows, and `MID_CUT` between segments. The end of the receipt is unchanged.

`kit/core/src/raster/escpos-decode.ts`: a new branch before the unknown-command error: `1D 56 42 n`. It needs `rows.length > 0` and not `feeding`, `n === 0`, and `profile.printer.partialCut`; else `malformed(at, ...)`. It records the rows decoded so far, in dots (`sum of data lengths / headBytes`), in a list for this receipt and moves on four bytes. `finish` adds `partialCutRows` to the receipt only when the list is not empty, then clears it.

`kit/core/src/raster/round-trip.ts`: expected rows are `job.cuts?.[i]` less any row equal to the height; `got.partialCutRows ?? []` must equal them. Else `{ ok: false, problem: "receipt 1 had partial cuts at 400, 800 but decoded 400.", receiptIndex }`.

`kit/core/test/raster/escpos-parse.ts` (a test helper, not a test): the `cut` branch reads four bytes and reports `mode: 0x42` when `b2` is `0x42`. It reads three bytes for every other mode, as now.

**Why `GS V 66 0` and one extra feed.** Function B feeds the paper to the cutting position, and then cuts. The cut Row of a partial cut already holds `cutterMm` of blank paper, so on a printer that feeds to the cut position the paper may move one cutter distance more than strictly needed. It is a small waste and not a fault. The first real print on the MUNBYN measures it. The bytes are one constant (`MID_CUT`), so changing them touches one line.

### The screen printer (Requirement 5)

These are changes to the files of `browser-printing`, which must be built first.

`kit/web/src/stubs.ts` (new):

```ts
export function stubAtRow(marks: readonly CutMark[], row: number): number | null;
export function removeRows(bitmap: Bitmap, from: number, to: number): Bitmap; // rows [from, to) go, the rest close up
```

`kit/web/src/surface.ts`: `Surface` gets `trim(tiles: number): void`, which drops the Tiles from index `tiles` on.

`kit/web/src/screen-printer.ts`: `ScreenPrinter` gets

```ts
setCutMarks(marks: readonly CutMark[]): void;
tearPoints(): readonly CutMark[];       // marks with row <= shownRows(), not yet torn, in order
tearOffAt(index: number): boolean;
```

The printer keeps the decoded `paper` Bitmap and a list of removed ranges in original rows. `tearOffAt(i)`: false unless the paper has stopped (the same test as `tearOff()`) and `i` names a mark of `tearPoints()`. The Stub_Section is `[mark.row, next mark.row)` or `[mark.row, paper height)` for the last. The removed range is added, the visible Bitmap is the paper with every removed range taken out (`removeRows`, applied from the last range to the first so earlier rows keep their numbers), every Tile is repainted with `paintTile`, `surface.trim(tileCount(visible.height))` is called, the `onTear` listeners are told once, and the call returns true. Marks whose row falls in a removed range are gone from `tearPoints()`. `shownRows()` falls by the removed height.

`setCutMarks` does not clear on `open()`. The marks are replaced by the next call, and `runJob` calls it through `onReady` before the printer opens.

`kit/web/src/run-job.ts`: after `layout`, `const marks = cutMarks(page)`, and `encode({ receipts: [bitmap], cuts: [partialCutRows(marks)] })`. `onReady` gets `cuts: marks`. `kit/web/src/paper.ts`, `paperFromBytes`: the walker learns `1D 56 42 n` as four bytes, and keeps the end of the command when it lies wholly inside `consumed`. The profile copy it decodes with keeps `partialCut`, so a Mid_Cut is read, not refused.

`kit/web/test/memory-surface.ts`: records `trim` and applies it.

`kit/web/src/vue/ScreenPrinter.ts`: a click handler turns the tap into a dot row with `paperGeometry` and the tile offsets, calls `stubAtRow(printer.tearPoints(), row)` and then `tearOffAt`. The Control takes `onTearStub`. Keyboard use: each torn-off-able stub has a button with the label `Tear off stub 2 of 3`, in the hidden text copy's neighbour, so a screen reader user can do it too. The label text is data in `kit/web/src/text.ts`.

`kit/web/src/index.ts` exports `stubAtRow` and `removeRows`.

### The stub (Requirement 6)

`kit/core/src/components/stub.ts`, on top of the component-library definition:

| Option | Before | Now |
| --- | --- | --- |
| `title` | required, 1 to 24 | required, 1 to 60 |
| `code` | required, 1 to 24 | optional, 1 to 24 |
| `note` | optional, 1 to 30 | unchanged |
| `big` | none | optional boolean, default false |

`kit/core/src/components/sizes.ts` gets `bigStubColumns(c) = metrics(STUB_DOTS, { characters: new Set(), cellWidth: c.cellWidth, lineHeight: c.lineHeight }, 2).columns`, which is 16 on the body face. `ComponentContext` has no `Font`, and `metrics` reads only `cellWidth` from it, so the stub builds that small value. The stub never divides `STUB_DOTS` itself. `stubColumns` stays.

`build` works as before, with these changes. Let `o = floor((columns - s) / 2)` and `s = stubColumns`.

1. **Title lines.** `wrapTitle(text, width)` in `stub.ts` (not exported) breaks the text at spaces into lines of at most `width` code points. A word longer than `width` is cut at `width`, and the rest goes on the next line. It drops nothing but the spaces at the breaks. It breaks on the same line-break characters as `resolveChars`, by splitting on them first. `width` is `stubColumns` without `big`, `bigStubColumns` with it.
2. **Without `big`.** Each title line is a `textLine` with `indent: o + centreIndent(cells, s)`, as today. A title of one line, at most 24 characters, gives the same Parts as before. The perforation rows, the `code` line and the `note` line are as before. Without a `code`, the code line is left out.
3. **With `big`.** Each title line is a `textLine` with `size: 2`. A title of one line has `indent: o + floor((s - 2 * len) / 2)`. A title of several lines has `indent: o`. The perforation rows are left out. The `code` and `note` lines follow, at size 1, as before, if given.
4. Every line has at most `width` characters, so its width is at most `STUB_DOTS` and the layout never wraps it. A line of `n` size-2 characters at indent `i` needs `n * 24` dots and finds `contentWidth - i * 12` dots free. With `i` at most `o + (s - 2n) / 2` this holds for every `n` up to 16 (the working is in the property test).

`textOf(options)` lists the title, then the code if given, then the note if given. The `sample` is unchanged.

Without a `code`, the skin and the `skinFields` are unchanged. The gallery of component-library is unchanged, so its four golden pictures are untouched.

### The to-do gallery (Requirement 7)

New files: `kit/core/scripts/todo-document.ts` (`todoDocument(): ReceiptDocument`, built with `expand` and `componentParts`, and `contextFor`, as `gallery-document.ts` does), `kit/core/scripts/render-todo-gallery.ts` (in the shape of `render-gallery.ts`), `kit/core/test/components/todo.golden.test.ts`, and two goldens, `todo-58mm.png` and `todo-80mm.png`, in `kit/core/test/components/golden/`. The root `package.json` gets `"gallery:todo": "node --import ./kit/core/scripts/register.mjs kit/core/scripts/render-todo-gallery.ts"`.

The document is a note line, then stubs with the titles `Phone the dentist`, `Post Anna's parcel before the shop shuts at five`, `Milk` and a `cut` of style `tear` after each. The first to-do of the list is last on the paper.

`kit/web/demo/main.ts` gets a second button, `Print to-do stubs`, which prints `todoDocument()` in the way the demo already reaches its sample document.

## Data Models

```ts
type CutStyle = "full" | "partial" | "tear";
interface CutMark { style: "tear" | "partial"; row: number }
interface Job { receipts: readonly Bitmap[]; cuts?: readonly (readonly number[])[] }
interface DecodedReceipt { bitmap: Bitmap; ended: "cut" | "feed" | "end"; feedDots: number; partialCutRows?: readonly number[] }
```

## Files that change

Built files, changed in place:

- `kit/core/src/parts/textLine.ts`, `kit/core/src/parts/cut.ts`
- `kit/core/src/layout/types.ts`, `profile.ts`, `metrics.ts`, `rows.ts`, `parts.ts`, `cut.ts`, `check-parts.ts`, `layout.ts`, `page.ts`
- `kit/core/src/raster/render.ts`, `profile.ts`, `driver.ts`, `error.ts`, `escpos-encode.ts`, `escpos-decode.ts`, `round-trip.ts`, `index.ts`
- `kit/core/test/types.test.ts` (the two assertions and the one rename of Requirement 8.2), `kit/core/test/raster/escpos-parse.ts` (test support)
- `kit/core/src/components/stub.ts`, `kit/core/src/components/sizes.ts` (after `component-library`)
- `kit/web/src/surface.ts`, `screen-printer.ts`, `run-job.ts`, `paper.ts`, `index.ts`, `text.ts`, `kit/web/src/vue/ScreenPrinter.ts`, `kit/web/test/memory-surface.ts` (test support), `kit/web/demo/main.ts` (after `browser-printing`)
- `package.json` at the root (one script)

Added during the build, each needed to keep the build or an earlier test whole:

- `kit/core/test/support/arbitraries.ts` (test support): generates `textLine.size` and `cut.style` only at their defaults, so the older property tests keep their meaning.
- `kit/web/src/dom/canvas-surface.ts`: `Surface` has a new required `trim`, so the canvas Surface needs one.
- `kit/web/src/vue/use-printing.ts`: the only caller of `runJob` that holds the Screen_Printer, so it passes the cut marks on and gives the Control its stubs.
- `kit/web/src/vue/index.ts`: exports the new Control types.
- `kit/web/demo/demo.ts`: holds the demo's flow, so the to-do button is added here. The design's `kit/web/demo/main.ts` only calls it.

New files: `kit/core/src/raster/cut-marks.ts`, `kit/web/src/stubs.ts`, `kit/core/scripts/todo-document.ts`, `kit/core/scripts/render-todo-gallery.ts`, the new tests, two goldens, and the record.

No other built file changes. The standard parts, `expand.ts`, the registry, the budget, the PNG driver and the four gallery goldens stay as they are.

## Correctness Properties

### Property 1: A size-2 line wraps by its own columns and loses nothing

For random texts, `size` of 1 or 2, indents and Test_Widths (384, 512, 576), every Row of a size-2 `textLine` is `2 * lineHeight` tall, has at most `floor((contentWidth - indent * cellWidth) / (2 * cellWidth))` characters, and each item's `width` equals `characters * 2 * cellWidth` and lies inside the Content_Width. The reading text of the size-2 Page equals the reading text of the same text at size 1.

**Validates: Requirements 1.3, 1.4, 1.5**

### Property 2: Absent options change nothing

For random documents from the existing arbitraries, with `size: 1` and `style: "full"` written out on every `textLine` and `cut`, `layout` gives a Page equal to the Page of the same document without them. A Page of a document without them has no item with a `scale` or a `cutStyle` key, and `encode` gives byte for byte the same bytes with `cuts: [[]]` as with `cuts` absent.

**Validates: Requirements 1.9, 2.2, 4.1, 8.1**

### Property 3: Size 2 is the doubled dots of size 1

For random single-line texts that fit at size 2, the Bitmap region of the size-2 line equals the size-1 region drawn through the existing bold rule and then doubled in both directions, dot for dot, for bold and plain text.

**Validates: Requirements 1.2, 1.6, 1.7**

### Property 4: A tear prints only its dashes

For random documents with `tear` cuts at random depths, each Tear_Row is 8 dots tall, `isCut` is false, and the Bitmap region of the item equals `tearLineBitmap(item.width)`. The bytes of a job contain no cut or Mid_Cut command for it, on a profile with `cutter` of `none`, `full` and `partial`, and the Page is `TEAR_ROW_DOTS` taller per tear and no more.

**Validates: Requirements 2.3, 2.4, 2.7**

### Property 5: A partial cut is refused unless the profile allows it

For random documents with one or more `partial` cuts at random depths, including inside Variants, `layout` with `partialCut` false or absent returns `ok: false` and a `field` that is the dotted path of the first one in document order, ending in `.style`. With `partialCut` true it returns a Page, and each such cut is one Cut_Row with `cutStyle: "partial"`. A document with only `full` and `tear` cuts is never refused.

**Validates: Requirements 2.5, 2.6, 3.1**

### Property 6: A full cut is never used where tear or partial was asked

For random documents with a mix of the three styles (`full`, `partial`, `tear`), laid out, rendered and encoded on profiles with `cutter` of `full` and `partial` and `partialCut` true, parse the bytes with the test parser: the commands `GS V 0` or `GS V 1` appear exactly once, at the end of the receipt. The number of Mid_Cuts equals the number of `partial` cuts that have rows below them. For random documents of `full` and `tear` cuts on a profile with `cutter` of `none` (which cannot have `partialCut`, Requirement 3.3), the bytes hold no `GS V` command at all.

**Validates: Requirements 2.7, 4.4**

### Property 7: Partial cuts survive the round trip

For random Jobs of 1 to 3 receipts, with random ascending cut rows, `roundTrip` is ok for the ESC/POS driver on profiles with `cutter` of `full` and `partial`. The decoded receipts have the same Bitmaps, the same `ended`, and `partialCutRows` equal to the rows that went in, less any row equal to the receipt's height (Requirement 4.4 ignores it). A Job with no rows, or only such rows, decodes with no `partialCutRows` key.

**Validates: Requirements 4.1, 4.4, 4.7, 4.8**

### Property 8: A bad cut is an error and never bytes

For random Jobs with a cut row that is below 1, above the height, repeated, out of order or not whole, `encode` returns `invalid-cuts` with the receipt index and no bytes. With a valid row and `partialCut` false it returns `partial-cut-not-supported`. For random byte strings that hold a Mid_Cut before any picture, after a feed, with a last byte other than 0, or on a profile with `partialCut` false, `decode` returns `malformed-escpos` with an offset, and never throws.

**Validates: Requirements 4.5, 4.6, 4.7**

### Property 9: The cut marks are the cuts

For random documents, `cutMarks(page)` has one mark for each `cut` of style `tear` or `partial`, none for a full cut, in ascending row order, and each `row` is the `y` plus the `height` of the item. `partialCutRows` is those of style `partial`. The rows of the decoded `partialCutRows` after an encode and decode equal `partialCutRows(cutMarks(page))` less any that equals the Bitmap height.

**Validates: Requirements 4.2, 4.3, 5.1**

### Property 10: A stub tears off where it is tapped

For random Cut_Marks, random paper and a random tap row, `stubAtRow` returns the index of the last mark at or above the row, or null above the first. After `tearOffAt(i)` on a stopped Screen_Printer, the joined Tiles equal the paper with exactly the rows `[mark_i.row, mark_{i+1}.row)` (or to the end) removed, the rows above are the same dots, `tearPoints()` has one fewer mark, the listeners were told once, and `surface.trim` was called with the Tile count of the new height. A second call for the same stub, or a call while a `send` waits, returns false and changes nothing.

**Validates: Requirements 5.3, 5.4, 5.5, 5.7**

### Property 11: A tear point shows only when the paper has fed to it

For random jobs stopped after a random number of Chunks, every mark of `tearPoints()` has a `row` at most `shownRows()`, and `shownRows()` is at most the rows of the consumed bytes. The Mid_Cut bytes do not stop `paperFromBytes` from reading the rows around them.

**Validates: Requirements 5.2, 5.3, 5.9**

### Property 12: A big stub keeps its size and its words

For random titles of 1 to 60 characters (with long words, digits and spaces), random `code` and `note` or none, `big` on and off, and the three Test_Widths: the stub is at most `STUB_DOTS` wide, is centred to within one cell on wider paper, has the same height at all three widths, and no `textLine` wraps in layout (every Part gives one Row). With `big`, every title line has `size: 2` and at most `bigStubColumns` characters. The reading text of the title is the title without its spaces and line breaks. With `code` absent there is no empty Row. With `code` given and `big` absent, a title of 24 characters or fewer gives the same Parts as the component-library stub.

**Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.7**

### Property 13: To-do stubs and a tear between them work on any printer

For the to-do document on `PROFILE_58MM`, `PROFILE_80MM` and a profile with `cutter` of `none`, `layout`, `render`, `encode` and `roundTrip` all succeed with no `partialCut`, with no cut command between stubs.

**Validates: Requirements 2.3, 7.1**

## Unit and golden tests

- **Types**: the two widened assertions compile, the test is named `cut has only a name and a style`, and `CutPart` still has no `priority`, `variants` or `indent`. **Validates: Requirement 8.2.**
- **Test support**: the parse helper reads a Mid_Cut as four bytes and gives the same output as before for every job without one, and `memory-surface` records and applies `trim`. **Validates: Requirement 8.2.**
- **Sizes**: a size-2 line of `Hello` is 48 dots tall and 120 dots wide at 384 dots, and holds 16 characters a line at 384 and 24 at 576. **Validates: Requirements 1.2, 1.3.**
- **Constants**: `TEAR_ROW_DOTS` equals `TEAR_LINE_ROWS`. **Validates: Requirement 2.3.**
- **Profile**: `partialCut: "yes"` fails with field `partialCut`; `cutter: "none"` with `partialCut: true` fails with `printer.partialCut`; `cutter: "partial"` normalises to true; the two presets and `MUNBYN_ITPP047` have it false. **Validates: Requirement 3.**
- **Refusal message**: the full message of a partial cut at `parts.3.children.1.style`. **Validates: Requirement 2.6.**
- **Mid_Cut bytes**: a one-receipt job with one cut row gives Bands, `1D 56 42 00`, Bands, then `1D 56 00`. **Validates: Requirement 4.4.**
- **Stub examples**: `Phone the dentist` big at 384 dots is two lines (`Phone the` and `dentist`) at 48 dots tall; a 60-character word is four lines; a stub with no `code` and no `note` big has no perforation Row. **Validates: Requirement 6.**
- **Screen**: three stubs fed, then the third torn, then the first; the Tile Bitmaps are as expected after each. **Validates: Requirement 5.**
- **Hidden text copy**: the hidden text copy of a Screen_Printer holds the same text after a stub is torn as before. **Validates: Requirement 5.9.**
- **Golden**: `todo-58mm.png` and `todo-80mm.png`. **Validates: Requirement 7.3.**
- **Source scan**: the new files have no `Math.random`, `Date.now`, `new Date` or import from `node:` outside `scripts/`. **Validates: Requirement 8.4.**

## Error handling

Nothing here throws on bad input. A bad `size` or `style` is a `validate` error at the option's path. A refused partial cut is a `LayoutFailure` with the cut's path. In `runJob` this is the first step to fail: `layout` returns the `LayoutFailure` after `start` and before `render`, `encode`, `onReady` and `transport.open()`. `runJob` reports `drawFailed` to `step` (browser-printing design: "A failure in any of these is `drawFailed`"), so the Job_State is `{ kind: "failed", reason: "draw-failed" }`, the error code is `draw-failed`, and nothing is sent. A bad profile is a `FieldFailure` or a Device_Profile failure with the field. A bad Job or byte string is a `RasterError` with a code, a receipt index or a byte offset. A bad stub option is a thrown error inside the piece, which `expand` turns into `Custom_Part "stub" failed to expand: <message>`, as for every piece. `tearOffAt` returns false and changes nothing when it cannot work. Errors name the path or option, say what happened, then what to do.

## Assumptions and open points

- **Partial cut bytes are a guess until a real print.** `GS V 66 0` is the ESC/POS function B partial cut. The MUNBYN ITPP047 may not support it, or may cut fully. `MUNBYN_ITPP047` keeps `partialCut` false until Tony has seen it make a partial cut, so no paper can be cut through by this spec as shipped. The Morning Paper's partial-cut setting stays hidden until then. Tear works without it.
- **One extra cutter distance on a partial cut.** See the note under Cut marks.
- **A full cut in the middle of a page stays a feed row.** That is how it works today, and the brief is to leave it. Only the end of a receipt really cuts.
- **A big stub has no perforation rows of its own.** The `cut` of style `tear` between stubs draws the line. Two lines would sit side by side otherwise. A stub with `big` used alone, with no cut around it, therefore has no dashes. If Tony wants them, the app puts a `cut` of style `tear` above it.
- **Raising the `title` limit from 24 to 60 changes `component-library` Requirement 15.1.** It only widens what is accepted. A title of 24 characters or fewer prints as before. If an existing stub test asserts the old limit, the build stops and says so.
- **After a stub is torn, the hidden text copy still holds its words.** A screen reader user can still read the to-do. The visible paper and the text copy then differ. This is deliberate for now and noted for the Morning Paper.
- **Size 2 only.** There is no size 3. A larger size would need new column tests and is not asked for.
- **Tearing from the middle.** A stub with stubs below it tears out alone and the paper closes up, as a stub with a tab does. The strip does not have to be torn from the bottom.
