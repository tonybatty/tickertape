# Design Document

## Overview

Raster Encoding has two halves joined by a Bitmap.

```
Page + PrinterProfile --render--> Bitmap --Driver.encode--> bytes --Transport (later)--> device
                                     ^                         |
                                     +-------Driver.decode-----+   (tests only)
```

`render(page, profile)` is the only place where a laid-out `Page` becomes dots. The preview, the PNG file and the printer all call it. A Driver is the only place where dots become bytes. A Transport, which this spec does not build, is the only place where bytes leave the process. A Device_Profile is data that says which Driver and Transport to use.

All code is in `kit/core/src/raster/`, beside `kit/core/src/layout/`. It uses the real exported types: `Page`, `PlacedItem`, `Font`, `PrinterProfile` and `NormalizedProfile` from `../layout/types.js`, `validateProfile` from `../layout/profile.js`, and `ImageData` from `../types.js`. Nothing in `src/raster/` uses the DOM or a Node-only module.

## Research

**What the Page does and does not carry.** Reading `kit/core/src/layout/` shows four facts that shape this design.

1. `assemblePage` adds the Placement_Offset to every item's `x`. So the Bitmap is `printHeadWidth` wide, and the Renderer needs no offset logic.
2. `Page` has no height in dots. It has `totalLengthMm = totalDots / dotsPerMm + feedMm`, where `feedMm` is `cutterMm` unless the last Row is a cut. The Bitmap height is `round(totalLengthMm * dotsPerMm)`. The trailing feed is therefore blank rows inside the Bitmap, and the ESC/POS Driver adds no feed of its own for the cutter.
3. An `image` item has `x, y, width, height, offsetY` but no picture, and a `qr` item has `data, modules, moduleDots, offsetY`. The picture is missing, so task 2 adds one optional field, `image?: ImageData`, to `PlacedItem` and sets it in `layoutImage`. The alternative, passing the document in as well and matching items to Parts by Row index, breaks as soon as budget reduction swaps a Variant. The field is the same kind of thing as `data` on a `qr` item.
4. `Font` is `{ characters, cellWidth, lineHeight }` and has no glyph data. The Faces own the glyphs and export a `Font` built from them, so a profile's `font` and the Face agree by construction.

**Spleen has no 9x17 size.** Spleen ships 5x8, 6x12, 8x16, 12x24, 16x32 and 32x64. The 9x17 cell that Requirement 2 describes is the ESC/POS Font B cell. The Small_Face is therefore the unchanged Spleen 8x16 glyphs at the top left of a 9 by 17 cell. At 384 dots this gives 42 columns, at 576 dots 64 columns, which is what a Font B receipt has. The 12x24 BDF is used as it is. Neither BDF file is edited. Padding is applied when the Glyph_Table is generated, and a checksum test guards the BDF files.

**Spleen's licence** is BSD 2-Clause, copyright Frederic Cambus. The text is fetched from the Spleen repository into `LICENSE-spleen` and copied into `NOTICE`.

**Bold.** Spleen has no bold weight. Smearing every ink dot one dot to the right joins the strokes of `m`, `M`, `w` and `W`, which sit close together. The rule is to add a dot at x + 1 only when x + 1 and x + 2 are both paper, and x + 1 is still inside the cell. A gap of one dot is never closed, so strokes stay apart. The cost is that a stroke right beside another stays thin, which is the right trade for a 203 dpi head.

**Images.** The document gives `ImageData.data` as base64 and does not say what the bytes are. This spec fixes them as a PNG. The `receipt-document` spec validates only that the base64 is valid and the decoded length equals `byteSize`, so a PNG fits without a change there. `fast-png` decodes the PNG in pure JavaScript. Three kinds are told apart because one rule does not suit all: a photograph needs dithering, a logo needs a clean threshold, and a nearly uniform image needs neither, only a guarantee that it stays light.

