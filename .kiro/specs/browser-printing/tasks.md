# Implementation Plan: Browser Printing

## Overview

All code goes in `kit/web/` (TypeScript). The core is in `kit/web/src/`, the DOM glue in `kit/web/src/dom/`, the Vue components in `kit/web/src/vue/`, tests and the fake USB device in `kit/web/test/`, the demo in `kit/web/demo/`. It imports `@tickertape/core` by package name and reuses `layout`, `render`, `getDriver`, `escposDriver`, `pngDriver`, `roundTrip`, `validateDeviceProfile`, `PROFILE_58MM` and `PROFILE_80MM`. It does not copy them. The only change to `kit/core` is an `exports` field in `kit/core/package.json` (task 1).

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: browser-printing, Property N: ...` tag on each. A property tested in two files carries the same `Property N:` tag in both, never `Property N (first part):`. Keep generated Bitmaps at or under 600 dots wide and 300 rows so 100 runs stay fast. No test may use a real printer, a browser or the network. Time is a fake `Clock`, never a real wait.

Every test task is required. Within each task the test sub-tasks come first and sit in the same wave as, or an earlier wave than, the code they check.

Run `pnpm test` from the repo root for every checkpoint.

## Tasks

- [x] 1. Set up the `kit/web` package
  - [x] 1.1 Write the package tests
    - File: `kit/web/test/package.unit.test.ts`: `import { layout } from "@tickertape/core"` resolves and is a function; `kit/web/package.json` has `exports` for `.`, `./dom` and `./vue`, lists `vue` as an optional peer dependency and not as a dependency, and lists `@tickertape/core`, `vue`, `@vue/server-renderer`, `vite` and `fast-check` somewhere; `NOTICE` mentions each new runtime or bundled dependency
    - File: `kit/web/test/source-scan.unit.test.ts`: no file under `kit/web/src/` outside `dom/` and `vue/` contains `from "vue"`, `document.`, `window.`, `navigator`, `localStorage`, `HTMLCanvasElement`, `new Blob` or `createObjectURL`; `kit/web/src/vue/` files import `vue` and the core only, and nothing from `kit/web/src/dom/`; the test lists the files it scanned and fails if that list is empty
    - The scan also finds no `fetch(`, `XMLHttpRequest` or `WebSocket` in `kit/web/test/`, so no test reaches the network
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 18.3_

  - [x] 1.2 Add the exports to core and set up the package
    - In `kit/core/package.json` add `"exports": { ".": "./src/index.ts" }` and change nothing else in `kit/core`
    - In `kit/web/package.json` add `exports` (`.` to `./src/index.ts`, `./dom` to `./src/dom/index.ts`, `./vue` to `./src/vue/index.ts`), `dependencies` with `@tickertape/core` as `workspace:*`, `peerDependencies` and `peerDependenciesMeta` for `vue` `^3.5.0` (optional), `devDependencies` for `vue`, `@vue/server-renderer`, `vite`, `fast-check`, `typescript` and `vitest`, and the scripts `test`, `typecheck`, `demo:dev` and `demo:build`
    - Install with `pnpm install` and commit the updated `pnpm-lock.yaml`. If the install fails, or a package has no types, stop and say why
    - Create `kit/web/src/index.ts` exporting nothing yet (a comment says what will go in it), and `kit/web/src/dom/index.ts` and `kit/web/src/vue/index.ts` the same. Remove `kit/web/src/.gitkeep`
    - Keep the root `vitest.config.ts` as it is. It already includes every `*.test.ts` and runs in Node. If `pnpm vitest run kit/web` does not find the tests, stop and say why
    - _Requirements: 1.1, 1.3, 1.4, 18.3_

  - [x] 1.3 Record the licences
    - In `NOTICE`, add one entry each for `vue`, `@vue/server-renderer`, `vite` and `fast-check`: name, version from the lock file, licence name as given in the package's own `package.json`, and its project URL. Mark the ones used only by tests or by the demo build
    - _Requirements: 1.6_

- [x] 2. Build the job machine, the Transport contract and the chunk splitter
  - [x] 2.1 Write the job and chunk tests
    - File: `kit/web/test/job.done.property.test.ts`: random event sequences (including illegal ones) from `initialJob()`; `step` never throws; `done` appears only after `start`, `drawn` N, then exactly N `chunkAccepted` with no refusal, cancellation or `drawFailed` before the last. **Property 1: A job is done only when every chunk was accepted. Validates: Requirements 3.1, 3.3, 3.4, 3.7, 3.8**
    - File: `kit/web/test/job.final.property.test.ts`: from `done`, `failed` and `no-printer-chosen`, every event returns an equal state; `chooserCancelled` never gives `failed`; `chunkRefused` never gives `no-printer-chosen`. **Property 2: Failed, done and no printer chosen are final. Validates: Requirements 3.5, 3.6**
    - File: `kit/web/test/chunks.property.test.ts`: byte arrays of 1 to 20,000 bytes and `chunkBytes` of 1 to 5,000: each chunk at most `chunkBytes`, all but the last exactly that, concatenation equals the input; zero, negative, fractional `chunkBytes` and empty bytes give a failure. **Property 3: Chunks rebuild the bytes. Validates: Requirements 2.4, 2.5**
    - File: `kit/web/test/transport.encode.property.test.ts`: for both Web_Device_Profiles at widths 384, 512 and 576, `toEscposProfile` gives `driver` `escpos-raster`, and `escposDriver.encode` of a random Bitmap of that width starts with `1B 40`. **Property 4: Printing always uses ESC/POS. Validates: Requirement 2.6**
    - File: `kit/web/test/transport.unit.test.ts`: the five Failure_Reasons exist as a list; a `Transport` made by hand type-checks; `toEscposProfile` of `PROFILE_80MM` has `driver` `escpos-raster` while `PROFILE_80MM.driver` is still `png`
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [x] 2.2 Implement `kit/web/src/job.ts` and `kit/web/src/transport.ts`
    - `JobState`, `JobEvent`, `initialJob`, `step` as in the design; `Transport`, `OpenResult`, `SendResult`, `FailureReason`, `WebError`, `splitChunks`, `toEscposProfile`
    - Export them from `kit/web/src/index.ts`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [x] 3. Add the device profiles, the saved settings and the browser check
  - [x] 3.1 Write the profile, settings and support tests
    - File: `kit/web/test/profile.property.test.ts`: for both Web_Device_Profiles and widths 384, 512 and 576, `withPrintWidth` succeeds, sets `paperWidth` and `printHeadWidth` to the width, and `validateDeviceProfile` accepts the result with its `web` block removed; any other width fails naming `printWidth`; `munbyn-itpp047` has `escpos-raster`, `usb`, a `full` cutter, `paperMm` 80, width 576, `chunkBytes` 4096 and `feedDotsPerSecond` 2400. **Property 23: Every profile validates at every width. Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**
    - File: `kit/web/test/settings.property.test.ts`: random profiles round-trip through an in-memory `StorageLike` under `tickertape:printer:1`; a second handle on the same data sees the value; an old `paper:device` is carried over first, then `stories:device`, and both are removed; a shared key beats an old key; stored text that is not JSON, has wrong types or a width of 500 gives the fallback; a storage whose `setItem` throws does not throw out of `saveSettings`. **Property 22: One shared setting. Validates: Requirements 4.3, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11**
    - File: `kit/web/test/support.property.test.ts`: random `env` objects; `canPrint` is true only with `usb` present and `isSecureContext` true; never throws. **Property 24: Only a browser that can print is offered a printer. Validates: Requirement 14.1.** The `controlsVisible` part is tested in task 13
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 14.1, 20.1_

  - [x] 3.2 Implement the device profiles
    - `kit/web/src/profile.ts`: `WebSettings`, `WebDeviceProfile`, `MUNBYN_ITPP047`, `GENERIC_58MM`, `withPrintWidth`. A comment on `chunkBytes` says it is an estimate until the first real print. A comment on `feedDotsPerSecond` (2400 for both profiles) says it is a screen feed speed chosen for a quick feed, not a printer speed, and points to Requirement 20
    - _Requirements: 4.1, 4.2, 4.4, 4.5_

  - [x] 3.3 Implement the saved settings
    - `kit/web/src/settings.ts`: `StorageLike`, `SavedSettings`, `PRINTER_KEY`, `LEGACY_KEYS`, `loadSettings`, `saveSettings`
    - _Requirements: 4.3, 4.6, 4.7, 4.8, 4.9_

  - [x] 3.4 Implement the browser check
    - `kit/web/src/support.ts`: `detectSupport`
    - _Requirements: 14.1_

- [x] 4. Write the screen text as data
  - [x] 4.1 Write the text tests
    - File: `kit/web/test/text.property.test.ts`: for every string in `SCREEN_TEXT`, every error title and every error step, and for `fillText` with random and missing values: no em dash, no en dash, no `!`, no `null`, no `undefined`, no `Error`, no `Exception`, no `{`, no US spelling from the list `center`, `color`, `meter`, `gray`, `favorite`; each Failure_Reason has at least two steps; `mergeText` replaces known keys and ignores unknown ones; a missing value gives the `notAvailable` line. **Property 25: Screen text follows the style rules. Validates: Requirements 15.2, 15.3, 15.5, 15.6**
    - File: `kit/web/test/text.unit.test.ts`: the default table equals the "Screen text" and error tables in `design.md` string for string (the test holds the expected strings itself); `statusPrinting` filled with 40 reads `Printing, 40% sent.`
    - _Requirements: 14.4, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

  - [x] 4.2 Implement `kit/web/src/text.ts`
    - `SCREEN_TEXT`, `ERROR_TEXT`, `mergeText`, `fillText`, and the `ScreenText` and `ErrorTextMap` types. No string for a Control is written anywhere else
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.6_

- [x] 5. Checkpoint - Ensure all tests pass
  - Check that `kit/web/src/job.ts`, `transport.ts`, `profile.ts`, `settings.ts`, `support.ts` and `text.ts` exist and export `step`, `splitChunks`, `MUNBYN_ITPP047`, `loadSettings`, `detectSupport` and `SCREEN_TEXT`, and that `kit/core/package.json` has an `exports` field
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [x] 6. Read the paper from the bytes consumed
  - [x] 6.1 Write the paper tests
    - File: `kit/web/test/arbitraries.ts`: random Bitmaps of widths 384, 512 and 576 (multiples of 8) and 1 to 300 rows, random `bandRows` from 1 to 255, random `drawerOff` bytes of 0 to 3 values
    - File: `kit/web/test/paper.bytes.property.test.ts`: encode with `escposDriver`; for every `consumed` from 0 to the length (all values for jobs under 3,000 bytes, a sample of 200 otherwise): `paperFromBytes` succeeds, rows never decrease, never exceed the height, are 0 below `2 + drawerOff.length`, and equal the height at the full length. **Property 5: The paper never exceeds the bytes consumed. Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5**
    - File: `kit/web/test/paper.prefix.property.test.ts`: the rows returned equal the top rows of the whole Bitmap dot for dot, with `diffBitmaps` from `@tickertape/core`. **Property 6: A part of the paper is a part of the receipt. Validates: Requirement 5.6**
    - File: `kit/web/test/paper.corrupt.property.test.ts`: valid bytes with one byte changed or the end cut, and random bytes: no throw; a failure carries an offset inside the input. **Property 7: Corrupt bytes give a failure and not a throw. Validates: Requirement 5.7**
    - File: `kit/web/test/paper.unit.test.ts`: a job cut in the middle of a Band gives the whole rows sent; a job with `cutter` `full` that has not reached its cut still decodes; a job with `cutter` `none` ends with the tear line rows
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [x] 6.2 Implement `kit/web/src/paper.ts`
    - `paperFromBytes` and `bitmapToRgba` as in the design. The command walker is written from the byte table in the comment of `kit/core/src/raster/escpos-decode.ts`, and decoding is done by `escposDriver.decode` with a copy of the profile whose `cutter` is `none`. It never throws
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 7.7_

- [x] 7. Build the pure helpers: geometry, tiles, reader text, ruler and saving
  - [x] 7.1 Write the helper tests
    - File: `kit/web/test/geometry.property.test.ts`: heights 1 to 12,000, `tileCount` equals `ceil(h / 2000)`, every Tile at most 2,000 rows, Tiles joined equal the Bitmap. **Property 12: Tiles cover the paper exactly. Validates: Requirements 7.4, 7.5, 7.6**
    - File: `kit/web/test/geometry.margins.property.test.ts`: widths {384, 512, 576}, paper {58, 80}, `dotsPerMm` 6 to 12, available pixels 100 to 6,000: `scale` whole and at least 1, the largest that fits (or 1), margins as in the formula; the (80, 576, 8) case gives 32, the (80, 512, 8) case (the MUNBYN at a 512 print width) gives 64 at each side, and the (58, 384, 8) case gives 40. **Property 13: Dots are whole pixels and margins match the profile. Validates: Requirements 7.1, 7.2, 7.3**
    - File: `kit/web/test/rgba.property.test.ts`: `bitmapToRgba` length and pixel values. **Property 14: Dots become black and white pixels. Validates: Requirement 7.7**
    - File: `kit/web/test/ruler.property.test.ts`: `lengthCm`, `inkMetres` and monotonic growth against a plain count. **Property 16: The ruler reads true. Validates: Requirements 10.1, 10.3**
    - File: `kit/web/test/save.property.test.ts`: file names match the pattern and use the UTC date; `saveBytes` hands over bytes equal to the encoded job and they decode to the Bitmap; `savePng` bytes decode with `pngDriver` to the Bitmap; a throwing Downloader gives a failure and no throw. **Property 15: Saved files have the right names and bytes. Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**
    - File: `kit/web/test/reader-text.unit.test.ts`: `readerLines` splits `plainText` on `\n` one line per row; an empty text gives the `receiptNoText` line; a real `layout` of a small document gives its `plainText` lines unchanged
    - _Requirements: 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 8.1, 8.3, 9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.2, 10.3, 10.5_

  - [x] 7.2 Implement the geometry
    - `kit/web/src/geometry.ts`: `TILE_ROWS`, `paperGeometry`, `tileCount`, `tileBitmap` (`bitmapToRgba` is in `paper.ts`, task 6.2); export them from `kit/web/src/index.ts`
    - _Requirements: 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 7.3 Implement the ruler
    - `kit/web/src/ruler.ts`: `rulerReading`; export it from `kit/web/src/index.ts`
    - _Requirements: 10.1, 10.2, 10.3, 10.5_

  - [x] 7.4 Implement the reader text
    - `kit/web/src/reader-text.ts`: `readerLines`; export it from `kit/web/src/index.ts`
    - _Requirements: 8.1, 8.3_

  - [x] 7.5 Implement saving
    - `kit/web/src/save.ts`: `Downloader`, `saveFileName`, `savePng`, `saveBytes`; export them from `kit/web/src/index.ts`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 8. Build the on-screen printer
  - [x] 8.1 Write the Screen_Printer tests
    - File: `kit/web/test/fake-clock.ts`: a `Clock` that resolves at once and adds each sleep to a total
    - File: `kit/web/test/memory-surface.ts`: a `Surface` that records every call, holds each Tile and its visible rows, and gives the joined Bitmap and the total visible rows
    - File: `kit/web/test/screen.ahead.property.test.ts`: random Bitmaps and random chunk sizes; after every `paintTile`, the total visible rows are at most the Paper_Rows of `consumedBytes()`; `shownRows()` never decreases; stopping after K chunks leaves the paper at the rows of those K chunks, below the full height unless the job is complete; corrupt bytes stop the paper and return `draw-failed`. **Property 8: The screen paper never runs ahead of the bytes. Validates: Requirements 6.3, 6.4, 6.5, 6.7**
    - File: `kit/web/test/screen.speed.property.test.ts`: `feedDotsPerSecond` 50 to 5,000; the total slept time equals `height / feedDotsPerSecond` seconds within one step of 16 rows. **Property 9: The paper feeds at the set speed. Validates: Requirements 6.4, 6.11**
    - File: `kit/web/test/screen.dots.property.test.ts`: the joined Tiles equal the original Bitmap dot for dot and `shownRows()` equals its height. **Property 10: The screen shows the dots that would print. Validates: Requirements 6.3, 6.6**
    - File: `kit/web/test/screen.tear.property.test.ts`: `tearOff()` is `false` and changes nothing while a `send` waits; after the paper has stopped (done or failed) it is `true`, calls `detach` once and tells the listeners once; a second call is `false`. **Property 11: Tear-off works only on a stopped slip. Validates: Requirement 6.9**
    - File: `kit/web/test/screen.unit.test.ts`: `open` clears the Surface and the count; the sample receipt from `kit/core/scripts/sample-document.ts` is laid out, rendered and sent at 58 mm and 80 mm, the joined Tiles equal `render()` and `roundTrip` is `ok`; a 5,000 row Bitmap gives three Tiles; `runJob` with the Screen_Printer and no printer connected ends in `done`, and pressing it twice makes two Slips; the same document and profile give the same bytes and the same Tiles on two runs
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 7.4, 7.6, 18.1, 18.5_

  - [x] 8.2 Implement the Screen_Printer, `runJob` and the Surface type
    - `kit/web/src/surface.ts`: `Surface`, `Clock`
    - `kit/web/src/screen-printer.ts`: `createScreenPrinter` as in the design
    - `kit/web/src/run-job.ts`: `runJob` as in the design. The sample document is imported in tests only, never in `kit/web/src/`. The quick feed, `finishFeed` and reduced motion are added in task 8.4
    - Export them from `kit/web/src/index.ts`
    - _Requirements: 2.3, 3.2, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11_

  - [x] 8.3 Write the quick-feed tests
    - File: `kit/web/test/gated-clock.ts`: a `Clock` whose `sleep` never settles and records each call, to show that `finishFeed()` alone ends a wait
    - File: `kit/web/test/screen.skip.property.test.ts`: random Bitmaps, random chunk sizes and a call to `finishFeed()` after the Nth sleep request, where N is drawn from 1 to the number of sleeps the baseline run made (the baseline is run first and its sleeps counted); this call always ends the run, because the skipped run uses the gated clock, so only `finishFeed()` can end a wait; every test run is bounded by a timeout of 5 seconds, and a hang fails it; the no-op points (before `open()`, after `runJob` returns, a second call) are tested by Property 29, not here; the baseline is the same Job run unskipped on the fake `Clock` of `kit/web/test/fake-clock.ts`; the `runJob` result, every `send` result, `consumedBytes()` and the final Tiles equal those of the baseline; a call after `runJob` returns gives `false` and changes nothing; no sleep is requested after the call; every `paintTile` leaves the visible rows at or below the Paper_Rows of the Consumed_Bytes; a call before `open()` does not carry into the next Job. **Property 28: Finishing the feed changes the drawing and nothing else. Validates: Requirements 20.3, 20.4, 20.5, 20.6**
    - File: `kit/web/test/screen.skip-noop.property.test.ts`: `finishFeed()` returns `false` and changes nothing before `open()`, after done, after a failure and on a second call; it returns `true` once for a Job that was feeding. **Property 29: A tap with nothing feeding does nothing. Validates: Requirements 20.6, 20.9.** The USB half of Requirement 20.9 is tested in task 13
    - File: `kit/web/test/screen.reduced.property.test.ts`: with `reducedMotion` returning `true`, the Clock records no sleep, each `send` paints each touched Tile at most once, the bytes, results and final Tiles equal an animated Job; absent or `false` animates; the function is read at `open()` and a change in the middle of a Job does nothing until the next `open()`. **Property 30: Reduced motion never animates. Validates: Requirements 20.7, 20.8**
    - File: `kit/web/test/screen.story.property.test.ts`: a seeded generator makes stories of 1,250 words (words of 3 to 9 letters, sentences of 5 to 20 words, paragraphs of 3 to 8 sentences); each is put in a document of paragraphs, laid out, rendered and sent through the Screen_Printer for both Web_Device_Profiles at their default print widths on the fake Clock; the total sleep equals `height / feedDotsPerSecond` seconds within one step and is 4 seconds or less; both defaults are 2400. Write the measured row counts and seconds into the stage record (task 18). **Property 31: A 1,250 word story feeds in a few seconds. Validates: Requirements 4.4, 20.1**
    - File: `kit/web/test/screen.text-copy.property.test.ts`: `onReady` reports `plainText` before the first `send`, and `readerLines` of it is the same for an animated Job, a skipped Job and a reduced-motion Job. The Control half is tested in task 13. **Property 32: The text copy is there before the paper moves and does not change. Validates: Requirements 8.4, 20.10**
    - _Requirements: 4.4, 8.4, 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8, 20.10_

  - [x] 8.4 Add `finishFeed` and reduced motion to the Screen_Printer
    - In `kit/web/src/screen-printer.ts` add `finishFeed()`, the optional `reducedMotion` option, the `skipping` flag and the `skipped` promise, and race each wait against `skipped`, as the design says. `open()` clears the flag, makes a new promise, and sets the flag WHEN `reducedMotion?.()` is `true`
    - Do not change `kit/web/src/run-job.ts`. The skip must not be visible to it
    - The default `feedDotsPerSecond` is fixed at 2400 by Requirements 4.4 and 20.1. If Property 31 fails, do not change the number or the test: stop, and report the measured seconds for both profiles
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7_

- [x] 9. Build the pretend USB device
  - [x] 9.1 Write the Fake_Usb tests
    - File: `kit/web/test/fake-usb.unit.test.ts`: the chooser cancels when told to; the claim is refused when told to; with `dropAfterBytes` 0, 1 and the last byte, the device holds exactly the bytes up to N, rejects every later write and fires `disconnect`; a slow device waits on the clock for each write; known devices come back from `getDevices()`; the log lists the calls in order; a device with no interface of class 7 and no OUT endpoint can be made
    - _Requirements: 11.3, 11.4, 11.5_

  - [x] 9.2 Implement the `UsbLike` types and the Fake_Usb
    - `kit/web/src/usb-like.ts`: `UsbLike`, `UsbDeviceLike`, `UsbConfigurationLike`, `UsbInterfaceLike`, `UsbAlternateLike`, `UsbEndpointLike`, `UsbFilter`
    - `kit/web/test/fake-usb.ts`: `createFakeUsb` as in the design
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [x] 10. Find the printer over USB
  - [x] 10.1 Write the finder tests
    - File: `kit/web/test/usb.find.property.test.ts`: random lists of known devices (class 7, listed vendor, other) in any order: `findDevice` returns the best ranked device and does not call `requestDevice` when a usable known device exists; with none, one `requestDevice` call with the class filter first and one vendor filter per listed vendor; an empty filter list only with `anyDevice`; a cancelled chooser gives `no-printer-chosen`; a device with no OUT endpoint gives `wrong-device`. **Property 18: Finding a printer follows the order. Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.6**
    - File: `kit/web/test/usb.vendors.unit.test.ts`: every entry in `USB_VENDORS` has a whole `vendorId`, a maker and an evidence note, no ID is listed twice, the IDs are exactly the nine in the design table, and the file holds a comment that they are best-known and not proven; no entry is a MUNBYN ID
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

  - [x] 10.2 Implement the vendor list and the finder
    - `kit/web/src/usb-vendors.ts`: `USB_VENDORS` with the nine IDs in the design table, each with `vendorId`, `maker` and `evidence`. Add a comment that the IDs are best-known and not proven, and that the evidence is from `usb.ids` version 2026.11.25
    - `kit/web/src/usb-find.ts`: `findDevice`, `findEndpoint`
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

- [x] 11. Build the USB Transport
  - [x] 11.1 Write the USB Transport tests
    - File: `kit/web/test/usb.cancel.property.test.ts`: with the Fake_Usb chooser set to cancel, at any point where it is asked, `runJob` ends in `no-printer-chosen`, never `failed`, with nothing written to `console`, and the Job_State is the one that `statusView` (task 13) maps to the text key `statusNoPrinter`; the status line itself is checked in task 13.1. **Property 19: A cancelled chooser is never a failure. Validates: Requirement 13.6**
    - File: `kit/web/test/usb.drop.property.test.ts`: random jobs and every `dropAfterBytes` N from 0 to the byte count: below the byte count, `runJob` ends `failed` and never `done`, the device holds at most N bytes and they are a prefix of the job; at N equal to or above the byte count, it ends `done` with every byte held; a refused claim gives `failed` with `in-use` and no byte written; a rejected `open` gives `in-use`; a `disconnect` during the job gives `unplugged`. **Property 20: A cable pulled halfway is a failed job. Validates: Requirements 13.2, 13.3, 13.4, 13.5**
    - File: `kit/web/test/usb.slow.property.test.ts`: `slowMs` 0 to 50 on the fake Clock; the bytes received equal the encoded job and no two `transferOut` calls overlap. **Property 21: A slow device gets every byte in order. Validates: Requirements 13.1, 13.8**
    - File: `kit/web/test/usb.unit.test.ts`: a short write (`bytesWritten` below the chunk length) fails the job; a status of `stall` fails the job; the device is closed after the last chunk and after a failure, and a throwing `close` does not throw out; a `connect` event after a `disconnect` lets the next job find the device again through `getDevices()`; the configuration is selected only when none is
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9_

  - [x] 11.2 Implement `kit/web/src/usb-transport.ts`
    - `createUsbTransport` as in the design. A rejection is turned into a Failure_Reason at the call. Nothing is logged, and no raw error is kept
    - Export it from `kit/web/src/index.ts`
    - _Requirements: 2.3, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9_

- [x] 12. Checkpoint - Ensure all tests pass
  - Check that `kit/web/src/paper.ts`, `geometry.ts`, `screen-printer.ts`, `run-job.ts`, `usb-find.ts`, `usb-transport.ts` and `usb-vendors.ts`, and `kit/web/test/fake-usb.ts`, exist and export `paperFromBytes`, `createScreenPrinter` (with a `finishFeed` method and a `reducedMotion` option), `runJob`, `findDevice`, `createUsbTransport` and `createFakeUsb`
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input

- [x] 13. Build the views and the Vue Controls
  - [x] 13.1 Write the view and Control tests
    - File: `kit/web/test/views.property.test.ts`: for all inputs to `controlsVisible`: `PrinterConnect` only with a receipt shown and `canPrint`; `BrowserNote` if and only if not `canPrint`; `ErrorNotice` only for `failed`; `SavePng` and `SaveBytes` only with a Slip; `DevRuler` if and only if `developer`, which is false by default; `CONTROL_ORDER` has the ten names in the priority order; `errorView` returns the title and the steps of the design table for each Failure_Reason; `statusView` of a Job ended in `no-printer-chosen` is the `statusNoPrinter` line (the status-line half of Property 19). **Property 17: Developers see the ruler and visitors do not. Validates: Requirement 10.4.** **Property 24: Only a browser that can print is offered a printer. Validates: Requirements 14.2, 14.3.** **Property 26: The Controls show what they should and nothing else. Validates: Requirements 16.1, 16.4, 16.5, 16.8, 14.2**
    - File: `kit/web/test/controls.ssr.property.test.ts`: render each of the ten Controls with `@vue/server-renderer` in every state in the design (every Job_State, every Failure_Reason, `developer` on and off, `visible` on and off, with and without a reading); the HTML has no `null`, `undefined`, `NaN` or empty button; `PrintButton` is disabled for `drawing` and `sending` only; `DevRuler` renders nothing unless `developer`; `ScreenPrinter` marks its canvas area `aria-hidden` and holds every line of `plainText`; `PrinterStatus` shows a line from the text table; the Controls take their words from a merged `text` prop. **Property 27: Rendered Controls never show null or undefined. Validates: Requirements 16.6, 16.7, 16.9, 16.11, 16.13, 8.1, 8.2, 8.3**
    - File: `kit/web/test/controls.unit.test.ts`: the print, connect and save events are emitted with the right payloads, using the Control's `emit` called directly through the component's setup with a stub context; `PaperPicker` emits `change` with the new paper and width; before the first Slip, `PrinterConnect` renders nothing; the `ScreenPrinter` click handler emits `skip` and the Control renders no new button and no text for it; `usePrinting` turns `skip` into `finishFeed()` on a Screen_Printer over a Memory_Surface and the gated clock, and `finishFeed` returns `false` and does nothing when the Transport in use is the Usb_Transport (Fake_Usb), tagged `Property 29:` (its USB half); `usePrinting` passes the `reducedMotion` function it is given, unchanged, to the Screen_Printer, and no file under `src/vue/` imports `browserReducedMotion` or anything from `src/dom/`. The text copy of the `ScreenPrinter` Control holds every line of `plainText` in an animated, a skipped and a reduced-motion state (tag this test `Property 32:` too; it is the Control half)
    - _Requirements: 8.1, 8.2, 8.3, 10.4, 14.2, 14.3, 16.1, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9, 16.10, 16.11, 16.12, 16.13, 16.14, 20.9, 20.10_

  - [x] 13.2 Implement the views
    - `kit/web/src/views.ts`: `CONTROL_ORDER`, `controlsVisible`, `statusView`, `errorView`, `connectView`, `rulerView`
    - _Requirements: 10.4, 14.2, 14.3, 16.1, 16.4, 16.5, 16.8_

  - [x] 13.3 Implement the Controls and the hook
    - `kit/web/src/vue/`: one file for each of the ten Controls, as `defineComponent` with a render function and no template, in the priority order of Requirement 16.1; `use-printing.ts` with `usePrinting` (with `finishFeed`, and an optional `reducedMotion` option passed unchanged to the Screen_Printer); `ScreenPrinter` emits `skip` on a click on the element that holds the Tiles; `index.ts` exports all of them
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9, 16.10, 16.11, 16.12, 16.13, 16.14, 20.9, 20.10_

  - [x] 13.4 Write the package README
    - `kit/web/README.md`: what the package is, the three entries, and the ten Controls in priority order, saying that the first six are the safe minimum, and one short paragraph on the quick feed, the tap that finishes it (`finishFeed`) and reduced motion
    - _Requirements: 16.2, 20.9_

- [x] 14. Add the DOM glue
  - [x] 14.1 Write the DOM glue tests
    - File: `kit/web/test/dom.unit.test.ts`, using hand-made recording objects and no DOM library: `canvasSurface` makes one canvas per Tile, with the Tile width and rows, a whole-pixel CSS size, `image-rendering: pixelated`, and paints pixels equal to `bitmapToRgba`; `browserDownloader` makes a `Blob`, clicks a link with the right name and revokes the URL; `browserStorage` turns a throwing `setItem` into a no-op; `browserEnv` and `browserUsb` read `navigator.usb` and `isSecureContext` from an object they are given and return `undefined` when absent; `browserReducedMotion` with a hand-made `matchMedia` gives `true` for `matches: true`, `false` for `matches: false`, `false` when `matchMedia` is missing and `false` when it throws, and asks for `(prefers-reduced-motion: reduce)`; `canvasSurface` paints only the rows that are new in each `paintTile` call (the recording context sees a dirty rectangle, not the whole Tile)
    - _Requirements: 7.1, 7.6, 9.6, 14.1, 20.8_

  - [x] 14.2 Implement `kit/web/src/dom/`
    - `canvasSurface`, `browserDownloader`, `browserStorage`, `browserUsb`, `browserEnv`, `browserReducedMotion`, each taking the browser object as an argument with the real one as the default, so tests can pass a stand-in. No decision is made here
    - _Requirements: 7.1, 7.6, 9.6, 14.1, 20.8_

- [x] 15. Write the first-real-print checklist
  - [x] 15.1 Write the checklist test
    - File: `kit/web/test/checklist.unit.test.ts`: `kit/web/docs/first-real-print.md` exists, is under 60 lines, and contains `576`, `512`, `Save print file`, `drawer` and the Storage_Key `tickertape:printer`; it has no em dash and no `!`; it says the fake-device tests do not prove the MUNBYN ITPP047
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

  - [x] 15.2 Write `kit/web/docs/first-real-print.md`
    - Short, British English, numbered steps: print the printer's self-test page; read the print width from it as 576 or 512 dots; set it with the Paper picker (or the saved setting `tickertape:printer:1`); print the demo receipt. If the print is garbage: first the width, then the driver (is it ESC/POS raster, not PNG), then the drawer bytes. The cheapest fallback is Save print file, which gives the exact bytes to try another way. A last line says the fake-device tests prove the code and not the MUNBYN ITPP047
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

- [x] 16. Build the demo page
  - [x] 16.1 Write the demo test
    - File: `kit/web/test/demo.build.test.ts`: run `pnpm --filter @tickertape/web demo:build` into a temporary folder (outside the repo, removed afterwards); `index.html` exists, no `src` or `href` in it begins with `http`, `https` or `//`, and no built file contains `fetch(` to another site; the demo source uses `Print receipt` and `Connect a printer` from the text table and the app name `tickertape-demo`; `DevRuler` is enabled only under `import.meta.env.DEV`; the demo source passes `reducedMotion: browserReducedMotion` (from `@tickertape/web/dom`) to `usePrinting` and handles the `skip` event of the `ScreenPrinter` Control by calling `finishFeed`
    - File: `kit/web/test/demo.flow.unit.test.ts`: `kit/web/demo/demo.ts` exports `sampleDocument` and `startDemo(deps)`, where `deps` holds the Surface, the Clock and the `env`. With a Memory_Surface, the fake Clock and an `env` that can print, one call to `print()` leaves a Slip with rows on the Screen_Printer, and `controlsVisible` hides `PrinterConnect` before it and shows it after. With an `env` that cannot print, `PrinterConnect` stays hidden after the Slip. **Validates: Requirements 19.2, 19.3**
    - File: `kit/web/test/readme.unit.test.ts`: `kit/web/README.md` lists the ten Controls in the order of Requirement 16.1 and says the first six are the safe minimum. **Validates: Requirement 16.2**
    - _Requirements: 16.2, 18.4, 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7_

  - [x] 16.2 Write the demo
    - `kit/web/demo/index.html`, `kit/web/demo/demo.ts` (`sampleDocument` and `startDemo`, with no DOM access of its own) and `kit/web/demo/main.ts` (the browser glue that calls `startDemo`), with `kit/web/demo/vite.config.ts` using a relative `base` of `./`. The sample receipt is `sampleDocument`, a small document built in `demo.ts` from the layout parts (a title, a few lines, a bar and a cut). The page uses `usePrinting` and the ten Controls. One click on Print receipt feeds the receipt out on screen, a tap on the paper finishes the feed, the device's reduced-motion setting skips it, and then Connect a printer appears, in a browser that can print. Add `demo:dev` and `demo:build` to `kit/web/package.json` if task 1 did not
    - Run `pnpm --filter @tickertape/web demo:build` and look at the sizes it prints
    - _Requirements: 6.10, 14.2, 18.4, 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7_

- [x] 17. Check the whole package
  - [x] 17.1 Write the coverage check
    - File: `kit/web/test/coverage.unit.test.ts`: every Requirement number from 1 to 20 appears in `.kiro/specs/browser-printing/tasks.md` at least once, every Property number from 1 to 32 appears in a test file under `kit/web/test/` as the exact tag `Feature: browser-printing, Property N:` with the colon, so `Property 1:` is not matched by `Property 10:`, `git diff --name-only master -- kit/core` lists only `kit/core/package.json` when run in a git checkout (the test skips with a stated reason when there is no `master` ref), and no file under `kit/web/` contains an em dash or an exclamation mark in screen text
    - _Requirements: 1.4, 15.5, 18.2_

- [x] 18. Write the stage record
  - [x] 18.1 Add the record
    - File: `records/<date>-browser-printing.md`, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, the task and commit table, what each stage's property tests caught, what surprised us, anything cut and why. Add the measured row counts and feed seconds of the 1,250 word story on 58 mm and 80 mm paper from Property 31. State only what was measured, and label anything else as an estimate
    - _Requirement: none. `.kiro/steering/roadmap.md` asks for one short record at the end of every stage_

- [x] 19. Final checkpoint - Ensure all tests pass
  - Check that these exist: `kit/web/src/index.ts`, `screen-printer.ts`, `usb-transport.ts`, `usb-vendors.ts`, `text.ts`, `views.ts`, `kit/web/src/vue/index.ts`, `kit/web/src/dom/index.ts`, `kit/web/test/fake-usb.ts`, `kit/web/docs/first-real-print.md`, `kit/web/demo/index.html`, `kit/web/demo/main.ts`, and the record in `records/`; that `kit/web/src/vue/index.ts` exports the ten Controls in the priority order; and that `kit/core/package.json` has an `exports` field and nothing else under `kit/core` changed
  - Run `pnpm test`, then `pnpm --filter @tickertape/web demo:build`, and check that the built `index.html` has no address that points to another site and that `git status --short` lists no build folder
  - Say in the run record that the canvas, download and `navigator.usb` code ran only against stand-ins, that nothing was tried in a real browser, and that the fake-device tests do not prove the MUNBYN ITPP047
  - If any test fails, a command fails, or a file or export is missing, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task references specific requirements for traceability
- This spec changes `kit/core` in one place only: an `exports` field in `kit/core/package.json` (task 1). No source file in `kit/core` changes
- Stage 5 and 9 answers (a quick feed, one tap to finish it, reduced motion, the text copy stays) are Requirement 20, tasks 8.3 and 8.4, and the amendments in tasks 3, 13, 14 and 16. Tearing at a single tear line, partial cuts and large text belong to the `stub-additions` spec and are not here
- The first six Controls are the safe minimum. If time runs short, cut from the end of the priority order: `DevRuler`, `PaperPicker`, `SaveBytes`, `SavePng`. The roadmap's cut list puts the ruler and the save-bytes control first
- Real USB may fail on Wednesday evening. The fake device proves the code and not the MUNBYN ITPP047. The screen printer still carries the demo

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "3.1", "3.2", "3.3", "3.4", "4.1", "4.2"] },
    { "id": 2, "tasks": ["5"] },
    { "id": 3, "tasks": ["6.1", "6.2", "7.1", "7.2", "7.3", "7.4", "7.5", "9.1", "9.2", "15.1", "15.2"] },
    { "id": 4, "tasks": ["8.1", "8.2", "10.1", "10.2"] },
    { "id": 5, "tasks": ["8.3", "8.4", "11.1", "11.2"] },
    { "id": 6, "tasks": ["12"] },
    { "id": 7, "tasks": ["13.1", "13.2", "13.4", "14.1", "14.2"] },
    { "id": 8, "tasks": ["13.3"] },
    { "id": 9, "tasks": ["16.1", "16.2"] },
    { "id": 10, "tasks": ["17.1"] },
    { "id": 11, "tasks": ["18.1"] },
    { "id": 12, "tasks": ["19"] }
  ]
}
```
