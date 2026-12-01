# Requirements Document

## Introduction

Raster Encoding turns a laid-out `Page` into dots, and turns dots into printer bytes. It has two parts with one clean seam between them: a Bitmap.

- **Drawing.** One function, `render(page, profile)`, turns a `Page` (from the `receipt-layout` spec) into a 1-bit Bitmap. The on-screen preview, the PNG file and the printer all use this one function. It has no DOM dependency and runs in Node.
- **Encoding.** A Driver turns a Bitmap into bytes. Two Drivers share one contract: ESC/POS raster for printing and PNG for the screen. Each Driver comes with a Decoder that turns its bytes back into a Bitmap, so tests can compare dot for dot.

A Driver, a Transport and a Device_Profile are three separate things. A Driver converts a Bitmap into bytes. A Transport moves bytes to a device. A Device_Profile is plain data that names which Driver and Transport to use. This spec builds Drivers and the Device_Profile. It builds no Transport.

The code lives in `kit/core/src/raster/`, next to `kit/core/src/layout/`. It reads the real `Page`, `PlacedItem`, `Font`, `PrinterProfile` and `NormalizedProfile` types exported by `kit/core/src/layout/types.ts`, and `ImageData` from `kit/core/src/types.ts`. It does not redefine them.

Conventions used in this document:

- A dot is one pixel of the printer's print head. Every size and position is a whole number of dots.
- Ink is a dot that prints black. In a Bitmap, ink is 1 and paper is 0.
- The Print_Head_Width is `PrinterProfile.printHeadWidth`. A Page is laid out on paper centered on the head, and `Placed_Item` x values already include the Placement_Offset (see `assemblePage`). A rendered Bitmap is therefore exactly Print_Head_Width dots wide.
- `StyledRun` is exactly `{ text, bold }`. A document cannot ask for slant, underline, inverse or larger text, so the Text_Styler offers them as a drawing function that tests and later features call, and `render` draws only what a `Page` contains.
- `PlacedItem` kinds are `text`, `rule`, `bar`, `image`, `qr` and `cut`. Layout today produces no `rule` items, but `render` draws them.

## Glossary

- **Renderer**: The function `render(page, profile)` that draws a Page into a Bitmap.
- **Bitmap**: `{ width, height, data }`. `data` is a `Uint8Array` with one bit per dot, most significant bit first, each row padded with zero bits to a whole byte. Ink is 1.
- **Face**: A bitmap font ready to draw: a glyph table plus a `Font` value. There are two: Body_Face and Small_Face.
- **Body_Face**: Spleen 12x24, cell 12 by 24 dots.
- **Small_Face**: Spleen 8x16 glyphs set in a 9 by 17 cell, one blank column on the right and one blank row at the bottom. Its column counts match ESC/POS Font B (42 columns at 384 dots, 64 at 576).
- **Glyph_Table**: The glyph bitmaps of one Face, generated from its BDF file.
- **Drawn_Glyph**: A glyph that Spleen does not contain, drawn in code (for example the tick boxes).
- **Text_Styler**: The code that draws one run of text with a style.
- **Text_Style**: `{ bold, slant, underline, inverse, scale }`. `scale` is a whole number of 1 or more.
- **Image_Kind**: The class of an image that decides how it is converted to dots: `flat`, `lineart` or `photo`.
- **Image_Pipeline**: Decode, resample, level, and convert to dots for one image.
- **QR_Drawer**: The code that draws a `qr` Placed_Item.
- **Quiet_Zone**: The 4-module blank border around a QR code. `assemblePage` already counts it in the item's width.
- **Driver**: An object with an `id`, an `encode` function (Bitmaps to bytes) and a `decode` function (bytes to Bitmaps), both following the Driver_Contract.
- **Driver_Contract**: The shared TypeScript interface and result types that both Drivers satisfy.
- **Transport**: Code that moves bytes to a device. Not built here.
- **Device_Profile**: Plain data: a layout `PrinterProfile`, a Driver id, an optional Transport name, and the cutter and ESC/POS settings.
- **Job**: An ordered list of one or more Bitmaps, one per receipt, sent together.
- **Receipt**: One Bitmap in a Job.
- **Band**: One `GS v 0` raster block of at most Band_Rows rows.
- **Band_Rows**: The most rows one Band may have: the smaller of the Device_Profile's `escpos.bandRows` (default 255) and the `PrinterProfile.bandLimit`.
- **Cutter_Mode**: `full`, `partial` or `none`, from the Device_Profile.
- **Tear_Line**: A dashed 8-row Band printed when Cutter_Mode is `none`, so the user can tear the paper against it.
- **Decoder**: The `decode` function of a Driver.
- **Raster_Error**: `{ code, message, receiptIndex? }`. Every failure in this spec is a returned Raster_Error. Nothing here throws on bad input.
- **Golden_Image**: A PNG committed in `kit/core/test/raster/golden/` that a render must match dot for dot.
- **Sample_Script**: The Node script that writes PNGs of a test receipt at 58 mm and 80 mm.

