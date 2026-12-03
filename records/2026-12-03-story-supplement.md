# Story supplement (night 2, job 4c)

Spec: `.kiro/specs/story-supplement/`. Branch: `night2/job4c`, from master `3d49f53`.

## Result

The story receipt is a page of a literary supplement. From the top: the name plate "Tickertape Supplement" in blackletter, a section label in small capitals between two thin rules (Ghost Stories, Dark Tales or Short Stories), the story's picture plate with a caption naming artist and year, the title in tall capitals, the author (and translator, and the review notice), "A N minute read", the text in the old style serif with a large first letter, a small ornament, then the credit line, stub and cut as before.

The whole story is drawn as dots in `apps/stories/src/receipt/supplement.ts` and sent as image parts of at most 600 dots tall. The kit did not change. The Morning Paper receipt, the Haunt and page styling were not touched.

Pictures are in `records/images/night2/job4c/`: `story-with-picture`, `story-without-picture` and `story-dark-tale`, each `-58mm` and `-80mm`, `-before` and `-after`. They are made by `apps/stories/scripts/supplement-shots.ts` (the "before" ones with the receipt code of master `3d49f53`).

## Choices

- **Supplement name.** "Tickertape Supplement". Section labels follow the mark: ghost "Ghost Stories", dark "Dark Tales", neither "Short Stories".
- **First letter.** Three lines deep, 100 dots. Outline filled with engraving lines for ghost and dark tales, plain dots for the rest. Opening quote marks are set at body size beside the big letter, so the large letter is always one letter.
- **Reading size.** The serif at 20 dots with a 26 dot line pitch (cap height 13). The test for Property 6 checks every size set against the 12 dot rule. It caught the running head at 20 dots (small capitals gave 11), so the running head is 23. No text needed the sturdy face, so `headline-sturdy` is not used.
- **Pages at 80 mm.** A page holds at most 546 dots of body (21 lines at 26 dots, about 7 cm), counting the 13 dot gaps between paragraphs. A line, a gap and the first letter block never split. The first page holds the head and at least six body lines. The running head is a rule, the title at the left and "Page n" at the right in small capitals, and a rule. If the title does not fit, only the page number shows. 58 mm and the 512 dot setting keep one flow.
- **Requirements text changed after writing.** Requirements 6.1 and 6.3 and the design table were corrected for the two points above (546 dots with gaps, running head at 23). Nothing else moved.
- **Paper width.** `buildReceipt` now passes the smaller of the print head width and the paper width. The 512 dot setting (paper 512, head 576) now gets the 352 dot width, as the story-pictures record said it should. Before, it got 544 dot images that the layout scaled down.
- **Missing glyphs.** The serif has no macron. `ō` and `ū` (Hearn) are drawn as `o` and `u`. A character with no plain letter is drawn as `?`. Stored text is untouched.
- **Straight quotes.** The serif draws the straight double quote like a closing curly quote. Story text is not changed, so it prints that way.
- **Text for screen readers.** The receipt is now dots, so the page's text copy lost the story. `apps/stories/src/app.ts` builds the copy from the story (`readerTextOf`): title, author, translator and paragraphs. The browser tests that find the printed story by its title pass again.
- **Judge pack.** `docs/images/story.json` and `story-58mm.png` are rebuilt with `apps/stories/scripts/docs-story.ts`, because the judge pack test checks them against `receiptParts`. The README alt text of that picture was corrected.
- **Goldens.** `apps/stories/test/golden/story-58mm.png` and `story-80mm.png` were rewritten once with `UPDATE_GOLDEN=1` and looked at.
- **Old paragraph code kept.** `splitFirstParagraph` and `chunkParagraph` in `apps/stories/src/receipt/paragraphs.ts` are no longer called by the receipt. Their tests still pass. Remove both when someone next cleans up.
- **Ragged right.** Lines are left aligned, with no hyphenation. `shortcut` noted in the design.

## What changed in tests

- New: `apps/stories/test/supplement.unit.test.ts` (Properties 1, 3, 5 to 10 of the design).
- Moved, not removed: `receipt.parts.property.test.ts`, `receipt.picture.unit.test.ts`, `receipt.words.property.test.ts` and `receipt.golden.test.ts` now read the set lines or the new part order. The word checks still run on every library story at 58 mm and 80 mm and on random stories at 384, 512 and 576.

## Test run

`pnpm test` from the repo root: 436 files passed, 3074 tests passed, 1 skipped. The first run failed 6 tests (4 dispenser browser tests, the prove browser test and the judge pack story check). The cause was the missing text copy and the stale `story.json`, both fixed above.

## Not checked

- A real print on paper. Faces are checked as dots only. The 20 dot serif is the smallest text; a thermal head may fill in the thin strokes of the italic caption (18 dots).
- Page screenshots. The page is not restyled here (job 7).
- The two Hearn macron stories were checked as text in the tests and by the library word test, not by eye.
