# Type and engraving (night 2, job 4a)

Spec: `.kiro/specs/receipt-type-and-engraving/`. Branch: `night2/job4a`, from master `7ce04a3`. Docs: `kit/core/docs/type-and-engraving.md`.

## Result

The kit can draw six open-licence faces as dots and has 17 engraving and lettering functions made only of one-dot lines. Nothing existing was changed, and the Morning Paper and the story receipt are not restyled (parts 4b and 4c).

## Fonts

| Face id | Font | Licence |
| --- | --- | --- |
| `blackletter` | UnifrakturMaguntia Book | SIL OFL 1.1 |
| `blackletter-heavy` | UnifrakturCook Bold | SIL OFL 1.1 |
| `headline` | Bebas Neue Regular | SIL OFL 1.1 |
| `headline-sturdy` | Fjalla One Regular | SIL OFL 1.1 |
| `serif`, `serif-italic` | IM Fell English Roman and Italic | SIL OFL 1.1 |

I read the licence text of each (all five licence files have the same permission section: the font may be bundled, embedded and redistributed with software, but not sold by itself). Each folder in `kit/core/src/raster/type/fonts/` has the font and `OFL.txt`. The two Unifraktur licences reserve the font names, so the kit's face ids do not use them. `NOTICE` credits all five.

## Choices

- **Outlines, not bitmaps.** Fonts become simplified outline data (290 KB of text) filled to dots at any size, so one set serves big name plates and small labels, and engravings reuse the same fill. The script `kit/core/scripts/generate-outlines.ts` needs the new dev dependency `opentype.js`. Nothing at run time does.
- **Headline.** Oswald and EB Garamond are variable fonts only, which the script cannot read, so Bebas Neue (capitals only) is the headline face and Fjalla One (heavier) is the face for small figures. At a cap height of 10 dots, all 36 figures and capitals of Fjalla One are different shapes (tested). Use `headline-sturdy` below a cap height of 12 dots (`STURDY_BELOW_DOTS`).
- **Small capitals** are synthesized from the IM Fell capitals at 0.8 of the size. The fonts have no real ones.
- **Serif.** IM Fell English, because it is old style, static and has a matching italic. Its outlines are very detailed, so it is simplified more (4 units in 1000).
- **Ink limit.** Same rule as the story plates: at most 35 percent ink and no near-solid band of 20 mm. `inkReport` checks it. Measured at 544 by 150 dots, every engraving is under 10 percent ink (graveyard 8.0, sunrise 6.7, sunset 6.2, bat 5.1). Lettering of "Haunt" in the heavy blackletter at 90 dots is 14.7 percent.
- **Name plate rule.** `fitLettering` shrinks lettering until it fits the width and the ink limit.
- **Pictures reach the receipt** as an `image` Part holding a 1-bit PNG (`pictureOf`). Tests prove that `layout` and `render` print exactly the dots drawn on the 80 mm and 58 mm profiles. Plate widths for tests are 544 and 352 dots.
- **Facts file.** The spec count in `docs/write-up-facts.md` is now 36. Other night 2 branches that add a spec will conflict on this one line.

## Tests

`kit/core/test/engraving/engraving.test.ts` (130 tests) and `kit/core/test/raster/type.test.ts` (24 tests). Full `pnpm test`: the first run, on a machine at load average 19 to 27, timed out in nine browser test files, and one count in the judge pack test failed because of the spec count (fixed). The browser files then passed when run again alone (`npx vitest run apps/brief/test/e2e site/test apps/stories/test/browser tools/prove`).

## What was not checked

- A real print. The pictures are checked as dots only.
- How the rooster, raven and bat look to people. They are plain silhouettes. Better drawings are a later pass.
- Kerning is not applied. Overhanging ink at the first and last letter of a line is clipped by the Bitmap.
- Bundle weight: the outline data adds about 290 KB of source to the kit's users.
