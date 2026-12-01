# Implementation Plan: Raster Encoding

## Overview

All code goes in `kit/core/src/raster/` (TypeScript) with scripts in `kit/core/scripts/` and tests in `kit/core/test/raster/`. It reads `Page`, `PlacedItem`, `Font`, `PrinterProfile` and `NormalizedProfile` from `kit/core/src/layout/types.ts`, `validateProfile` from `kit/core/src/layout/profile.ts`, and `ImageData` from `kit/core/src/types.ts`, through relative imports, and does not redefine them. Order of work: one small change to layout so a Page carries its images, then the Bitmap, the fonts, text drawing, images, QR codes and the Renderer, then the Driver contract and the two Drivers, then goldens and the sample script, then exports.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: raster-encoding, Property N: ...` tag on each. Keep generated images at or under 64 by 64 dots so 100 runs stay fast.

Every test task is required. Within each task the test sub-tasks come first and sit in the same wave as, or an earlier wave than, the code they check.

Run `pnpm test` from the repo root for every checkpoint.

## Tasks

- [x] 1. Add dependencies and the licence list
  - [x] 1.1 Write a smoke test for the three libraries
    - File: `kit/core/test/raster/deps.unit.test.ts`
    - Make a version 1 QR code at level L with `qrcode-generator` in byte mode; encode and decode a 2 by 2 greyscale PNG with `fast-png`; call `jsqr` on a blank 21 by 21 RGBA buffer and expect `null`
    - _Requirements: 18.1, 18.2_

  - [x] 1.2 Install the dependencies
    - Add `qrcode-generator` and `fast-png` to `dependencies` and `jsqr` to `devDependencies` in `kit/core/package.json`, with `pnpm --filter @tickertape/core add ...`, and commit the updated `pnpm-lock.yaml`
    - If the install fails or a package has no TypeScript types, stop and say why
    - _Requirements: 18.1, 18.2_

  - [x] 1.3 Record the licences and ignore the output folder
    - In `NOTICE`, replace "(none yet)" with one entry each for `qrcode-generator`, `fast-png` and `jsqr`: name, version from the lock file, licence name as given in the package's own `package.json`, and its project URL. The Spleen entry is added in task 4
    - Add `out/` under a new heading in `.gitignore`
    - _Requirements: 18.1, 15.3_

- [x] 2. Let a Page carry its images
  - [x] 2.1 Write the property test and update the existing image tests
    - File: `kit/core/test/raster/image.carry.property.test.ts`
    - For documents with image Parts at any depth, assert each `image` item has `image` equal to its Part's `ImageData`, all bands of a Part share one object, and no other kind has the field
    - Update any existing test under `kit/core/test/layout/` that deep-compares a whole `image` item so that it expects the new field
    - **Property 21: Image items carry their picture**
    - **Validates: Requirements 17.1, 17.2**

  - [x] 2.2 Add the field in layout
    - In `kit/core/src/layout/types.ts` add `image?: ImageData` to `PlacedItem`, importing `ImageData` from `../types.js`
    - In `kit/core/src/layout/image.ts` set `image` on each band item to the Part's `image`
    - Change no other layout type or file, and run the whole layout test folder
    - _Requirements: 17.1, 17.2_

- [x] 3. Implement the Bitmap
  - [x] 3.1 Write tests for the Bitmap
    - File: `kit/core/test/raster/bitmap.unit.test.ts`: padding bits stay 0 after every write; writes and reads outside the Bitmap are ignored and give paper; `checkBitmap` names a bad width, a bad height, a wrong data length and a set padding bit; `blit` ORs and clips; `invertRect` twice restores; `diffBitmaps` on equal, unequal and different-size Bitmaps
    - File: `kit/core/test/raster/bitmap.property.test.ts`: for random sizes and random `setDot` and `fillRect` sequences, `getDot` returns what a plain 2D array model says and `checkBitmap` still passes
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [x] 3.2 Implement `kit/core/src/raster/bitmap.ts` and `kit/core/src/raster/error.ts`
    - `RasterError`, `RasterErrorCode` (every code in the design), `Result<T>`, `createBitmap`, `checkBitmap`, `getDot`, `setDot`, `fillRect`, `invertRect`, `blit`, `diffBitmaps`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 4. Add the fonts
  - [x] 4.1 Write the font tests
    - File: `kit/core/test/raster/fonts.unit.test.ts`
    - The SHA-256 of each BDF file equals its recorded checksum; regenerating each Glyph_Table gives output equal to the committed file; `LICENSE-spleen` exists and starts with the Spleen copyright line; `NOTICE` mentions Spleen; both Faces have every Required_Character, including `?` and `…`; each Face's `font` has `cellWidth` and `lineHeight` 12 and 24 (body) or 9 and 17 (small) and `characters` equal to its glyph keys; the small Face's `A` equals the 8x16 BDF `A` at the top left with a blank ninth column and blank seventeenth row; `faceFor` finds each Face from its Font and returns `undefined` for a 10 by 20 Font
    - Test names for the Drawn_Glyphs: each one is non-empty, uses the full cell height, and is not equal to the glyph of `?`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [x] 4.2 Vendor the Spleen data
    - Download `spleen-12x24.bdf`, `spleen-8x16.bdf` and `LICENSE` from `https://raw.githubusercontent.com/fcambus/spleen/master/` into `kit/core/src/raster/fonts/data/` (the licence as `LICENSE-spleen`), and write a `.sha256` file next to each BDF with `shasum -a 256`
    - Do not edit the BDF files. If a download fails, stop and say why
    - Add the Spleen entry to `NOTICE`: name, copyright line, BSD 2-Clause, and the full licence text
    - _Requirements: 2.1, 2.2_

  - [x] 4.3 Implement the Faces and the generator
    - `kit/core/src/raster/fonts/parse-bdf.ts` reads `FONTBOUNDINGBOX`, `ENCODING`, `BBX` and `BITMAP` and places each glyph in its cell
    - `kit/core/src/raster/fonts/drawn.ts` holds ASCII-art Drawn_Glyphs, at both cell sizes, for every Required_Character that the BDF files lack (find them by running the generator; expect at least the tick boxes)
    - `kit/core/scripts/generate-glyphs.ts` writes `glyphs-body.ts` and `glyphs-small.ts`, as plain data with a header saying they are generated and by which script, and prints the characters it drew. Run it and commit the output
    - `kit/core/src/raster/fonts/faces.ts` exports `bodyFace`, `smallFace`, `bodyFont`, `smallFont` and `faceFor`
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