## Requirements

### Requirement 1: Bitmap

**User Story:** As a developer of the preview, the PNG file and the printer path, I want one small Bitmap type with exact bit rules, so that every stage agrees on what a dot is.

#### Acceptance Criteria

1. THE SYSTEM SHALL represent a 1-bit image as a Bitmap whose `data` length is `height * ceil(width / 8)`, with ink as 1, most significant bit first, and every padding bit in a row set to 0.
2. THE SYSTEM SHALL provide `createBitmap(width, height)`, which returns an all-paper Bitmap for a positive whole `width` and `height`.
3. WHEN `width` or `height` is not a positive whole number, or `data` has the wrong length, or a padding bit is 1, THE SYSTEM SHALL make `checkBitmap` return a failure naming which of these is wrong.
4. THE SYSTEM SHALL provide `getDot`, `setDot`, `fillRect`, `blit` and `invertRect`. WHEN a read is outside the Bitmap, THE SYSTEM SHALL return paper. WHEN a write is outside the Bitmap, THE SYSTEM SHALL ignore the part that is outside and keep the padding bits at 0.
5. THE SYSTEM SHALL provide `diffBitmaps(a, b)`, which returns the count of differing dots and the first differing dot as `{ x, y }`. WHEN the sizes differ, THE SYSTEM SHALL report the sizes and no dot.
6. THE SYSTEM SHALL change only the target Bitmap passed to a drawing function and no other input.

### Requirement 2: Fonts

**User Story:** As a developer, I want both faces to come from a known open font with its licence, in cell sizes that match what printers expect, so that layout and rendering agree on columns and characters.

#### Acceptance Criteria

1. THE SYSTEM SHALL include the Spleen 12x24 and 8x16 BDF files unchanged in `kit/core/src/raster/fonts/data/`, and a test SHALL fail WHEN the SHA-256 of either file differs from the checksum recorded next to it.
2. THE SYSTEM SHALL include the Spleen BSD 2-Clause licence text, with the copyright line of Frederic Cambus, in `kit/core/src/raster/fonts/data/LICENSE-spleen` and in `NOTICE`.
3. THE SYSTEM SHALL generate each Glyph_Table from its BDF file with a script, and a test SHALL fail WHEN regenerating a Glyph_Table gives different output from the committed file.
4. THE SYSTEM SHALL provide the Body_Face with a 12 by 24 cell, and the Small_Face with a 9 by 17 cell that holds the unchanged 8x16 glyphs at the top left of the cell.
5. THE SYSTEM SHALL export each Face's `Font` value, typed as the `Font` from `kit/core/src/layout/types.ts`, with `cellWidth` and `lineHeight` equal to the cell size and `characters` equal to the code points that have a glyph in that Face.
6. THE SYSTEM SHALL draw in code any character in the Required_Characters list that Spleen lacks, as a Drawn_Glyph that fills the whole cell of its Face. Required_Characters are the printable ASCII characters, `£ € ° é è ü ‘ ’ “ ” …`, the bullet `•`, and the tick boxes `☐ ☑ ☒ ✓ ✗`.
7. THE SYSTEM SHALL make every Required_Character present in the `characters` of both Faces, including `?` (the layout placeholder) and `…` (the layout Truncation_Marker).
8. THE SYSTEM SHALL keep the Glyph_Tables as plain data with no I/O at run time, so that fonts load in Node and in a browser.

