# Design: Riddle and card data

## Overview

Two typed data files and one reading file. No logic.

- `apps/brief/src/receipt/extras/riddles.ts` exports `RiddleRecord` and `RIDDLES`.
- `apps/brief/src/receipt/extras/cards.ts` exports `CardRecord` and `CARDS`.
- `docs/riddles-and-cards.md` is the reading copy of both.

## Sources

- "Charades, Enigmas, and Riddles, collected by a Cantab", fourth edition, London: Bell and Daldy, 1862. Internet Archive `charadesenigmasr00cant`. 15 riddles: enigmas from the Enigmas chapter (answers in "Solutions of Enigmas") and conundrums (answers in "Answers to Conundrums", matched by number).
- "Conundrums, Riddles and Puzzles", Dean Rivers, Philadelphia: The Penn Publishing Company, 1903. Internet Archive `conundrumsriddle00rive`. 15 riddles.
- A. E. Waite, "The Pictorial Key to the Tarot" (Rider, 1910). The meanings are in Part III, section 3, "The Greater Arcana and their divinatory meanings", not in Part II. Text from the Wikisource transcription of the scan.

## Copy rules

Word for word. Allowed changes: a hyphen at a line end is joined, the space before a question mark is closed, verse lines are kept as `\n`, an author's initial after a riddle is left out. OCR faults are fixed only after the page image is read, and each fix is written in `ocrFix`.

## Correctness properties

1. Counts: 30 riddles and 22 cards. Checks 1.1, 2.1.
2. Every record names its source: book, edition, year below 1931, page, link. Checks 1.4, 2.4.
3. Riddle and answer are present and short. Checks 1.2, 1.3.
4. A shortened meaning is an in-order subsequence of its full passage and has at most 25 words. Checks 2.2, 2.3. A second test shows the check fails for an added or reordered word.
5. Ids are unique, riddle texts are unique and card numbers are 0 to 21. Checks 1.1, 2.1.

Test: `apps/brief/test/receipt/extras-data.unit.test.ts`. Each property carries a `// Feature: riddle-card-data, Property <n>` tag.

## Not checked by tests

Whether the copied words equal the page. That was done by reading page images and OCR text, and is recorded per riddle in `textCheck`.
