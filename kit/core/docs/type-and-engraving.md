# Type and engraving

Two additions to `@tickertape/core` for the newspaper look. Both draw dots into the one receipt picture. Nothing existing changes: `drawText`, the body and small faces and every current receipt print the same dots as before.

## Typefaces

Fonts are open-licence outlines, filled to one-bit dots at the size you ask for. The font files and their licences are in `kit/core/src/raster/type/fonts/`. Glyph outlines are kept as plain data in `kit/core/src/raster/type/outlines.generated.ts`. Rebuild it with `node --import ./kit/core/scripts/register.mjs kit/core/scripts/generate-outlines.ts` (needs the dev dependency `opentype.js`). Nothing at run time needs a font parser.

| Face id | Font | Use |
| --- | --- | --- |
| `blackletter` | UnifrakturMaguntia Book | Name plate of the Morning Paper |
| `blackletter-heavy` | UnifrakturCook Bold | Name plate of the Daily Haunt |
| `headline` | Bebas Neue Regular | Headlines and big numbers. Capitals only. |
| `headline-sturdy` | Fjalla One Regular | Figures and labels with a cap height below `STURDY_BELOW_DOTS` (12) |
| `serif` | IM Fell English Roman | Reading text. With `smallCaps: true`, section labels. |
| `serif-italic` | IM Fell English Italic | The italic line under a headline |

Small capitals are synthesized: the serif's capitals drawn at `SMALL_CAP_SCALE` (0.8) of the size. The fonts have no real small capitals.

All faces have printable ASCII, the pound, euro and degree signs, `é è ü`, curly quotes, the ellipsis, the bullet and the en and em dashes. A character a face lacks gives an `unsupported-glyph` error and draws nothing.

### API (all exported from `@tickertape/core`)

- `typeBitmap(face, text, { size, smallCaps?, tracking?, coverage? })` returns `{ bitmap, baseline }`, a Bitmap just big enough for the ink.
- `drawType(target, face, x, baseline, text, options)` draws on a Bitmap you own. Ink outside it is clipped.
- `measureType(face, text, options)` returns `{ width, above, below }` in dots.
- `fitTypeSize(face, text, maxWidth, { max, min? }, options?)` returns the biggest size that fits, or `undefined`.
- `typeSupports(face, text)`, `TYPE_FACES`, `STURDY_BELOW_DOTS`, `SMALL_CAP_SCALE`.
- `fillContours(bitmap, contours, coverage?)` fills polygons (non-zero winding) to dots. The type code and the engravings both use it.

`size` is the em height in dots. Cap height is 0.70 em for `headline`, 0.83 for `headline-sturdy`, about 0.68 for the serif and 0.72 to 0.75 for the blackletters. Kerning is not applied.

## Engravings

Made only of printed lines one dot thick. There is no grey and no dither. Fills are lines at least `MIN_PITCH` (3) dots apart, so a filled shape is at most about a third ink.

Every function takes a `Box` (`{ width, height, seed? }` in dots) and returns a Bitmap of exactly that size. The same Box gives the same dots. `seed` changes the scatter of fog, rain and stars.

| Function | Draws |
| --- | --- |
| `engraveFog(box)` | Rows of broken, drifting dashes |
| `engraveRain(box)` | A cloud over slanting strokes |
| `engraveCloud(box)` | Two clouds and level streaks |
| `engraveSun(box)` | Disc of level lines, two rings, rays |
| `engraveNightSky(box)` | Crescent moon of slanting lines among stars |
| `engraveSunrise(box)` | Half a sun on the horizon, long rays, ground lines |
| `engraveSunset(box)` | A sinking sun cut by gaps, reflection dashes |
| `engraveOmens(box, kind)` | Haunt weather. `kind` is one of `OMEN_KINDS`: `raven`, `comet`, `candle`, `storm` |
| `engraveCockcrow(box)` | Haunt sunrise: a rooster before a rising sun |
| `engraveBat(box)` | A bat, about 1.6 times wider than tall |
| `engraveMoon(box)` | A full moon with craters, for the Haunt's name plate ear |
| `engraveGraveyard(box)` | Stones with cut-in crosses, a bare tree, a crescent, ground lines |
| `engraveOrnament(box)` | A printer's ornament between two thin rules. Best at 12 to 30 dots tall. |
| `engraveCoffinBox(box, { checked? })` | A to-do box as a small coffin. At least 10 by 14 dots; 24 by 40 reads well. |
| `engraveShape(box, contours, fill?)` | Any polygons as an outline filled with lines |
| `engraveLettering(face, text, { size, fill?, smallCaps?, tracking? })` | Outlined letters filled with lines, `{ bitmap, baseline }` |
| `fitLettering(face, text, maxWidth, { max, min? }, options?)` | The biggest size that fits the width and the ink limit, with its Bitmap |

Putting a drawing on a receipt: `pictureOf(bitmap, alignment = "center")` returns an `image` Part (a 1-bit PNG). It has no `fill` and no `widthMm`, so the dots printed are the dots drawn. Keep the width at or under the paper: 544 dots for 80 mm paper and 352 dots for 58 mm paper (the story plate widths) leave a margin.

### The ink limit

`inkReport(bitmap)` returns `{ inkShare, band, withinLimit }`. A drawing is within the limit when at most 35 percent of its dots are ink and there is no near-solid band: a run of 20 mm (160 dots) where more than 85 percent of an 8 dot tall band is ink. This is the rule the story plates use. Every engraving above passes it at 544 and 352 dots wide (most are under 10 percent ink), and `fitLettering` enforces it for lettering.

### Tests

`kit/core/test/engraving/engraving.test.ts` runs every function at 544 and 352 dots wide. It checks the size, that there is ink, the ink limit (twice, with the band check from the component tests), that the same call gives the same dots, and that a layout and `render` on the 80 mm and 58 mm profiles prints exactly the dots drawn. `kit/core/test/raster/type.test.ts` checks the licence files, glyph coverage, small capitals, errors and that the sturdy headline face keeps figures and capitals apart below 12 dots. They need no gallery and no network.