### Requirement 3: Drawing a Page

**User Story:** As a developer, I want one function that draws a Page to dots, so that the preview, the PNG and the printer can never disagree.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `render(page, profile)` that returns `{ ok: true, bitmap }` or `{ ok: false, error }`, where `profile` is a layout `PrinterProfile`.
2. WHEN `render` succeeds, THE SYSTEM SHALL return a Bitmap whose width equals `printHeadWidth` and whose height equals `round(page.totalLengthMm * dotsPerMm)`.
3. THE SYSTEM SHALL draw each `text` Placed_Item as its text from its x and y, one cell per code point, using the Face whose cell size equals `profile.font`, and bold only WHEN the item's `bold` is true.
4. WHEN `profile.font` matches neither Face, THE SYSTEM SHALL return a Raster_Error with code `unknown-font`. WHEN a text item holds a character with no glyph in the Face, THE SYSTEM SHALL return code `unsupported-glyph` naming the character, and SHALL NOT substitute another.
5. THE SYSTEM SHALL draw each `bar` and each `rule` Placed_Item as a solid ink rectangle of the item's box, and SHALL draw nothing for a `cut` item, so that the feed stays blank.
6. WHEN a Placed_Item's box lies partly or wholly outside the Bitmap, THE SYSTEM SHALL return a Raster_Error with code `item-out-of-bounds` naming the item index, and SHALL NOT crop it.
7. WHEN the profile fails `validateProfile`, THE SYSTEM SHALL return a Raster_Error with code `invalid-profile` that carries the failing field.
8. THE SYSTEM SHALL use only code that runs in Node without a DOM: no `document`, `window`, `canvas`, `ImageData` from the DOM, `OffscreenCanvas` or `Image`.
9. THE SYSTEM SHALL NOT throw on any `Page` and profile, SHALL NOT change them, and SHALL return equal Bitmaps for equal inputs.
10. WHEN the same Page is laid out for the Body_Face, THE SYSTEM SHALL render every text item without an `unsupported-glyph` error, and the same for the Small_Face.

### Requirement 4: Text styling

**User Story:** As a developer, I want bold, slant, underline, inverse and larger text drawn in dots, so that styled text is readable on a thermal head and does not blur.

#### Acceptance Criteria

1. WHEN a run is bold, THE SYSTEM SHALL thicken each stroke by one dot to the right, and SHALL add a dot only where the dot to the right is paper and the dot two to the right is also paper, so that two strokes never join and a dot never leaves the cell.
2. FOR each of `M`, `m`, `W` and `w` in each Face, THE SYSTEM SHALL give bold ink coverage greater than regular ink coverage and at most twice regular ink coverage, and no row of the bold glyph SHALL have fewer separate ink runs than the same row of the regular glyph.
3. WHEN a run is slanted, THE SYSTEM SHALL shift each glyph row sideways by `round((midRow - row) / 4)` dots, drawn in dots with no smoothing, where `midRow` is `(lineHeight - 1) / 2`.
4. WHEN a run is underlined, THE SYSTEM SHALL draw a solid line across the whole run, spaces included, `max(1, round(lineHeight / 12))` rows thick, ending at the bottom row of the cell.
5. WHEN a run is inverse, THE SYSTEM SHALL fill each cell of the run with ink and clear the glyph's dots from it.
6. WHEN `scale` is a whole number n above 1, THE SYSTEM SHALL draw every dot as an n by n block, so a cell becomes `n * cellWidth` by `n * lineHeight`. WHEN `scale` is not a whole number of 1 or more, THE SYSTEM SHALL return a Raster_Error with code `invalid-scale`.
7. THE SYSTEM SHALL apply the styles in this order: bold, scale, slant, underline, inverse.
8. THE SYSTEM SHALL provide this styling as `drawText(bitmap, face, x, y, text, style)`, which `render` calls with `{ bold: item.bold === true, slant: false, underline: false, inverse: false, scale: 1 }`.

