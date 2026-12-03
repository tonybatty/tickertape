# Design: Receipt type and engraving

## Overview

Two small modules in `kit/core`, both pure. The type module turns font outlines into dots. The engraving module draws pictures with lines and joins the one receipt picture through the existing `image` Part. Nothing in `layout`, `render` or the old text drawing is edited. The only edits to existing files are two export lines (`kit/core/src/raster/index.ts`, `kit/core/src/index.ts`), the `NOTICE` file, and the dev dependency.

## Fonts and outlines

| Face id | Font file (folder under `kit/core/src/raster/type/fonts/`) | Licence |
| --- | --- | --- |
| `blackletter` | `unifraktur-maguntia/UnifrakturMaguntia-Book.ttf` | OFL 1.1, reserved name UnifrakturMaguntia |
| `blackletter-heavy` | `unifraktur-cook/UnifrakturCook-Bold.ttf` | OFL 1.1, reserved name UnifrakturCook |
| `headline` | `bebas-neue/BebasNeue-Regular.ttf` | OFL 1.1 |
| `headline-sturdy` | `fjalla-one/FjallaOne-Regular.ttf` | OFL 1.1 |
| `serif` | `im-fell-english/IMFeENrm28P.ttf` | OFL 1.1 |
| `serif-italic` | `im-fell-english/IMFeENit28P.ttf` | OFL 1.1 |

Each folder holds `OFL.txt`, copied unchanged from the Google Fonts repository. The font files are unmodified. The script `kit/core/scripts/generate-outlines.ts` reads them with the dev dependency `opentype.js`, flattens curves, simplifies each outline (tolerance 2 units in a 1000 unit em, 4 for the serif, which is very detailed) and writes `outlines.generated.ts`. The file is plain data, 290 KB, so run time needs no font parser. Because the two blackletter licences reserve their names, the kit's Face ids do not use them and the `NOTICE` file credits them.

Why outlines and not ready-made bitmaps: one size table per size would be large, and the engravings need the same fill code for shapes and letters. Why a script and not a runtime parser: the kit must stay small and the same on every platform.

Choices of font: Oswald and EB Garamond are only on offer as variable fonts, which the outline script cannot read. Bebas Neue (capitals only) is the headline face. Fjalla One has a heavier stroke and is the face for very small figures.

## Type module (`kit/core/src/raster/type/`)

- `fill.ts`: `fillContours(bitmap, contours, coverage = 0.5)`. A scanline fill, non-zero winding, four sub-rows per dot row, exact coverage across the row. A dot is ink when the covered share is at least `coverage`. No grey.
- `typeface.ts`: `typeBitmap`, `drawType`, `measureType`, `fitTypeSize`, `typeSupports`, `TYPE_FACES`, `STURDY_BELOW_DOTS`, `SMALL_CAP_SCALE`. Text is laid out on a baseline from the glyph advances. There is no kerning (shortcut: add kerning if a name plate looks loose). Small capitals are synthesized from the serif's capitals at 0.8 of the size, because none of the fonts has real ones.
- The Bitmap of `typeBitmap` spans the advance width, so ink that overhangs the first or last glyph is clipped.

## Engraving module (`kit/core/src/engraving/`)

- `canvas.ts`: `Box`, seeded `random`, `line`, `arc`, `polyline`, masks from polygons, `outlineOf` (one dot border), `hatchOf` (lines at least `MIN_PITCH` = 3 dots apart, horizontal, vertical or at 45 degrees), `engraveMask` (hide what is behind, outline, lines).
- `weather.ts`: fog, rain, cloud, sun, night sky, sunrise, sunset.
- `haunt.ts`: omens, cockcrow, bat, moon, graveyard, ornament, coffin box.
- `lettering.ts`: `engraveShape`, `engraveLettering`, `fitLettering`.
- `ink.ts`: `inkReport`, `INK_SHARE_LIMIT` (0.35), `BAND_LIMIT_MM` (20).
- `picture.ts`: `pictureOf(bitmap, alignment)` writes a 1-bit PNG as an `image` Part. The Part has no `fill` and no `widthMm`, so the image pipeline reads it back at its own width and gives the same dots (a 1-bit picture classifies as line art and is thresholded, never dithered).

Every function takes a Box and returns a Bitmap of that exact size. Pictures scale with the smaller side of the Box. Lines are one dot thick and fills are at least 3 dots apart, so a filled mask is at most a third ink before its outline; the measured ink share of every engraving at 544 by 150 dots is under 10 percent (graveyard 8.0 percent is the most).

## Correctness properties

Each property is tagged in its test as `// Feature: receipt-type-and-engraving, Property <n>`.

1. **Type is one-bit and repeatable.** For every Face, drawing the same text twice gives equal dots, and the dots have ink. _Requirements: 2.2_
2. **Every font has its licence.** For every font file, the folder holds `OFL.txt` with the text "SIL OPEN FONT LICENSE Version 1.1" and a copyright line. _Requirements: 1.2_
3. **Faces cover ASCII.** For every Face, `typeSupports` is true for printable ASCII. _Requirements: 1.5_
4. **A missing glyph draws nothing.** A character the Face lacks gives an error and leaves the target blank. A bad size gives an error. Ink outside the target is clipped. _Requirements: 1.6, 2.3, 2.4_
5. **Small capitals are smaller capitals.** With `smallCaps` the text is narrower than the same text in capitals. _Requirements: 1.3_
6. **The sturdy face stays legible.** At a cap height below 12 dots, all 36 figures and capitals of `headline-sturdy` are different shapes. _Requirements: 1.4_
7. **Fitting is the biggest fit.** `fitTypeSize` returns a size that fits while the next size up does not, and `undefined` when none fits. _Requirements: 2.5_
8. **Engravings stay inside the ink limit.** For every engraving, at 544 and 352 dots wide, `inkReport` is within the limit and the band check from the component tests finds no band. In a 96 by 72 box the same holds. _Requirements: 3.3, 4.3, 6.1_
9. **Engravings are repeatable and exact in size.** The same Box gives the same dots. A different seed changes the scattered pictures. The Bitmap is the size of the Box. _Requirements: 3.2, 4.3_
10. **Black dots only, exactly as drawn.** For every engraving, the PNG in `pictureOf` is 1 bit, and after `layout` and `render` on the 80 mm and 58 mm profiles the dots at the picture's place equal the dots drawn. _Requirements: 3.4, 4.3_
11. **Lettering is never solid.** Engraved lettering of a heavy face has less than 35 percent ink and no band. _Requirements: 4.4, 5.1_
12. **A name plate can be fitted.** `fitLettering` returns a Bitmap no wider than the paper's plate width that meets the ink limit, for both widths, and an error when nothing fits. _Requirements: 5.3, 5.4_
13. **The limit catches a bar.** A solid bar 200 dots long and 8 tall is reported with a band and over the limit. _Requirements: 6.2_
14. **Old receipts do not move.** All existing golden images and tests pass unchanged. _Requirements: 7.1_

## Not done here

The Morning Paper and the story receipt do not use any of this yet (parts 4b and 4c). The rooster, raven and bat are plain silhouettes. A real print was not made.
