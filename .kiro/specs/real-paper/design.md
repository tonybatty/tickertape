# Design: Real paper, margins, solid text and plates

## How the kit cuts today

`encodeEscpos` in `kit/core/src/raster/escpos-encode.ts` writes the Bands of a receipt and then `GS V 0` (full cutter) or `GS V 1` (partial). The layout adds `cutterMm` (5 mm) of blank rows to the bottom of the page. That is less than the 15 mm between the knife and the head. There is no feed command before the cut.

Choice: keep `GS V 0`/`GS V 1` and add `ESC J n` feeds before it. `ESC J` is already in the encoder and the decoder. `GS V 66 n` takes its unit from the printer's motion setting, which we cannot read from a browser, so `n` would be a guess in millimetres. `ESC J` counts dots, the same dots the Bands use.

## Bytes

Job head for each receipt: `ESC J 40` (`1B 4A 28`) then the Bands. Job tail: `ESC J 160` (`1B 4A A0`) then `GS V 0` (`1D 56 00`). A feed over 255 dots is split into several `ESC J` commands. The first receipt's head comes after `ESC @` and the drawer bytes.

## Profile fields

`DeviceProfile.escpos.headFeedMm` and `tailFeedMm`, both optional and non-negative. Normalised to 0 by default, so only `MUNBYN_ITPP047` and `GENERIC_58MM` change. They are set there as 5 and 20.

## Decoder

A feed with no rows yet is the head: add to `headFeedDots`, do not set `feeding`. A feed after rows sets `feeding`. A cut after a feed is accepted when the profile has a cutter and ends the receipt as `cut` with `feedDots` the tail. The screen reader `paperFromBytes` reads with `cutter: "none"`, so the tail feed there ends the receipt as a feed with the same Bitmap.

## Text

`place()` in `kit/core/src/raster/type/typeface.ts` is the single point where size is read. It takes `effectiveSize(face, size, smallCaps)`, the larger of `size` and the smallest whole size whose cap height reaches `MIN_CAP_DOTS`. `drawType` and `measureType` both use `place()`, so they agree. `fillContours` is the one threshold; `coverage` defaults to `SMALL_TYPE_COVERAGE` below `SMALL_TYPE_EM` (24).

## Plates

`lineScreen(tone, width, height, lighten, period = 6)`. `makePlate` takes `Treatment.period` and `Treatment.lighten`. `scripts/pictures.ts` gives every 58 mm plate `{ period: PLATE_58_PERIOD, lighten: PLATE_58_LIGHTEN + own lighten }`. 80 mm calls are unchanged. A contact sheet script (`story-library/scripts/contact-sheet.ts`) writes the before and after pictures.

## Correctness properties

- **Property 1: head bytes.** For a real profile at 58 and 80 mm, the bytes after `ESC @` start with `1B 4A 28` and then a Band. Checks 1.1, 1.2, 5.
- **Property 2: tail bytes.** The bytes of each receipt end with `1B 4A A0 1D 56 00`, and the feeds before the cut add up to at least 160 dots. Checks 2.1, 2.2, 2.5.
- **Property 3: other profiles are unchanged.** A profile without the two fields writes the same bytes as before. Checks 1.3, 2.3.
- **Property 4: round trip.** Decoding the job gives the same Bitmap as the input, `headFeedDots` 40 and `feedDots` 160. Checks 3.1 to 3.3, 7.1.
- **Property 5: no tail feed with no cutter.** Checks 2.4.
- **Property 6: text is one bit with one threshold.** Drawing text gives the same dots as thresholding its coverage once; two draws are equal. Checks 4.1, 4.3.
- **Property 7: small type is solid.** Under 24 dots em the default coverage is 0.35, and a hairline of the serif that vanished at 0.5 prints. Checks 4.2.
- **Property 8: 9 dots tall.** Every size the type drawing is given gives a cap height of 9 or more; every text line of both apps at both widths is 9 or more. Checks 5.1, 5.2.
- **Property 9: plates.** Every 58 mm plate is under `MAX_INK_SHARE_58`; 80 mm plates are unchanged; the maker is deterministic. Checks 6.1 to 6.4.