### Requirement 5: Images

**User Story:** As someone printing a logo or a photo, I want each image converted to dots in the way that suits it, so that a nearly white drawing does not print as a black slab.

#### Acceptance Criteria

1. THE SYSTEM SHALL read an `image` Placed_Item's picture from the `image` field of the item (see Requirement 17), and SHALL read `ImageData.data` as the base64 of a PNG file with 1, 2, 4, 8 or 16 bits per channel, grey, grey with alpha, RGB, RGBA or palette colour, not interlaced.
2. WHEN the PNG cannot be decoded, or its size differs from the declared `width` and `height`, THE SYSTEM SHALL return a Raster_Error with code `image-decode-failed` or `image-size-mismatch`.
3. THE SYSTEM SHALL turn each pixel into one brightness value from 0 to 255, with alpha blended over white, using `0.299 R + 0.587 G + 0.114 B`.
4. THE SYSTEM SHALL resample the whole image to the item's `width` and to `max(1, round(width * imageHeight / imageWidth))` rows, by area averaging when it shrinks and nearest neighbour when it grows, then convert the whole resampled image to dots, and only then take the rows `offsetY` to `offsetY + height`, so that bands of one image join without a seam.
5. THE SYSTEM SHALL classify the resampled brightness values as `flat` WHEN the 1st and 99th percentiles differ by less than 32, as `lineart` WHEN at most 15% of values lie between 64 and 192 (inclusive), and as `photo` otherwise.
6. FOR a `flat` image, THE SYSTEM SHALL print a dot as ink WHEN its brightness is below 128, with no levelling. FOR a `lineart` image, THE SYSTEM SHALL print a dot as ink WHEN its brightness is below the Otsu threshold limited to 64 through 192, with no levelling. FOR a `photo` image, THE SYSTEM SHALL level the brightness with black point `min(p1, 64)` and white point `max(p99, 128)`, then convert to dots with Floyd-Steinberg error diffusion, left to right, top to bottom.
7. WHEN every pixel of an image has brightness of 224 or more, THE SYSTEM SHALL print at most 20% of its dots as ink, and WHEN every pixel is 255, none.
8. THE SYSTEM SHALL give the same dots for the same image, width and kind on every run and every platform.

### Requirement 6: QR codes

**User Story:** As someone printing a payment or ticket code, I want a scannable QR code drawn exactly as layout sized it, with a clear error if the data cannot fit.

#### Acceptance Criteria

1. THE SYSTEM SHALL generate QR codes with a bundled library (`qrcode-generator`) in byte mode, UTF-8, at error correction level L, using the version implied by the item's `modules` (`(modules - 17) / 4`).
2. THE SYSTEM SHALL draw the code with `moduleDots` by `moduleDots` dots per module and the Quiet_Zone included, so that the whole symbol is `(modules + 8) * moduleDots` dots wide and tall, and SHALL draw the rows `offsetY` to `offsetY + height` of it.
3. THE SYSTEM SHALL draw a dark module as ink and a light module, and the Quiet_Zone, as paper.
4. FOR each `data` that fits, THE SYSTEM SHALL draw a code that a QR decoder reads back as exactly `data`.
5. WHEN `data` holds more UTF-8 bytes than version 40 at level L allows (2953), or more than the item's version holds, THE SYSTEM SHALL return a Raster_Error with code `qr-too-much-data` that names the byte count and the limit.
6. WHEN the item's `modules` is not `17 + 4 * v` for a whole `v` from 1 to 40, or the smallest version that holds `data` is larger than the item's version, THE SYSTEM SHALL return a Raster_Error with code `qr-size-mismatch`.

### Requirement 7: Drivers, transports and profiles

**User Story:** As a developer who will add USB, Bluetooth and network transports later, I want drivers, transports and profiles kept apart, so that changing one never touches another.

#### Acceptance Criteria

