# Round 3, Part 2: five fixes

Branch `round3/fixes`, from master `e6c29c8`. Not merged. Each fix is a small bugfix spec under `.kiro/specs/`, with its tests written and seen failing before the code.

Test command, from the repo root: `pnpm test`. Result on the last commit: 453 test files passed, 3161 tests passed, 1 skipped, 0 failed. Property 18 passed in that run.

## 1. The garbled ornament on the hello receipt (`fix-hello-ornament`)

What is drawn: the last row of the site's first receipt is the kit's `ornament` Part in the Halloween skin. Its motif was `}x{`, set in the 12 by 24 dot pixel font, where the braces and the x run into one chain.

Fix: the Halloween ornament motif is now `/^\`, the same marks the Halloween masthead already prints cleanly on its top row (`kit/core/src/components/skins.ts`). Every Halloween receipt gets it, so the kit's two Halloween gallery goldens and the judge pack copy were drawn again.

Pictures, 58 mm (the site prints the hello receipt at 58 mm only):

- before: `records/images/round3/fixes/before-hello-58mm.png`
- after: `records/images/round3/fixes/after-hello-58mm.png`

## 2. Caption words in the news (`fix-caption-words`)

`stripCaptionWords` in `apps/brief/src/receipt/news.ts` removes "(pictured)", "(pictured left)", "(pictured, second from left)", "(left)", "(right)", "(pictured centre)" and other bracket groups of only position words, plus "in pictured" and an unbracketed "pictured left/right/centre". `parseNews` applies it, and so does the broadsheet's news section, so news saved before the fix prints clean too. Plain "left" and "right" outside brackets, and other brackets such as "(born 1950)", are kept. Test: `apps/brief/test/receipt/caption-words.unit.test.ts`, with eleven sentences written the way the feed writes them.

## 3. The Morning Paper sits right of centre (`fix-centre-paper`)

Measured in dots on the drawn receipt (London, 1 December 2026, the sample feeds):

| Edition | Paper | Before: left / right ink margin | After |
| --- | --- | --- | --- |
| Morning Paper | 80 mm | 0 / 12 | 12 / 12 apart from the tear lines, 4 / 4 with them |
| Morning Paper | 58 mm | 0 / 12 | same |
| Daily Haunt | 80 mm | 0 / 12 | same |
| Daily Haunt | 58 mm | 0 / 12 | same |

The name plate ears, the QR block and the story's column rule were measured and were already centred. Three causes were found:

- The page prints a different paper from the one `buildPaper` measured. `buildPaper` laid the document out one cell narrower than the paper, but the page hands the document to the kit's `usePrinting`, which lays it out again at the full width. Laid out that way, the pictures sat 6 dots right of centre (18 dots of paper on the left, 6 on the right), and the pixel-font lines came to 1 dot from the right edge at 58 mm. Now `buildPaper` lays out with the print profile as it is, text is indented one cell, and pictures are centred.
- The kit's tear line started its first dash at dot 0, leaving 0 dots on the left and 8 on the right. `tearLineBitmap` now shifts its dashes so both ends match within one dot.
- On screen, the kit gives each canvas a left margin only, and `apps/brief/src/ui/machine.css` did not centre it (the Story dispenser and the site already did). At laptop width the paper showed 63 px of blank on the left and 19 px on the right. It now shows 25 px each side.

Tests: `apps/brief/test/receipt/margins.test.ts` (left and right ink margins equal within one dot at 80 and 58 mm, both editions), `kit/core/test/raster/tear-centre.property.test.ts`, and Property 4 in `apps/brief/test/e2e/layout.e2e.test.ts` (canvas centred on the paper within 1 CSS pixel at laptop and phone width).

## 4. Pixel font left in titles, the sudoku and the to-dos (`fix-pixel-font-leftovers`)

The story's title is now set in the headline face. The "by" and "translated by" lines and the sudoku's "Yesterday's answer" use the sturdy headline face, because their cap height is under 12 dots. The sudoku date line is in the headline face, and the story's credit line is in small italic. Everyday to-dos are picture stubs in the serif at 36 dots, centred, with every word kept. The Haunt keeps its coffins. A line with a character the face lacks stays kit text, as before. The sample paper now has no pixel-font text row at either width or edition (`apps/brief/test/receipt/pixel-font.unit.test.ts`).

Length and ink with the sample day, 35 cm budget:

| Paper | Before | After |
| --- | --- | --- |
| Morning Paper, 80 mm | 29.0 cm, 9.7 % ink | 28.8 cm, 9.6 % |
| Morning Paper, 58 mm | 30.4 cm, 11.5 % | 29.5 cm, 11.6 % |
| Daily Haunt, 80 mm | 33.3 cm, 11.1 % | 33.2 cm, 11.3 % |
| Daily Haunt, 58 mm | 35.0 cm, 12.6 % | 34.2 cm, 12.9 % |

All four are inside the ink limit. The Morning Paper leaves out the moon, as before, because the moon is only in the Haunt.

## 5. The old style 1 reads as an I (`fix-lining-figures`)

IM Fell English has only old style figures. In small capitals its "1" is a short stroke with serifs, the same shape as a small capital "I", so the Story dispenser's "A 1 minute read" read "A I MINUTE READ". The kit (`kit/core/src/raster/type/typeface.ts`) now draws each digit in small capitals of `serif` or `serif-italic` as a lining figure from Fjalla One (`headline-sturdy`), scaled to the small capital height. The fix is in the kit, so every small capital label with a digit is covered: the reading time and the 80 mm running heads ("Page 1"). The Morning Paper has no small capital label with a digit today. Figures in running text keep the old style. Test: `kit/core/test/raster/lining-figures.unit.test.ts`. The Story dispenser goldens and the judge pack copy were drawn again.

## Pictures

All under `records/images/round3/fixes/`:

- Morning Paper and Daily Haunt receipts, 80 and 58 mm: `before-paper-80mm.png`, `before-paper-58mm.png`, `before-haunt-80mm.png`, `before-haunt-58mm.png`, and the same names with `after-`.
- Hello receipt, 58 mm: `before-hello-58mm.png`, `after-hello-58mm.png`.
- Story dispenser receipt (The Dog and the Shadow), 80 and 58 mm: `before-story-80mm.png`, `before-story-58mm.png`, `after-story-80mm.png`, `after-story-58mm.png`. The reading time label at 3 times size: `before-label-one-minute-58mm-x3.png`, `after-label-one-minute-58mm-x3.png`.
- Morning Paper page after Print: `before-brief-laptop-printed.png`, `before-brief-phone-printed.png` (whole page), `after-brief-laptop-printed.png`, `after-brief-phone-printed.png` (first screen).

Receipts were drawn with `apps/brief/scripts/paper-pictures.ts`, `site/scripts/hello-picture.ts` (new) and `apps/stories/scripts/supplement-shots.ts`; pages with `apps/brief/scripts/design-shots.ts`.

## Choices

- Ornament: the skin's motif was changed rather than only the hello document, so every Halloween receipt prints the clean row. The approved `component-library` design still lists `}x{` in its mark table; it was not edited.
- Caption words: only position words inside brackets are removed, so a plain "left" or "right" in a sentence is never touched.
- Centring: the tear line is centred in the kit, where it is drawn. The kit rule that a tear Row spans the content width stays as it was.
- Pixel font: the credit line and "Yesterday's answer" were not named in the request, but they were the last pixel-font lines in the same two sections, so they were set too. Everyday to-dos use the serif so they keep the case the visitor typed.
- Lining figures come from Fjalla One, a face the kit already ships under its licence.
- `docs/write-up-facts.md` now says 47 spec folders, because the judge pack test counts them.

## Not done or not checked

- The sudoku grid digits are drawn by `apps/brief/src/receipt/sudoku-image.ts` as pixel digits. They were not in the request and are unchanged.
- No real printer was used. Every check is on drawn dots and in headless Chromium.
- A to-do or story line with a character the face lacks still prints in the pixel font. This is the existing fallback, kept so that no word is changed.