- [x] 5. Draw styled text
  - [x] 5.1 Write the bold tests
    - File: `kit/core/test/raster/bold.property.test.ts`
    - For each of `M`, `m`, `W`, `w` in both Faces: bold ink count is above regular and at most twice regular; each row's run count in bold is at least that of regular; no ink lies outside the cell. For every glyph in both Faces, the run-count and in-cell checks hold
    - **Property 5: Bold thickens and never joins strokes**
    - **Validates: Requirements 4.1, 4.2**

  - [x] 5.2 Write the style tests
    - File: `kit/core/test/raster/styles.property.test.ts`
    - For random text (supported characters) and scale 1 to 4: a scaled Bitmap equals the unscaled one with each dot repeated n by n; slanted rows equal plain rows shifted by `round((mid - row) / 4)`; underline rows are solid across the run; inverse equals the plain run's complement inside the cells; a scale of 0, 1.5, -1 or `NaN` returns `invalid-scale`; the order of styles gives the result named in the design when all are set
    - **Property 6: Styles are exact in dots**
    - **Validates: Requirements 4.3, 4.4, 4.5, 4.6, 4.7**

  - [x] 5.3 Implement `kit/core/src/raster/text.ts`
    - `TextStyle`, `PLAIN`, `drawText` as in the design, using `faceFor`'s Faces; return `unsupported-glyph` naming the character for a code point the Face lacks and draw nothing in that case
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 3.4_