1. THE SYSTEM SHALL define a Driver_Contract: `encode(job, deviceProfile)` returns `{ ok: true, outputs: readonly Uint8Array[] }` or `{ ok: false, error }`, and `decode(bytes, deviceProfile)` returns `{ ok: true, receipts: readonly DecodedReceipt[] }` or `{ ok: false, error }`.
2. THE SYSTEM SHALL make a Driver a pure function of its inputs: no I/O, no clock, no random values, and no change to its inputs.
3. THE SYSTEM SHALL provide two Drivers with the ids `escpos-raster` and `png`, and a `getDriver(id)` that returns one of them or a Raster_Error with code `unknown-driver`.
4. THE SYSTEM SHALL keep the Device_Profile as plain, JSON-serializable data that names its Driver by id and its Transport by name, and SHALL NOT import or call any Transport.
5. THE SYSTEM SHALL NOT include any code that opens a device, a socket, a file or a port, outside the Sample_Script and the tests.
6. THE SYSTEM SHALL run the same shared contract test against every Driver.

### Requirement 8: Device profile

**User Story:** As someone adding a new printer, I want the whole setup in one data object that is checked up front, so that a wrong value is named before any byte is made.

#### Acceptance Criteria

1. THE SYSTEM SHALL define a Device_Profile with: `name`, `printer` (a layout `PrinterProfile`), `driver` (`escpos-raster` or `png`), optional `transport` (a name only), `cutter` (`full`, `partial` or `none`), and optional `escpos` with `bandRows`, `tearFeedMm` and `drawerOff`.
2. THE SYSTEM SHALL provide `validateDeviceProfile`, which returns the first failing field by name, or the profile with defaults filled in.
3. WHEN `printer` fails `validateProfile`, THE SYSTEM SHALL fail with the field named `printer.<field>`.
4. WHEN `driver` or `cutter` is not one of its values, `bandRows` is not a whole number from 1 to 65535, `tearFeedMm` is not a number of 0 or more, or `drawerOff` is not a list of whole numbers from 0 to 255, THE SYSTEM SHALL fail naming that field.
5. THE SYSTEM SHALL default `bandRows` to 255, `tearFeedMm` to 10, and `drawerOff` to none.
6. THE SYSTEM SHALL provide two preset profiles as data, `PROFILE_58MM` (384 dots, Body_Face) and `PROFILE_80MM` (576 dots, Body_Face), each at 8 dots per mm with a `full` cutter.

### Requirement 9: ESC/POS raster bands

**User Story:** As someone printing a tall receipt, I want it sent in bands that the printer accepts, so that a long receipt prints instead of overflowing a buffer.

#### Acceptance Criteria

1. THE SYSTEM SHALL write each Band as `GS v 0 m xL xH yL yH` followed by the rows, with `m` equal to 0, `xL + 256 * xH` equal to the bytes per row, and `yL + 256 * yH` equal to the rows in the Band.
2. THE SYSTEM SHALL make the length of each Band's row data equal to its bytes per row times its row count.
3. THE SYSTEM SHALL split a Bitmap into Bands of at most Band_Rows rows, in order, with no row left out, repeated or reordered, and every Band but the last holding exactly Band_Rows rows.
4. THE SYSTEM SHALL write the bits of each row as they are in the Bitmap, so ink is 1.

### Requirement 10: ESC/POS jobs, cutting and the drawer

**User Story:** As someone running a shop, I want several receipts in one job, each ended by exactly one cut, and I never want the cash drawer to open by surprise.

#### Acceptance Criteria