**QR.** `qrcode-generator` is MIT licensed, has no dependencies, supports versions 1 to 40, and lets the caller fix the version. Layout already chose the smallest version at level L from its own capacity table (`QR_CAPACITY_L`), so the Renderer passes that version in and refuses a mismatch. The library keeps one global byte converter. The wrapper sets it to UTF-8 once, and a test with non-ASCII text through `jsqr` guards it. `jsqr` is a test-only dependency.

**PNG output.** `fast-png` also writes PNGs. It is asked for a 1-bit greyscale image. If it cannot write 1-bit, the Driver writes 8-bit greyscale with 0 and 255 only, and the Decoder accepts both. The tests compare decoded dots, never PNG bytes, except for determinism.

**ESC/POS.** The commands used are the common Epson-compatible set:

| Command | Bytes | Use |
| --- | --- | --- |
| `ESC @` | `1B 40` | Initialize, once per Job |
| `GS v 0` | `1D 76 30 m xL xH yL yH d...` | Raster Band, `m` = 0 |
| `GS V` | `1D 56 00` or `1D 56 01` | Full or partial cut |
| `ESC J` | `1B 4A n` | Feed `n` dots |

**Cash drawer.** The pulse command `ESC p` is never written. The pulse is to be disabled where the printer supports that. There is no one standard command for that: printers differ (some use a memory switch set with `GS ( E`, some have no way). So the profile carries the exact bytes in `escpos.drawerOff`, and the Driver writes them once after `ESC @`. Whoever writes a real profile takes the bytes from that printer's manual. This is the one printer-specific unknown in this spec, and it is data, not code.

**Slant, underline, inverse and scale are not reachable from a document.** `StyledRun` is `{ text, bold }`, and the receipt-document spec fixes exactly those two keys. `render` therefore passes only `bold`. `drawText` takes the full Text_Style so that the features are built, tested and ready when the document model grows.

## Architecture

```mermaid
graph TD
    PG[Page] --> R[render]
    PP[PrinterProfile] --> R
    R --> T[drawText + Faces]
    R --> I[Image_Pipeline]
    R --> Q[QR_Drawer]
    R --> BM[Bitmap]
    BM --> E1[escpos-raster encode]
    BM --> E2[png encode]
    DP[Device_Profile] --> E1
    DP --> E2
    E1 --> B1[bytes]
    E2 --> B2[PNG files]
    B1 --> D1[escpos-raster decode]
    B2 --> D2[png decode]
    D1 --> BM2[Bitmap, in tests]
    D2 --> BM2
    B1 -.-> TR[Transport: not built here]
```

Files:

```
kit/core/src/raster/
  bitmap.ts            Bitmap, createBitmap, checkBitmap, getDot, setDot, fillRect, blit, invertRect, diffBitmaps
  error.ts             RasterError, Result helpers
  fonts/
    data/spleen-12x24.bdf, spleen-8x16.bdf, *.sha256, LICENSE-spleen   (unchanged, vendored)
    parse-bdf.ts       BDF reader used by the generator and by tests
    drawn.ts           Drawn_Glyphs (tick boxes and any other missing glyph)
    glyphs-body.ts, glyphs-small.ts   generated Glyph_Tables
    faces.ts           Face, bodyFace, smallFace, bodyFont, smallFont, faceFor(font)
  text.ts              drawText, Text_Style, bold/slant/underline/inverse/scale
  image.ts             decodeImage, resample, classifyImage, toDots, drawImageItem
  qr.ts                drawQrItem, qrErrors
  render.ts            render
  profile.ts           DeviceProfile, validateDeviceProfile, PROFILE_58MM, PROFILE_80MM
  driver.ts            Driver, Job, EncodeResult, DecodeResult, DecodedReceipt, checkJob (types and shared checks only)
  escpos-encode.ts     ESC/POS encode, tearLineBitmap
  escpos-decode.ts     ESC/POS decode
  escpos.ts            escposDriver (joins the two)
  png.ts               pngDriver (encode and decode)
  drivers.ts           getDriver, the one place that knows both Drivers
  round-trip.ts        roundTrip (used by tests and available to callers)
  index.ts             public exports
kit/core/scripts/
  generate-glyphs.ts   BDF to Glyph_Table generator
  sample-document.ts   the sample receipt document, shared by the script and the golden test
  render-sample.ts     the Sample_Script
kit/core/test/raster/  tests and golden/
```

