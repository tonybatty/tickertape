# Design: masthead price box on the page

## Cause

`rightEar` in `apps/brief/src/receipt/broadsheet/compose.ts` set `["PRICE", "ONE PENNY"]` with `setBlock` into `w - 2 * U` dots. On wide paper `w` is 96, so the line (107 dots) was wider than the 80 dot block and `blit` dropped the overflow on both sides, centred. Small capitals have a floor of 9 dots (`MIN_CAP_DOTS`), so a smaller size does not shorten the line. The other worker's test measured the gap between ink and box line, which is 8 dots for a block that is cut at its edge.

## Fix

`rightEar` measures "ONE PENNY" with `measureType`. If it is wider than the text area, it sets "ONE" and "PENNY" on separate lines. Three lines of 16 dots plus the issue line fit the 96 dot box with 4 dots or more above and below. The wide name plate's size does not change, which a wider ear would have changed.

## Correctness properties

Property 1: for each profile (80 mm at 576 dots, 80 mm at 512 dots, 58 mm), every word of the price is drawn in full in the bitmap `runJob` hands to the transport. Checks expected behaviour 1 and 3.

Property 2: the text keeps 4 dots from the box line on every side. Checks expected behaviour 1 (existing test `masthead-boxes.unit.test.ts`).

Property 3: the ink limit and the 45 cm fit hold. Checks unchanged behaviour 2 (existing test).

## Tests

`apps/brief/test/receipt/masthead-page.unit.test.ts` (new): builds with `MUNBYN_ITPP047`, the same with `withPrintWidth` 512 and `GENERIC_58MM`, takes `onReady`'s bitmap from `runJob`, and finds each word as drawn by `typeBitmap` in the top 120 rows (at least 97 percent of its ink dots, with one dot of tolerance for the sub-dot start of a word inside a line).

shortcut: the test reads the bitmap, not the canvas, so the screen scaling is checked by `site/scripts/masthead-check.ts`, which runs in a browser and is not part of `pnpm test`.
