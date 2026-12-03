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
- The spec count in `docs/write-up-facts.md` is 51 after the saying spec.

## Not checked

- The riddle and card text printed on paper was compared with the data by the tests, not read by me against the books again.
- Real device print. Pictures are the kit's own render.

## Tests

`pnpm test`: 455 files passed, 3174 tests passed, 1 skipped.

## Tony's changes, 3 December afternoon

Specs: `.kiro/specs/riddle-card-data/` and `.kiro/specs/paper-extras/` updated, new `.kiro/specs/paper-saying/`.

- **25 riddles.** Riddles 11, 14, 15, 17 and 22 of the first list were removed (Parry's chronometer, love deformed, railway accident, old penny, deaf man). The rest are renumbered `riddle-01` to `riddle-25`, and the pick is `RIDDLES[dayNumber mod 25]`.
- **Cards.** The Star's shortened reading is "Loss, theft, privation, abandonment." The Hermit has "also and especially treason, dissimulation, roguery, corruption" back, and the Magician has "sickness, pain, loss, disaster, snares of enemies". All three are copied from the full passage. A test checks that each is a word-for-word subsequence.
- **Tarot credit.** One line under the meaning: "From A. E. Waite's Pictorial Key to the Tarot, 1910. For amusement only." When the meaning has fewer words than the full passage (`isAbridged`), " Abridged." is added. Every card is abridged now, because every one drops its reversed meaning.
- **Transcription slips: the scan agrees with the transcription.** I read the scan page images of Wikisource's PDF (pages 283 and 286). The High Priestess has "mystery" twice in the book ("Secrets, mystery, ..." and "...; mystery, wisdom, science"). The Star has a comma before "*Reversed:*" ("hope and bright prospects, *Reversed:*"). The Last Judgment reads "total loss though lawsuit". These are the book's own slips, so the data keeps them. The shortened Star line ends before the comma, so the paper does not print it. The other two slips are only in the full passages, not on the paper.
- **Riddles 2 to 6 now cite the 1862 printing.** I read the page images of the 1862 copy (`charadesenigmasr00cant`), leaves 61, 63, 64 and 67. The riddles are on printed pages 43, 45 (two), 46 and 49, the same pages as in the 1869 copy. The data now says `page image` against the 1862 copy, and the edition line says the pages are the same in 1869. Riddle 1 (page 42) and the answers page (59) were already read on the 1862 copy.

## Saying of the day

- One saying in the everyday Morning Paper, with "Poor Richard, <year>" under it. It is left out of the Daily Haunt with "Only in the Morning Paper." Picked by `SAYINGS[dayNumber mod 30]`.
- **30 sayings.** All are copied from Paul Leicester Ford, "The Prefaces, Proverbs, and Poems of Benjamin Franklin, originally printed in Poor Richard's Almanacs for 1733 to 1758" (Brooklyn, 1889), Internet Archive `prefacesproverbs00fran`. Each record names the almanac year, the printed page and the scan page link. Reading file: `docs/sayings.md`. Data: `apps/brief/src/receipt/extras/sayings.ts`.
- Cut order is now saying, tarot, riddle, on this day, moon, story, sudoku (`PRIORITY` 3, 4, 5).
- Tests: `apps/brief/test/receipt/sayings.property.test.ts`, 6 tests.

### Not verified for the sayings

- **The text comes from an 1889 reprint, not the 1730s almanacs.** Ford's book reprints the almanacs. Year and page are Ford's. I did not compare any saying with an original almanac scan.
- **Only one saying was read on a page image.** That is saying-30 (page 188, 1749): it matches, with the book's space before the semicolon closed. The other 29 match the OCR text of the scan exactly, after joining one line-end hyphen ("your- self").
- Ford puts the sayings for 1735 and 1738 under headings that the OCR read badly ("17??", "Preface by Mistress Saunders"). The years 1735 and 1738 come from the running heads of those pages ("Poor Richard for 1738"). No 1735 saying is used.
- The topic screen (race, women, servants, drink, the body) is my own reading.

## Length after these changes

Pictures: `records/images/round3/extras/after2-*` (35 cm) and `after2-roomy-*` (60 cm).

| Edition and width | Before extras | 35 cm | 60 cm |
| --- | --- | --- | --- |
| Paper 80 mm | 28.8 cm | 31.3 cm (saying and riddle in) | 31.3 cm |
| Paper 58 mm | 29.5 cm | 32.6 cm (saying and riddle in) | 32.6 cm |
| Haunt 80 mm | 33.2 cm | 35.0 cm (riddle in, tarot cut) | 36.8 cm (riddle and tarot in) |
| Haunt 58 mm | 34.2 cm | 34.2 cm (riddle and tarot cut) | 38.4 cm |

The ink limit passes on all eight pictures.

## A test fixed on the way

`apps/brief/test/build-output.unit.test.ts` skipped the service worker by `endsWith("sw.js")`. With the new data, the main bundle got the hash `index-BcK3gisw.js`, which also ends in "sw.js". The test then read no script and failed. It now compares the file's whole name (`basename(f) !== "sw.js"`). Nothing in the app changed for this.

## Tests after these changes

`pnpm test`: 457 files passed, 3184 tests passed, 1 skipped.