## Components and Interfaces

### Bitmap (Requirement 1)

```ts
export interface Bitmap { width: number; height: number; data: Uint8Array } // MSB first, 1 = ink
export interface RasterError { code: RasterErrorCode; message: string; receiptIndex?: number; field?: string; offset?: number }
export type Result<T> = ({ ok: true } & T) | { ok: false; error: RasterError };

export function createBitmap(width: number, height: number): Bitmap;
export function checkBitmap(b: Bitmap): { ok: true } | { ok: false; error: RasterError };
export function getDot(b: Bitmap, x: number, y: number): 0 | 1;
export function setDot(b: Bitmap, x: number, y: number, ink: boolean): void;
export function fillRect(b: Bitmap, x: number, y: number, w: number, h: number, ink: boolean): void;
export function invertRect(b: Bitmap, x: number, y: number, w: number, h: number): void;
export function blit(target: Bitmap, source: Bitmap, x: number, y: number): void; // OR, clipped
export function diffBitmaps(a: Bitmap, b: Bitmap): { equal: boolean; differing: number; first?: { x: number; y: number }; sizes?: { a: [number, number]; b: [number, number] } };
```

`RasterErrorCode` is the union of every code named in the requirements: `invalid-bitmap`, `invalid-profile`, `unknown-font`, `unsupported-glyph`, `item-out-of-bounds`, `invalid-scale`, `image-decode-failed`, `image-size-mismatch`, `qr-too-much-data`, `qr-size-mismatch`, `unknown-driver`, `invalid-device-profile`, `empty-job`, `width-mismatch`, `width-not-byte-aligned`, `malformed-escpos`, `malformed-png`.

### Faces (Requirement 2)

```ts
import type { Font } from "../layout/types.js";
export interface Face {
  font: Font;                                  // exported as bodyFont / smallFont
  glyphs: ReadonlyMap<string, Uint8Array>;     // one packed Bitmap-style row block per code point, cell-sized
}
export const bodyFace: Face;   // 12 x 24
export const smallFace: Face;  // 9 x 17, the 8x16 glyphs at the top left
export const bodyFont: Font;
export const smallFont: Font;
export function faceFor(font: Font): Face | undefined; // matches cellWidth and lineHeight
```

`generate-glyphs.ts` reads a BDF with `parse-bdf.ts`, places each glyph in the cell by its `BBX` and the font bounding box, and writes `glyphs-body.ts` and `glyphs-small.ts`. For the small face it shifts nothing: the glyph keeps the 8x16 origin and the 9th column and 17th row are blank. `drawn.ts` holds hand-written 12x24 and 9x17 bitmaps, as ASCII-art strings, for each Required_Character that the BDF lacks. The generator merges them, and prints a list of what it drew. The tick boxes are drawn as a box outline with a tick or a cross inside, filling the cell width.

### Text (Requirement 4)

```ts
export interface TextStyle { bold: boolean; slant: boolean; underline: boolean; inverse: boolean; scale: number }
export const PLAIN: TextStyle;
export function drawText(target: Bitmap, face: Face, x: number, y: number, text: string, style: TextStyle):
  { ok: true; width: number; height: number } | { ok: false; error: RasterError };
```