- [x] 6. Checkpoint - Ensure all tests pass
  - Check that `kit/core/src/raster/bitmap.ts`, `error.ts`, `text.ts` and `fonts/faces.ts` exist and export `createBitmap`, `diffBitmaps`, `drawText`, `bodyFont` and `smallFont`, and that `kit/core/src/raster/fonts/data/LICENSE-spleen` exists
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [x] 7. Convert images to dots
  - [x] 7.1 Write the image properties
    - File: `kit/core/test/raster/image.pale.property.test.ts`: images whose pixels are all 224 or above give at most 20% ink in every Image_Kind, and 0 when all are 255; images whose pixels are all below 32 give at least 80% ink. **Property 7: A pale image never becomes a slab. Validates: Requirements 5.5, 5.6, 5.7**
    - File: `kit/core/test/raster/image.bands.property.test.ts`: build `image` items by hand, split into bands with `splitIntoBands` from `kit/core/src/layout/image.ts` at two different limits, draw both, and assert equal Bitmaps; the converted whole image has exactly the item width and `max(1, round(width * h / w))` rows; converting twice gives equal dots. **Property 8: Image bands join without a seam and sizes are exact. Validates: Requirements 5.4, 5.8**
    - Test images are made with a helper `kit/core/test/raster/png.helpers.ts` that builds PNG base64 with `fast-png`
    - _Requirements: 5.4, 5.5, 5.6, 5.7, 5.8_

  - [x] 7.2 Write the image unit tests
    - File: `kit/core/test/raster/image.unit.test.ts`: decode of 1-bit grey, 8-bit grey, grey with alpha, RGB, RGBA (alpha blended over white), palette and 16-bit images; invalid base64 or non-PNG bytes gives `image-decode-failed`; a PNG whose size differs from the declared one gives `image-size-mismatch`; classification of a flat grey image, a black and white logo, a gradient and a noisy photo; area-average shrink of a 2 by 2 checker to 1 by 1 gives 128; a white image gives no ink; a black logo on white gives a clean threshold with no dither noise
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6_

  - [x] 7.3 Implement `kit/core/src/raster/image.ts`
    - `decodeImage`, `resampleLuma`, `classifyImage`, `lumaToDots`, `drawImageItem` and the per-call `ImageCache` as in the design, in integer arithmetic, catching library errors into Raster_Errors
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_

- [x] 8. Draw QR codes
  - [x] 8.1 Write the QR tests
    - File: `kit/core/test/raster/qr.unit.test.ts`: for items built with `qrVersionFor` from `kit/core/src/layout/qr.ts`, the drawn symbol decodes with `jsqr` to the same text, for ASCII, `£€é` and a CJK string; the Quiet_Zone rows and columns are paper; the symbol is `(modules + 8) * moduleDots` square; banded items (`offsetY` above 0) join into the same Bitmap as one whole item
    - File: `kit/core/test/raster/qr.errors.property.test.ts`: items with 2954 or more bytes, with too-small `modules`, and with `modules` not of the form `17 + 4v` return `qr-too-much-data` or `qr-size-mismatch` and draw nothing. **Property 10: Too much QR data is a clear error. Validates: Requirements 6.5, 6.6**
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 8.2 Implement `kit/core/src/raster/qr.ts`
    - `drawQrItem` as in the design, with a module-level wrapper that sets the library's byte converter to UTF-8 once, and turns a library exception into `qr-too-much-data`
    - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.6_

