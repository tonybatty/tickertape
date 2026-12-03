# Design: The old style 1 reads as an I in small capital labels

## Cause

IM Fell English has no lining figures, and `place` in `kit/core/src/raster/type/typeface.ts` draws a digit in small capitals with the face's old style glyph. Measured at 24 dots: the "1" is 10 dots tall with a foot serif, and a small capital "I" is 13 dots tall with the same foot serif. Side by side in "A 1 MINUTE READ" they read alike.

## Change

- `LINING_FIGURES` maps `serif` and `serif-italic` to `headline-sturdy`.
- In `place`, when `smallCaps` is on and the face is in the map, a digit takes its glyph from the mapped face, scaled by `SMALL_CAP_SCALE` times the ratio of the two faces' cap heights, so it stands as tall as a small capital.
- The fix is in the kit, so every small capital label with a digit is fixed at once: the Story dispenser's reading time and running heads, and any Morning Paper label.

## Correctness properties

**Property 1: Lining figures.** For `serif` and `serif-italic` at 15, 19 and 24 dots, every digit in small capitals differs from the face's old style digit, and stands within one dot of the height of a small capital "x"; the small capital "1" is not the small capital "I". _Checks expected behaviour 1, 2._

**Property 2: Nothing else moves.** Letters in small capitals, and digits outside small capitals, are drawn as before; the kit's golden pictures still match. _Checks expected behaviour 3._

## Choices

- Fjalla One (`headline-sturdy`) for the figures: it is already in the kit with its licence, and its figures stay solid at small sizes (it is the face named for figures under 12 dots).
- Only small capitals change. Old style figures read well in running text and are part of the old style look.