Per cell, in order: copy the glyph; **bold** (the two-dot rule); **scale** by n (each dot to an n by n block); **slant** (shift row r by `round((mid - r) / 4)` where `mid = (scaledHeight - 1) / 2`, ink pushed past the Bitmap edge is clipped); then after all cells **underline** (a solid line of `max(1, round(scaledHeight / 12))` rows ending at the bottom row, across the whole run), then **inverse** (`invertRect` over the run's cells, so glyph dots become paper and the rest ink). The underline is drawn before inverse, so an inverse underlined run shows the underline as paper.

### Image_Pipeline (Requirement 5)

```ts
export type ImageKind = "flat" | "lineart" | "photo";
export function decodeImage(data: ImageData): Result<{ width: number; height: number; luma: Uint8Array }>;
export function resampleLuma(luma: Uint8Array, w: number, h: number, toW: number, toH: number): Uint8Array;
export function classifyImage(luma: Uint8Array): ImageKind;
export function lumaToDots(luma: Uint8Array, w: number, h: number, kind: ImageKind): Bitmap;
export function drawImageItem(target: Bitmap, item: PlacedItem, cache: ImageCache): Result<{}>;
```

`ImageCache` is a `Map` created by one `render` call. Its key is the `ImageData` object and the target width, and its value is the finished whole-image Bitmap. Every band of an image reads from the same entry, so bands match whatever `bandLimit` is. The cache lives for one call and is never shared, so `render` stays pure.

Decode: `fast-png` `decode`, then to 8-bit samples: depth 1, 2, 4 scaled up; depth 16 takes the high byte; palette looked up; alpha blended over white; `0.299 R + 0.587 G + 0.114 B` rounded.

Resample: shrinking uses exact area coverage on each axis; growing uses nearest neighbour. Integer arithmetic with a fixed rounding rule keeps it identical across platforms.

Classify: build a 256-bin histogram. `p1` and `p99` are the first bins where the running share reaches 1% and 99%. `flat` when `p99 - p1 < 32`. Otherwise `lineart` when the share of values in 64 to 192 is at most 0.15, else `photo`.

Convert: `flat` is `luma < 128`. `lineart` is `luma < t`, with `t` the Otsu threshold limited to 64 through 192. `photo`: `v' = clamp((v - b) / (w - b))` with `b = min(p1, 64)` and `w = max(p99, 128)`, scaled to 0 to 255, then Floyd-Steinberg with weights 7, 3, 5, 1 (over 16), left to right on every row, in integers, ink when the adjusted value is below 128.

Why the caps: a nearly white photo has `p1` near 240. Stretching from `p1` to `p99` would turn its faint noise into full black and white. With `b` at most 64 and `w` at least 128, a value of 224 or more stays above 0.8 after levelling, and dithering it gives at most about 20% ink.

### QR_Drawer (Requirement 6)

```ts
export function drawQrItem(target: Bitmap, item: PlacedItem): Result<{}>;
```

Steps: read `data`, `modules`, `moduleDots`, `offsetY`. Compute `version = (modules - 17) / 4`; fail `qr-size-mismatch` if it is not a whole number from 1 to 40. Count UTF-8 bytes. If above 2953 fail `qr-too-much-data`. Find the smallest version that holds the bytes with the `QR_CAPACITY_L` table exported from `../layout/qr.js`; if it is above `version`, fail `qr-size-mismatch`; if the bytes exceed the item's version capacity fail `qr-too-much-data`. Build the code with `qrcode(version, "L")`, `addData(data, "Byte")`, `make()`. Draw module `(r, c)` at `((c + 4) * moduleDots, (r + 4) * moduleDots - offsetY + item.y)`, clipped to the item's rows. Because the version is fixed, the library cannot change the symbol size.

### Renderer (Requirement 3)

```ts
export function render(page: Page, profile: PrinterProfile): Result<{ bitmap: Bitmap }>;
export function pageHeightDots(page: Page, profile: NormalizedProfile): number; // round(totalLengthMm * dotsPerMm)
```

Steps: `validateProfile`; `faceFor(profile.font)`; create a Bitmap `printHeadWidth` by `pageHeightDots`; for each item in order, check its box is inside the Bitmap, then draw by kind (`text` through `drawText`, `bar` and `rule` through `fillRect`, `image` through `drawImageItem`, `qr` through `drawQrItem`, `cut` nothing). Return the first error. Drawing order is the item order, with OR semantics, so overlapping items stay deterministic.

### Device_Profile (Requirement 8)

```ts
export type DriverId = "escpos-raster" | "png";
export type CutterMode = "full" | "partial" | "none";
export interface DeviceProfile {
  name: string;
  printer: PrinterProfile;               // the layout type, unchanged
  driver: DriverId;
  transport?: string;                    // a name only; nothing here resolves it
  cutter: CutterMode;
  escpos?: { bandRows?: number; tearFeedMm?: number; drawerOff?: readonly number[] };
}
export interface NormalizedDeviceProfile extends Omit<DeviceProfile, "printer" | "escpos"> {
  printer: NormalizedProfile;
  escpos: { bandRows: number; tearFeedMm: number; drawerOff: readonly number[] };
}
export function validateDeviceProfile(p: DeviceProfile): Result<{ profile: NormalizedDeviceProfile }> & { field?: string };
export const PROFILE_58MM: DeviceProfile; // paperWidth 384, printHeadWidth 384, dotsPerMm 8, cutterMm 5, bandLimit 255, font bodyFont, cutter "full", driver "png"
export const PROFILE_80MM: DeviceProfile; // paperWidth 576, printHeadWidth 576, otherwise the same
```

The presets use the `png` driver because that is what the Sample_Script needs. A caller who wants to print copies one and sets `driver: "escpos-raster"`. This is the whole point of keeping the profile as data.

### Driver contract (Requirement 7)

```ts
export interface Job { receipts: readonly Bitmap[] }
export interface DecodedReceipt { bitmap: Bitmap; ended: "cut" | "feed" | "end"; feedDots: number }
export type EncodeResult = Result<{ outputs: readonly Uint8Array[] }>;
export type DecodeResult = Result<{ receipts: readonly DecodedReceipt[] }>;
export interface Driver {
  readonly id: DriverId;
  encode(job: Job, profile: NormalizedDeviceProfile): EncodeResult;
  decode(bytes: Uint8Array, profile: NormalizedDeviceProfile): DecodeResult;
}
export function getDriver(id: string): Result<{ driver: Driver }>;
export function checkJob(job: Job): Result<{}>; // empty-job, invalid-bitmap, shared by both Drivers
// drivers.ts
export function getDriver(id: string): Result<{ driver: Driver }>;
```

`outputs` is a list so that both Drivers fit one shape: `escpos-raster` returns one chunk holding the whole Job, and `png` returns one file per Receipt. A Transport later sends the chunks in order.

### ESC/POS raster Driver (Requirements 9 to 11, 13)

Encode, for a Job:

1. `checkJob`. Then, for every Receipt, width must equal `printer.printHeadWidth` (`width-mismatch`), and `printHeadWidth % 8 === 0` (`width-not-byte-aligned`). Any failure returns the error and no bytes.
2. Write `1B 40`, then `drawerOff` bytes if any.
3. For each Receipt: split into Bands of at most `min(escpos.bandRows, printer.bandLimit)` rows. Write each as `1D 76 30 00 xL xH yL yH` plus its rows. `xL xH` is `width / 8` in two bytes, `yL yH` is the row count in two bytes.
4. End the Receipt. `full`: `1D 56 00`. `partial`: `1D 56 01`. `none`: append one Band for the Tear_Line, then `1B 4A n` feeds that add up to `round(tearFeedMm * dotsPerMm)`, each `n` between 1 and 255; if that total is 0, write no feed.

The Tear_Line is a Bitmap of `printHeadWidth` by 8 rows: rows 3 and 4 are ink in dashes 8 dots on, 8 dots off, starting with ink; the other six rows are paper. `tearLineBitmap(width)` is exported so tests can build it.

Decode: read from byte 0. Accept `1B 40`, the profile's `drawerOff` bytes straight after the first `1B 40`, `1D 76 30 00 xL xH yL yH` plus `x * y` bytes, `1D 56 00`, `1D 56 01` and `1B 4A n`. Anything else is `malformed-escpos` with the offset. Bands of one Receipt are stacked into one Bitmap. A cut or the end of an `ESC J` run ends a Receipt. A Receipt that has Bands but no ending, at end of input, is `malformed-escpos`. The Decoder checks, for each Band, that `x * 8` equals `printHeadWidth` and that `y` is at most Band_Rows.

### PNG Driver (Requirement 12)

Encode: `checkJob`; for each Receipt, `fast-png` `encode` with `width`, `height`, greyscale. Ink is written as black (0) and paper as white. Decode: `fast-png` `decode`, accept depth 1 or 8 with one channel, ink when the sample is below 128 (8-bit) or 0 (1-bit). Anything else is `malformed-png`. One Receipt per call, `ended: "end"`, `feedDots: 0`. `decode` takes one PNG, so a caller decodes each output.

### round-trip helper (Requirement 16)

```ts
export function roundTrip(driver: Driver, job: Job, profile: NormalizedDeviceProfile):
  { ok: true } | { ok: false; problem: string; receiptIndex?: number; first?: { x: number; y: number } };
```

It encodes, decodes every output, and compares each Receipt to its input. For `escpos-raster` with Cutter_Mode `none` it compares against the input Bitmap with `tearLineBitmap` appended. It never catches its own comparison failures. Fault tests wrap `driver.encode` in the test file, change the returned bytes, and pass the wrapped Driver to `roundTrip`.

## Data Models

All data is plain: `Bitmap` (a typed array and two numbers), `DeviceProfile` (JSON), `RasterError` (JSON). `Page` and `PrinterProfile` are the layout's own types. The only change to a layout type is the optional `image?: ImageData` on `PlacedItem`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Each one below names the requirement it checks.*

### Property 1: Bitmap dimensions match the page exactly

For all documents, valid profiles (Body_Face and Small_Face) and `layout` successes, `render` succeeds, and the Bitmap width equals `printHeadWidth` and its height equals `round(totalLengthMm * dotsPerMm)`. For profiles with integer `dotsPerMm` and `cutterMm`, that height also equals the sum of the Row heights plus the trailing feed, counted from the Rows that `layout` built and not from `totalLengthMm`.

**Validates: Requirements 3.1, 3.2**

### Property 2: Render is pure and total

For all Pages and profiles, including Pages with items outside the Bitmap, `render` never throws, leaves its inputs deeply equal to their clones, and returns equal Bitmaps on two calls.

**Validates: Requirements 3.9, 1.6**

### Property 3: Layout and rendering agree on characters and cells

For all documents laid out with `bodyFont`, and again with `smallFont`, `render` returns no `unsupported-glyph` error. For every text item, the width of its text is `codePointCount * cellWidth`, and the item's box matches the Face's cell.

**Validates: Requirements 2.5, 2.7, 3.3, 3.4, 3.10**

### Property 4: Ink stays inside placed items

For all Pages, every ink dot of the Bitmap lies inside the box of at least one placed item. Rendering the items one at a time and OR-ing the results gives the same Bitmap as rendering all of them.

**Validates: Requirements 3.3, 3.5**

### Property 5: Bold thickens and never joins strokes

For each of `M`, `m`, `W`, `w` in each Face, bold ink count is greater than regular and at most twice regular; every row of the bold glyph has at least as many separate ink runs as the same row of the regular glyph; and no ink lies outside the cell. For all glyphs of both Faces, the same run-count and in-cell checks hold.

**Validates: Requirements 4.1, 4.2**

### Property 6: Styles are exact in dots

For all text and scale n from 1 to 4: the scaled Bitmap equals the unscaled one with each dot repeated n by n; a slanted row equals the plain row shifted by `round((mid - row) / 4)`; an underlined run has solid ink on its underline rows across the whole width; an inverse run equals the plain run's complement inside the cells; a non-whole or sub-1 scale returns `invalid-scale`.

**Validates: Requirements 4.3, 4.4, 4.5, 4.6, 4.7**

### Property 7: A pale image never becomes a slab

For all images whose every pixel has brightness of 224 or more, with any Image_Kind, the ink share of the converted dots is at most 20%, and 0 when every pixel is 255. For all images whose pixels are all below 32, the converted dots are mostly ink (at least 80%).

**Validates: Requirements 5.5, 5.6, 5.7**

### Property 8: Image bands join without a seam and sizes are exact

For all images and widths, drawing the image with a small `bandLimit` and with a large one gives equal Bitmaps in the image area. The converted whole image has exactly the item's width and `max(1, round(width * h / w))` rows. Converting the same image twice gives equal dots.

**Validates: Requirements 5.4, 5.8**

### Property 9: A QR code decodes to its text

For all non-empty strings that fit (ASCII and non-ASCII), laid out and rendered with `qrModuleDots` from 1 to 4, `jsqr` decoding the Bitmap returns exactly the input string. The symbol is `(modules + 8) * moduleDots` dots wide and tall, and the Quiet_Zone is paper.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4**

### Property 10: Too much QR data is a clear error

For a hand-built `qr` item with a `data` of 2954 or more UTF-8 bytes, or with `modules` too small for its `data`, or with `modules` not of the form `17 + 4v`, `render` returns `qr-too-much-data` or `qr-size-mismatch` with the numbers, and never a Bitmap.

**Validates: Requirements 6.5, 6.6**

### Property 11: ESC/POS encode then decode returns the original

For all Jobs of 1 to 5 valid Bitmaps of `printHeadWidth` wide, with `cutter` in `full` or `partial`, `decode(encode(job))` returns the same Bitmaps with `diffBitmaps` equal. With `cutter` `none`, it returns each Bitmap followed by the Tear_Line, and the feeds add up to `round(tearFeedMm * dotsPerMm)`.

**Validates: Requirements 9.3, 9.4, 10.4, 10.5, 13.1, 13.6**

### Property 12: PNG encode then decode returns the original

For all valid Bitmaps of any size, `decode(encode(job).outputs[i])` equals the Bitmap, and encoding twice gives the same bytes.

**Validates: Requirements 12.1, 12.2, 12.3, 13.1**

### Property 13: Every band header matches its payload

For all Bitmaps and profiles, each `GS v 0` header in the output has `m = 0`, `xL + 256 * xH = width / 8`, `yL + 256 * yH` at most Band_Rows, and exactly `x * y` bytes of data after it; every Band but the last of a Receipt has exactly Band_Rows rows; and the row counts add up to the Bitmap height. Band_Rows is `min(bandRows, bandLimit)` for any bandRows from 1 to 600 and any bandLimit.

**Validates: Requirements 9.1, 9.2, 9.3**

### Property 14: Exactly one cut per receipt

For all Jobs of N Receipts, N from 1 to 5: with `full`, the output holds N `GS V 0` and no `GS V 1`; with `partial`, N `GS V 1` and no `GS V 0`; with `none`, no `GS V` at all and N Tear_Lines. Commands are counted by a parse of the output, not by a search for bytes, so raster data that looks like a command is not counted. A Page with a `cut` Part in the middle still gets one cut per Receipt.

**Validates: Requirements 10.4, 10.5, 10.6, 10.8**

### Property 15: Job structure

For all Jobs, the output starts with `1B 40`, which appears once as a command; the `drawerOff` bytes appear once, right after it, when set; `ESC p` never appears as a command; and Receipts appear in input order.

**Validates: Requirements 10.1, 10.2, 10.3, 10.7**

### Property 16: What cannot print faithfully is refused

For all Jobs where one Receipt has the wrong width, an invalid Bitmap, or the head width is not a multiple of 8, or the Job is empty, `encode` returns the matching error with the Receipt index and no bytes. A Job in which only the last Receipt is wrong returns no bytes for the earlier ones either. No successful encode changes a Bitmap's width or height.

**Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5, 11.6**

### Property 17: Decoders reject bad bytes and never throw

For all byte arrays, and for valid output cut off at any length or changed at one byte, `decode` returns a result and does not throw. A cut-off ESC/POS Job returns `malformed-escpos` with an offset inside the input.

**Validates: Requirements 13.2, 13.3, 13.4**

### Property 18: A broken encoder fails the round trip

For all Bitmaps and each fault in the list (flip one payload bit, change a Band's row count, change a Band's width bytes, drop a Band, swap two Bands, bits least significant first), `roundTrip` on the faulty Driver returns `ok: false`, and on the real Driver returns `ok: true`.

**Validates: Requirements 16.1, 16.2, 16.3**

### Property 19: Both Drivers meet one contract

For both Drivers, the same suite passes: `encode` and `decode` are pure (equal output for equal input, inputs unchanged), return a `Result`, never throw, and `getDriver(id).driver.id` equals `id`; an unknown id returns `unknown-driver`.

**Validates: Requirements 7.1, 7.2, 7.3, 7.6**

### Property 20: A Device_Profile names its first bad field

For all valid Device_Profiles with one field mutated out of range, `validateDeviceProfile` fails and names that field (`printer.<field>` for a printer field); the defaults of Requirement 8.5 fill an omitted `escpos`.

**Validates: Requirements 8.2, 8.3, 8.4, 8.5**

### Property 21: Image items carry their picture

For all documents with `image` Parts, every `image` item of the laid-out Page has an `image` field equal to the `ImageData` of its Part, all bands of one Part carry the same object, and no other item kind has an `image` field.

**Validates: Requirements 17.1, 17.2**

## Unit and golden tests

These are example tests, not properties:

- **Font data**: each BDF file's SHA-256 matches its recorded checksum; regenerating each Glyph_Table equals the committed file; the licence file exists and begins with the Spleen copyright line; every Required_Character is in both Faces; the Small_Face glyph for `A` equals the 8x16 glyph at the top left with a blank column and row. **Validates: Requirements 2.1 to 2.7.**
- **Bitmap**: padding bits, clipped writes, `diffBitmaps` on equal, unequal and different-size inputs. **Validates: Requirements 1.1 to 1.5.**
- **Golden images**: the sample receipt at 58 mm and 80 mm; one image per Image_Kind; bold `M m W w` in both Faces; a QR code; a styled sample. Each is decoded and compared dot for dot. **Validates: Requirements 14.1 to 14.4, 15.4.**
- **Presets**: `validateDeviceProfile` accepts `PROFILE_58MM` and `PROFILE_80MM`. **Validates: Requirement 8.6.**
- **Source scan**: no file under `kit/core/src/raster/` mentions `document.`, `window.`, `canvas`, `OffscreenCanvas`, `node:`, or imports a Transport. **Validates: Requirements 3.8, 7.4, 7.5, 18.3.**
- **Script**: `pnpm sample:raster` exits 0 and both PNGs decode to Bitmaps of width 384 and 576. **Validates: Requirement 15.1, 15.2.**

## Error handling

Every failure is a returned `RasterError` with a `code` and a message that names the thing that failed (an item index, a Receipt index, a field, a byte offset, a count and its limit). Nothing in `src/raster/` throws on bad input. A thrown error from a library call (`fast-png`, `qrcode-generator`) is caught at the call and turned into the matching code. Decoders return an error for any input they cannot read.

## Assumptions and open points

- **Image bytes are a PNG.** The receipt-document spec does not say. If the product later wants JPEG, the Image_Pipeline gets a second decoder and nothing else changes.
- **Drawer-off bytes are profile data.** Real values must come from the printer manual.
- **A cut Part in the middle of a Page is feed only.** The one cut per Receipt is at the end. A user who wants two cuts sends two Receipts.
- **Slant, underline, inverse and scale** are built and tested but have no document option yet.
- **Image kind is detected, not declared.** The document has no kind field. A later `kind` option on the image Part would override the detection.
- **Rounding of height.** When `cutterMm * dotsPerMm` is not a whole number, `round(totalLengthMm * dotsPerMm)` can differ by one dot from the Row total plus a rounded feed. The Bitmap height is defined by the formula, and Property 1 compares it to an independent count only for whole-dot cases.