- [x] 9. Implement the Renderer
  - [x] 9.1 Write the render properties
    - File: `kit/core/test/raster/render.size.property.test.ts`: documents from the layout arbitraries (`kit/core/test/layout/arbitraries.ts`), with `bodyFont` and with `smallFont`, paper widths 384, 512 and 576, laid out and rendered; assert width and height as in the design. **Property 1: Bitmap dimensions match the page exactly. Validates: Requirements 3.1, 3.2**
    - File: `kit/core/test/raster/render.pure.property.test.ts`: random and hand-broken Pages (items outside the Bitmap, unknown fonts); `render` never throws, inputs equal their deep clones afterwards, two calls give equal Bitmaps. **Property 2: Render is pure and total. Validates: Requirements 3.9, 1.6**
    - File: `kit/core/test/raster/render.font.property.test.ts`: with each Face, no render of a laid-out Page returns `unsupported-glyph`; each text item's width is `codePointCount * cellWidth`. **Property 3: Layout and rendering agree on characters and cells. Validates: Requirements 2.5, 2.7, 3.3, 3.4, 3.10**
    - File: `kit/core/test/raster/render.ink.property.test.ts`: every ink dot lies inside at least one item's box; rendering items one at a time and OR-ing equals rendering all. **Property 4: Ink stays inside placed items. Validates: Requirements 3.3, 3.5**
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.9, 3.10_

  - [x] 9.2 Write the QR round-trip property
    - File: `kit/core/test/raster/render.qr.property.test.ts`: random strings (ASCII and non-ASCII, 1 to 300 bytes) in a `qrCode` Part, `qrModuleDots` 1 to 4, laid out, rendered, converted to RGBA and read with `jsqr`; the result equals the input. Also checks the symbol size and the Quiet_Zone
    - **Property 9: A QR code decodes to its text**
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4**

  - [x] 9.3 Write the render unit tests and the source scan
    - File: `kit/core/test/raster/render.unit.test.ts`: `unknown-font` for a 10 by 20 font; `invalid-profile` carrying the field; `item-out-of-bounds` naming the item index; bars and rules as solid rectangles; a `cut` item draws nothing; a text item with `bold: true` has more ink than one without
    - File: `kit/core/test/raster/source-scan.unit.test.ts`: no file under `kit/core/src/raster/` contains `document.`, `window.`, `canvas`, `OffscreenCanvas`, `node:`, `fs`, `net`, `usb` or `bluetooth` as an import or a global use, and none imports a Transport
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 7.4, 7.5, 18.3_

  - [x] 9.4 Implement `kit/core/src/raster/render.ts`
    - `render` and `pageHeightDots` as in the design; one `ImageCache` per call; return the first error; check each item's box before drawing it
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [ ] 10. Checkpoint - Ensure all tests pass
  - Check that `kit/core/src/raster/render.ts`, `image.ts` and `qr.ts` exist and export `render`, `drawImageItem` and `drawQrItem`
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [ ] 11. Define the Device_Profile and the Driver contract
  - [ ] 11.1 Write the profile and job-check tests
    - File: `kit/core/test/raster/profile.property.test.ts`: mutate one field of a valid Device_Profile out of range per run (`driver`, `cutter`, `bandRows`, `tearFeedMm`, `drawerOff`, and each `printer` field) and assert the failure names it (`printer.<field>` for printer fields); an omitted `escpos` gets the defaults. **Property 20: A Device_Profile names its first bad field. Validates: Requirements 8.2, 8.3, 8.4, 8.5**
    - File: `kit/core/test/raster/profile.unit.test.ts`: `PROFILE_58MM` and `PROFILE_80MM` validate, have widths 384 and 576, `bodyFont`, 8 dots per mm, a `full` cutter and the `png` driver; a profile holds only JSON data (round-trips through `JSON.parse(JSON.stringify(...))` except for `font.characters`, which is a Set and is checked separately)
    - File: `kit/core/test/raster/job.unit.test.ts`: `checkJob` returns `empty-job` for no Receipt and `invalid-bitmap` with the Receipt index for a bad one
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 11.1, 11.2_

  - [ ] 11.2 Implement the profile and the contract
    - `kit/core/src/raster/profile.ts`: `DeviceProfile`, `NormalizedDeviceProfile`, `validateDeviceProfile`, `PROFILE_58MM`, `PROFILE_80MM`
    - `kit/core/src/raster/driver.ts`: `Job`, `DecodedReceipt`, `EncodeResult`, `DecodeResult`, `Driver`, `checkJob`. Types and the shared check only; no Driver and no `getDriver` here
    - _Requirements: 7.1, 7.2, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 11.1, 11.2_

