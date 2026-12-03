# Design: Lining figures in all serif text

## Cause

`place` in `kit/core/src/raster/type/typeface.ts` uses `LINING_FIGURES` only when `smallCaps` is on.

## Change

- In `place`, a digit in `serif` or `serif-italic` always takes its glyph from the mapped face. The scale is `size / 1000` times the ratio of the two faces' cap heights, times `SMALL_CAP_SCALE` when `smallCaps` is on.
- Every caller goes through `place` (`drawType`, `measureType`, `typeBitmap`, so `setLine`, `setBlock`, `wrapLines`, the story receipt's `textRow` and `wrap`), so measuring and drawing agree and no caller changes.
- Digits are cap height, not x-height. Lining figures stand at cap height in running text, and at cap height a "1" cannot be taken for an old style "I" at small size, because the "1" has a flag and no foot serif.

## Correctness properties

**Property 1: Lining.** For `serif` and `serif-italic` at 15, 19, 24 and 36 dots, every digit, with and without small capitals, differs from the glyph the face itself holds for it. _Checks expected behaviour 1._

**Property 2: Height.** Each digit's ink stands within one dot of the ink of a capital "H" of the face (of a small capital "x" in small capitals) at that size. The "1" is not the "I". _Checks expected behaviour 2._

**Property 3: Nothing else moves.** A line with no digit is drawn and measured as before, and the faces `headline`, `headline-sturdy` and `blackletter` are unchanged. _Checks unchanged behaviour._

**Property 4: The paper keeps its limits.** The Morning Paper and the Daily Haunt with a news line with a year and a story with digits are under 35 cm and inside the ink limit at 80 and 58 mm. _Checks expected behaviour 3 and 4._

## Choices

- Fjalla One at cap height, as the small capital labels already do. It is already in the kit with its licence.
- Goldens are redrawn only when a digit is in them (listed in the record).