1. THE SYSTEM SHALL start a Job with `ESC @` (initialize) once, before anything else.
2. WHEN the Device_Profile has `escpos.drawerOff`, THE SYSTEM SHALL write exactly those bytes once, directly after `ESC @` and before the first Band, and WHEN it has none THE SYSTEM SHALL write nothing for the drawer.
3. THE SYSTEM SHALL NOT write the drawer pulse command `ESC p` anywhere in a Job.
4. WHEN Cutter_Mode is `full` or `partial`, THE SYSTEM SHALL end each Receipt with one cut command, `GS V 0` for `full` and `GS V 1` for `partial`, so a Job of N Receipts holds exactly N cuts.
5. WHEN Cutter_Mode is `none`, THE SYSTEM SHALL write no cut command, SHALL append the Tear_Line to each Receipt as one more Band, and SHALL then write `ESC J n` feeds that add up to `round(tearFeedMm * dotsPerMm)` dots, each `n` from 1 to 255.
6. THE SYSTEM SHALL NOT write a second feed for the cutter: the `cutterMm` feed is already in the Bitmap, because the Page includes it in `totalLengthMm`.
7. THE SYSTEM SHALL write the Receipts of a Job in order, with no byte between the end of one Receipt and the start of the next other than the end-of-receipt commands in this Requirement.
8. WHEN a `cut` Part sits in the middle of a Page, THE SYSTEM SHALL treat it as feed space only, so that cutting happens once per Receipt, at its end.

### Requirement 11: Faithful printing

**User Story:** As someone printing receipts for customers, I want anything that cannot be printed as it is to be refused with a reason, rather than cropped or shrunk without telling me.

#### Acceptance Criteria

1. WHEN a Job holds no Receipt, THE SYSTEM SHALL return a Raster_Error with code `empty-job`.
2. WHEN a Bitmap fails `checkBitmap`, THE SYSTEM SHALL return code `invalid-bitmap` with the Receipt index.
3. WHEN the `escpos-raster` Driver gets a Bitmap whose width differs from `printHeadWidth`, THE SYSTEM SHALL return code `width-mismatch` with the Receipt index, the Bitmap width and the head width, and SHALL NOT crop, pad, centre or rescale it.
4. WHEN `printHeadWidth` is not a multiple of 8, THE SYSTEM SHALL return code `width-not-byte-aligned` and print nothing.
5. WHEN any Receipt in a Job is rejected, THE SYSTEM SHALL return the error and no bytes at all, so a Job never prints half.
6. THE SYSTEM SHALL return the same error for the same input every time, and SHALL NOT throw.

### Requirement 12: PNG driver

**User Story:** As a developer building the preview and goldens, I want the same Bitmap saved as a plain PNG, so that I can open it and diff it.

#### Acceptance Criteria

1. THE SYSTEM SHALL encode each Receipt of a Job as one PNG file in `outputs`, in Job order, as a 1-bit or 8-bit greyscale image of the Bitmap's size with ink as black and paper as white.
2. THE SYSTEM SHALL encode the same Bitmap to the same bytes every time.
3. THE SYSTEM SHALL ignore `cutter` and `escpos` settings, and SHALL accept a Bitmap of any valid size.
4. THE SYSTEM SHALL use a bundled PNG library (`fast-png`) and no Node-only module, so the Driver runs in a browser.

### Requirement 13: Decoders

**User Story:** As a developer testing the encoders, I want to turn bytes back into a Bitmap, so that a test can prove no dot was lost.

#### Acceptance Criteria

1. THE SYSTEM SHALL give each Driver a Decoder that returns one `DecodedReceipt` per Receipt: `{ bitmap, ended, feedDots }`, with `ended` equal to `cut` or `feed` (ESC/POS) or `end` (PNG).
2. THE SYSTEM SHALL decode ESC/POS bytes by reading the commands from the first byte, and WHEN it meets a byte sequence it does not know, a Band whose data is shorter than its header says, or a header that disagrees with the Device_Profile, THE SYSTEM SHALL return a Raster_Error with code `malformed-escpos` and the byte offset.
3. THE SYSTEM SHALL NOT throw for any input bytes.
4. WHEN the Device_Profile has `drawerOff`, THE SYSTEM SHALL require those bytes after `ESC @` and report `malformed-escpos` when they are missing.
5. THE SYSTEM SHALL write the Decoder from the byte format in Requirements 9 and 10 and not from the encoder's code, so that one wrong assumption cannot sit in both.
6. WHEN Cutter_Mode is `none`, THE SYSTEM SHALL decode each Receipt as its Bitmap followed by the Tear_Line rows, with `ended` equal to `feed` and `feedDots` equal to the total of its `ESC J` feeds.