- [ ] 12. Encode ESC/POS raster
  - [ ] 12.1 Write the encoder tests and the byte parser
    - File: `kit/core/test/raster/escpos-parse.ts`: a small test-only parser, written from the byte table in the design and not from the encoder, that lists commands (`init`, `drawer`, `band` with its header fields and data length, `cut`, `feed`) with their offsets, so tests count commands and never search raw bytes
    - File: `kit/core/test/raster/escpos.bands.property.test.ts`: every header has `m = 0`, `xL + 256 * xH = width / 8`, `yL + 256 * yH` at most Band_Rows, and exactly `x * y` data bytes; all Bands of a Receipt but the last hold exactly Band_Rows rows; row counts add up to the Bitmap height; `bandRows` from 1 to 600 and any `bandLimit`. **Property 13: Every band header matches its payload. Validates: Requirements 9.1, 9.2, 9.3**
    - File: `kit/core/test/raster/escpos.cut.property.test.ts`: for Jobs of 1 to 5 Receipts, `full` gives N `GS V 0` and no `GS V 1`, `partial` the reverse, `none` gives none and N Tear_Lines with feeds that add up to `round(tearFeedMm * dotsPerMm)`, each from 1 to 255. **Property 14: Exactly one cut per receipt. Validates: Requirements 10.4, 10.5, 10.6, 10.8**
    - File: `kit/core/test/raster/escpos.job.property.test.ts`: starts with `1B 40`; one `init`; the `drawerOff` bytes once, right after it; no `ESC p` command (include a Bitmap whose raster bytes contain `1B 70` and check it is not counted); Receipts in input order. **Property 15: Job structure. Validates: Requirements 10.1, 10.2, 10.3, 10.7**
    - File: `kit/core/test/raster/escpos.reject.property.test.ts`: wrong width, invalid Bitmap, a head width that is not a multiple of 8 and an empty Job each return the matching code with the Receipt index and no bytes; a Job where only the last Receipt is wrong returns no bytes. **Property 16: What cannot print faithfully is refused. Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5, 11.6**
    - File: `kit/core/test/raster/escpos.unit.test.ts`: byte-exact output for a 16 by 2 Bitmap with `full`, with `partial` and with `none`; band split of a 600-row Bitmap at 255 gives 255, 255 and 90 rows
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

  - [ ] 12.2 Implement `kit/core/src/raster/escpos-encode.ts`
    - `encodeEscpos(job, profile)` and `tearLineBitmap(width)` as in the design; check everything first and only then build bytes, so a failure returns no bytes
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [ ] 13. Decode ESC/POS and prove the round trip
  - [ ] 13.1 Write the round-trip and decoder tests
    - File: `kit/core/test/raster/escpos.roundtrip.property.test.ts`: Jobs of 1 to 5 random Bitmaps `printHeadWidth` wide (a multiple of 8) and 1 to 700 rows; with `full` and `partial`, decode returns equal Bitmaps; with `none`, each Bitmap followed by `tearLineBitmap`, `ended` equal to `feed`, `feedDots` equal to the sum of the feeds. **Property 11: ESC/POS encode then decode returns the original. Validates: Requirements 9.3, 9.4, 10.4, 10.5, 13.1, 13.6**
    - File: `kit/core/test/raster/escpos.decode.property.test.ts`: random byte arrays, and valid output cut at any length or changed at one byte; `decode` returns a result and does not throw; a cut-off Job gives `malformed-escpos` with an offset inside the input; a missing `drawerOff` gives `malformed-escpos`. **Property 17: Decoders reject bad bytes and never throw (ESC/POS part). Validates: Requirements 13.2, 13.3, 13.4**
    - File: `kit/core/test/raster/fault.property.test.ts`: wrap the real Driver's `encode` in the test so that it changes the output in each of the six ways in Requirement 16.2, and assert `roundTrip` returns `ok: false` for each, and `ok: true` for the real Driver. The wrappers live only in this test file. **Property 18: A broken encoder fails the round trip. Validates: Requirements 16.1, 16.2, 16.3**
    - _Requirements: 9.3, 9.4, 10.4, 10.5, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 16.1, 16.2, 16.3_

  - [ ] 13.2 Implement the decoder and the Driver
    - `kit/core/src/raster/escpos-decode.ts` from the byte table in the design, not by reading the encoder; `kit/core/src/raster/escpos.ts` exporting `escposDriver`; `kit/core/src/raster/round-trip.ts` exporting `roundTrip`
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 16.1_

