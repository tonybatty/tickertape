# Round 3 extras: riddle and tarot card

Spec: `.kiro/specs/paper-extras/`. Branch: `round3/extras`, merged with master `7fc7b11`. Not merged to master.

## Built

- **Riddle**, both editions: `riddleFor(date)` is `RIDDLES[dayNumber mod 30]`. The section prints the riddle, then "Yesterday's answer" with the answer of the previous date's riddle, then a credit line (book, year). Text comes from `apps/brief/src/receipt/extras/riddles.ts`.
- **Tarot card**, Daily Haunt only: `cardFor(date)` is `CARDS[dayNumber mod 22]`. The section prints the card name, the shortened meaning, "For amusement only." and a credit line. In the Morning Paper the Fit reads "left out, Only in the Daily Haunt."
- Code: `apps/brief/src/receipt/extras/picks.ts`, `riddle` and `tarot` in `apps/brief/src/receipt/broadsheet/compose.ts`, `apps/brief/src/receipt/sections.ts`, words in `words.ts`.
- Tests: `apps/brief/test/receipt/extras.property.test.ts` (7 tests, Properties 1 to 6).

## Not built: "Did you know"

The Wikipedia featured feed has no `dyk` field. A live fetch of `/feed/v1/wikipedia/en/featured/2026/12/02` returned the keys `tfa`, `mostread`, `image`, `onthisday`. The saved copy `apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json` has `news` and `onthisday` only. Wikipedia's "Did you know" list is on the Main Page, not in this feed, and the paper may not add a download. Choices for Tony: a second download (the Main Page, or the `api.wikimedia.org` `/core/v1/wikipedia/en/page/Template:Did_you_know` page), or drop the section. I built nothing on a field that never exists.

## Length

Sample paper (London, 1 December), budget 35 cm. Before and after pictures are in `records/images/round3/extras/` (`before-*`, `after-*`, and `after-roomy-*` with a 60 cm budget).

| Edition and width | Before | After, 35 cm | After, 60 cm |
| --- | --- | --- | --- |
| Paper 80 mm | 28.8 cm | 30.3 cm (riddle in) | 30.3 cm |
| Paper 58 mm | 29.5 cm | 31.3 cm (riddle in) | 31.3 cm |
| Haunt 80 mm | 33.2 cm | 35.0 cm (riddle in, tarot cut) | 36.8 cm (both in) |
| Haunt 58 mm | 34.2 cm | 34.2 cm (both cut) | 38.1 cm (both in) |

So at 35 cm the Daily Haunt shows its card only on shorter days or papers. The Extras are the first things cut, so everything older prints as before. Ink limit passes on all eight pictures.

## Choices

- Cut order: tarot, riddle, on this day, moon, story, sudoku. `PRIORITY` tarot 4 and riddle 5, below on this day (10).
- Yesterday's answer prints alone, without yesterday's riddle, like the sudoku's yesterday grid.
- Order on the paper: the card after the moon, the riddle after the story.
- Existing tests changed: `budget-build.property.test.ts` (Property 18) ignores the two Extras when it checks that on this day goes first. `fits.property.test.ts` has markers for the two ids. `columns.test.ts` (Property 9) still requires the same old sections cut in one and two columns, and lets the Extras stay in two columns where one column cut them, because two columns are shorter. No older section check was weakened.
- `apps/brief/scripts/paper-pictures.ts` reads `BUDGET_CM` (default 35). Running it with plain node needed a resolver alias for `@tickertape/deploy`, kept outside the repo.
- The spec count in `docs/write-up-facts.md` is 49.

## Not checked

- The riddle and card text printed on paper was compared with the data by the tests, not read by me against the books again.
- Real device print. Pictures are the kit's own render.

## Tests

`pnpm test`: 455 files passed, 3174 tests passed, 1 skipped.
