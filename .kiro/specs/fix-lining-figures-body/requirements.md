# Bugfix Requirements: The old style 1 still reads as an I in body text

## Introduction

`fix-lining-figures` gave small capital labels lining figures. Everywhere else the serif (IM Fell English) still draws its own old style figures, where "1" is a short stroke with serifs, the same shape as a capital "I". "In 1945" in the Morning Paper's news, a year in a story, or a number on a story receipt reads as "In I945". Tony asked for lining digits wherever the serif is drawn.

## Current behaviour

- `place` in `kit/core/src/raster/type/typeface.ts` takes a digit from the serif's own glyphs unless `smallCaps` is on.

## Expected behaviour

1. WHEN text is set in `serif` or `serif-italic`, THE kit SHALL draw each digit 0 to 9 as a lining figure from `headline-sturdy` (Fjalla One, licence in `kit/core/src/raster/type/fonts/fjalla-one/OFL.txt`), with or without small capitals.
2. A lining figure SHALL stand as tall as a capital of the serif at that size (as a small capital at the small capital size), within one dot, so lines do not look uneven.
3. This SHALL hold for every place the serif is drawn: the Morning Paper's story and news text, italic lines, riddle and other text, and the story receipts at 80 and 58 mm.
4. The ink limit, the 35 cm limit of the Morning Paper at both widths and both editions, and all other tests SHALL still hold.

## Unchanged behaviour

- Letters, punctuation, and every line with no digit: same dots and same width.
- Faces other than `serif` and `serif-italic`.
- Digits in small capitals: as `fix-lining-figures` made them. This spec replaces that spec's statement that digits outside small capitals keep the old style figures.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 2 | `kit/core/test/raster/lining-figures-body.unit.test.ts` (Properties 1, 2) |
| 3 | `kit/core/test/raster/lining-figures-body.unit.test.ts` (Property 3), `apps/brief/test/receipt/lining-figures-paper.unit.test.ts` |
| 4 | the full `pnpm test`, the app golden tests, `apps/brief/test/receipt/budget-build.property.test.ts` |