### Requirement 14: Golden images

**User Story:** As a developer, I want committed reference images compared dot for dot, so that a changed font, dither or QR shows up as a failing test.

#### Acceptance Criteria

1. THE SYSTEM SHALL keep Golden_Images in `kit/core/test/raster/golden/` for the sample receipt at 58 mm and 80 mm, and for each Image_Kind, for bold `M m W w`, for a QR code, and for a styled-text sample.
2. THE SYSTEM SHALL compare a render with its Golden_Image by decoding the PNG and calling `diffBitmaps`, and SHALL fail with the count and the first differing dot WHEN they differ.
3. THE SYSTEM SHALL write or replace a Golden_Image only WHEN the environment variable `UPDATE_GOLDEN` is set to `1`, and never on a normal test run.
4. WHEN a Golden_Image is missing and `UPDATE_GOLDEN` is not `1`, THE SYSTEM SHALL fail the test with the missing file's name.

### Requirement 15: Sample script

**User Story:** As a developer, I want a one-line command that writes pictures of a test receipt at both paper sizes, so that I can look at the result without a printer or a browser.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm sample:raster`, which runs a script in Node with no browser, lays out a sample document for `PROFILE_58MM` and `PROFILE_80MM`, renders each, and writes `kit/core/out/raster/receipt-58mm.png` and `kit/core/out/raster/receipt-80mm.png` through the `png` Driver.
2. THE SYSTEM SHALL print the path and the size in dots of each file it writes, and exit with a non-zero code and the Raster_Error message WHEN a step fails.
3. THE SYSTEM SHALL list `out/` in `.gitignore`.
4. THE SYSTEM SHALL build the sample document so that it holds bold text, a table, a bar run, a QR code, an image of each Image_Kind and a cut, and the Golden_Image test for the sample receipt SHALL use the same document.

### Requirement 16: Tests that can fail

**User Story:** As the owner of the encoder, I want proof that the round-trip test notices a broken encoder, so that a green run means something.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `roundTrip(driver, bitmaps, deviceProfile)`, which encodes, decodes and compares with `diffBitmaps`, and returns the first problem it finds.
2. WHEN a test changes the encoder's output in any of these ways, THE SYSTEM SHALL make `roundTrip` report a problem: flip one payload bit, change a Band's row count, change a Band's width bytes, drop a Band, swap two Bands, write the bits least significant first.
3. THE SYSTEM SHALL keep every such change inside tests, and SHALL add no switch, flag or hook for faults to the production code.

### Requirement 17: Layout integration

**User Story:** As a developer, I want the Renderer to depend only on the Page and the profile, so that it needs no second copy of the document.

#### Acceptance Criteria

1. WHEN the layout produces an `image` Placed_Item, THE SYSTEM SHALL set its `image` field to the `ImageData` of the Part, so that a Page holds everything the Renderer needs. `qr` items already hold `data`.
2. THE SYSTEM SHALL add the `image` field to `PlacedItem` as an optional field and change no other field of any layout type, so that the existing layout properties still hold.
3. THE SYSTEM SHALL export `render`, `getDriver`, the Drivers, `bodyFont`, `smallFont`, `validateDeviceProfile`, the preset profiles, the Bitmap functions and the public types from `kit/core/src/index.ts`, alongside the existing exports.

### Requirement 18: Dependencies and portability

**User Story:** As a maintainer, I want few, licensed, pure-JavaScript dependencies, so that the kit stays easy to ship.

#### Acceptance Criteria

1. THE SYSTEM SHALL add `qrcode-generator` and `fast-png` to the `dependencies` of `kit/core/package.json`, and `jsqr` to its `devDependencies`, and list each, with its licence, in `NOTICE`.
2. THE SYSTEM SHALL use no dependency that needs a native build or a DOM.
3. THE SYSTEM SHALL keep Node-only code (file and process access) inside `kit/core/scripts/` and `kit/core/test/`.