- [ ] 14. Implement the PNG Driver and the Driver registry
  - [ ] 14.1 Write the PNG and contract tests
    - File: `kit/core/test/raster/png.roundtrip.property.test.ts`: random Bitmaps of any size from 1 to 600 wide and 1 to 300 high; decode equals the input; encoding twice gives equal bytes; a Job of N Receipts gives N outputs in order; the `cutter` and `escpos` settings change nothing; `decode` of random bytes returns `malformed-png` and does not throw. **Property 12: PNG encode then decode returns the original. Validates: Requirements 12.1, 12.2, 12.3, 13.1**
    - File: `kit/core/test/raster/driver.contract.property.test.ts`: the same suite runs for `escposDriver` and `pngDriver` through `getDriver`: equal output for equal input, inputs unchanged, a `Result` returned and never a throw, `driver.id` equals the id, an unknown id gives `unknown-driver`. **Property 19: Both Drivers meet one contract. Validates: Requirements 7.1, 7.2, 7.3, 7.6**
    - _Requirements: 7.1, 7.2, 7.3, 7.6, 12.1, 12.2, 12.3, 12.4, 13.1_

  - [ ] 14.2 Implement `kit/core/src/raster/png.ts` and `kit/core/src/raster/drivers.ts`
    - `pngDriver` through `fast-png`, 1-bit greyscale if the library can write it and otherwise 8-bit with 0 and 255; the Decoder accepts both; `getDriver` is the one place that imports both Drivers
    - _Requirements: 7.3, 12.1, 12.2, 12.3, 12.4, 13.1_

- [ ] 15. Checkpoint - Ensure all tests pass
  - Check that `kit/core/src/raster/escpos.ts`, `png.ts`, `drivers.ts`, `profile.ts` and `round-trip.ts` exist and export `escposDriver`, `pngDriver`, `getDriver`, `validateDeviceProfile` and `roundTrip`
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [ ] 16. Add the sample receipt and the golden images
  - [ ] 16.1 Write the golden test harness
    - File: `kit/core/test/raster/golden.helpers.ts`: `expectGolden(name, bitmap)` reads `kit/core/test/raster/golden/<name>.png` with the PNG Driver's decoder, compares with `diffBitmaps`, and fails with the count and first differing dot; with `UPDATE_GOLDEN=1` it writes the file instead; with a missing file and no `UPDATE_GOLDEN` it fails naming the file
    - File: `kit/core/test/raster/golden.test.ts`: cases `receipt-58mm`, `receipt-80mm` (the sample document through `layout` and `render`), `image-flat`, `image-lineart`, `image-photo`, `bold-body`, `bold-small` (`M m W w`, regular above bold), `qr`, `styles` (bold, slant, underline, inverse and scale 2 through `drawText`)
    - File: `kit/core/test/raster/golden.harness.unit.test.ts`: a changed dot is reported with its position; a missing file fails; `UPDATE_GOLDEN` unset never writes
    - **Validates: Requirements 14.1, 14.2, 14.3, 14.4**
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 15.4_

  - [ ] 16.2 Write the sample document
    - `kit/core/scripts/sample-document.ts` exports `sampleDocument` (a `ReceiptDocument`) with bold text, a wrapped paragraph, a table with a header and footer, a bar run with a negative value, a QR code, one image of each Image_Kind (small PNGs built in the file with `fast-png`: a gradient photo, a black and white logo, a nearly white drawing) and a cut. Validate it with `validate` in a unit test, and check it lays out with both presets without a `qr-unfit` or `part-removed` note
    - _Requirements: 15.4_

  - [ ] 16.3 Generate and check the golden images
    - Run `UPDATE_GOLDEN=1 pnpm vitest run kit/core/test/raster/golden.test.ts` once, then `pnpm test` without it, and commit the PNGs
    - Open each golden PNG with the image viewer. Confirm the text is readable, the QR code is a sharp black and white pattern, the nearly white drawing is mostly white, and no image is a black slab. If any is wrong, fix the code and not the golden, and if it cannot be fixed, stop and say why
    - _Requirements: 14.1, 14.2, 5.7_

- [ ] 17. Add the sample script
  - [ ] 17.1 Write the script test
    - File: `kit/core/test/raster/sample-script.test.ts`: run the script with `node --import ./kit/core/scripts/register.mjs kit/core/scripts/render-sample.ts` and `SAMPLE_OUT_DIR` set to a temp folder; assert exit code 0, that both PNGs exist, decode to widths 384 and 576, and match the golden `receipt-58mm` and `receipt-80mm` dot for dot; with a broken output folder (a path under a file) assert a non-zero exit code and a message on stderr
    - _Requirements: 15.1, 15.2_

  - [ ] 17.2 Implement the script
    - If `kit/core/scripts/register.mjs` and `resolve-ts.mjs` are not there, create them: `register.mjs` calls `register("./resolve-ts.mjs", import.meta.url)` from `node:module`, and `resolve-ts.mjs` retries a failed relative `.js` import as `.ts`
    - `kit/core/scripts/render-sample.ts`: for `PROFILE_58MM` and `PROFILE_80MM`, `layout`, `render`, the `png` Driver, write `receipt-58mm.png` and `receipt-80mm.png` into `SAMPLE_OUT_DIR` or `kit/core/out/raster/`, print path and size in dots, exit non-zero with the Raster_Error message on a failure
    - Add `"sample:raster": "node --import ./kit/core/scripts/register.mjs kit/core/scripts/render-sample.ts"` to the root `package.json`
    - _Requirements: 15.1, 15.2, 15.3_

- [ ] 18. Export the public API
  - [ ] 18.1 Write the export test
    - File: `kit/core/test/raster/exports.unit.test.ts`: import from `kit/core/src/index.ts` and assert `render`, `getDriver`, `escposDriver`, `pngDriver`, `bodyFont`, `smallFont`, `validateDeviceProfile`, `PROFILE_58MM`, `PROFILE_80MM`, `createBitmap`, `checkBitmap`, `diffBitmaps`, `drawText` and `roundTrip` are defined, and use the public types (`Bitmap`, `Driver`, `Job`, `DeviceProfile`, `RasterError`, `TextStyle`) in a type-only check
    - _Requirements: 17.3_

  - [ ] 18.2 Add the exports
    - Export those names and types from `kit/core/src/raster/index.ts` and re-export them from `kit/core/src/index.ts`, alongside the existing exports
    - _Requirements: 17.3_

- [ ] 19. Final checkpoint - Ensure all tests pass
  - Check that these exist: `kit/core/src/raster/render.ts`, `escpos.ts`, `png.ts`, `drivers.ts`, `profile.ts`, `fonts/faces.ts`, `fonts/data/LICENSE-spleen`, `kit/core/scripts/render-sample.ts`, and the golden PNGs listed in Requirement 14.1; and that `kit/core/src/index.ts` exports `render`, `getDriver`, `bodyFont` and `PROFILE_58MM`
  - Run `pnpm test`, then `pnpm sample:raster`, and check that `kit/core/out/raster/receipt-58mm.png` and `receipt-80mm.png` exist and that `git status --short` does not list `kit/core/out/`
  - If any test fails, a command fails, or a file or export is missing, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task references specific requirements for traceability
- This spec changes layout in one place only: the optional `image` field on `PlacedItem` (task 2). Every other layout file stays as it is
- `UPDATE_GOLDEN=1` is for task 16.3 only. Never set it to make a failing golden pass
- No Transport is built here. Nothing in `kit/core/src/raster/` opens a device, a socket or a file

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["4.1", "4.2"] },
    { "id": 4, "tasks": ["4.3"] },
    { "id": 5, "tasks": ["5.1", "5.2", "5.3"] },
    { "id": 6, "tasks": ["6"] },
    { "id": 7, "tasks": ["7.1", "7.2", "7.3"] },
    { "id": 8, "tasks": ["8.1", "8.2"] },
    { "id": 9, "tasks": ["9.1", "9.2", "9.3", "9.4"] },
    { "id": 10, "tasks": ["10"] },
    { "id": 11, "tasks": ["11.1", "11.2"] },
    { "id": 12, "tasks": ["12.1", "12.2"] },
    { "id": 13, "tasks": ["13.1", "13.2"] },
    { "id": 14, "tasks": ["14.1", "14.2"] },
    { "id": 15, "tasks": ["15"] },
    { "id": 16, "tasks": ["16.1", "16.2"] },
    { "id": 17, "tasks": ["16.3"] },
    { "id": 18, "tasks": ["17.1", "17.2"] },
    { "id": 19, "tasks": ["18.1", "18.2"] },
    { "id": 20, "tasks": ["19"] }
  ]
}
```
