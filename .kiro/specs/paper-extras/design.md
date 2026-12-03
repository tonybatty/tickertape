# Design: Paper extras

## Overview

- `apps/brief/src/receipt/extras/picks.ts`: `riddleFor(date)`, `cardFor(date)`. Pure. `RIDDLES[mod(dayNumber(date), 25)]`, `CARDS[mod(dayNumber(date), 22)]`, with a `mod` that is never negative.
- `apps/brief/src/receipt/broadsheet/compose.ts`: `riddle(input, env)` and `tarot(input, env)` return `AnyPart[]` pictures, as `moon` does.
- `apps/brief/src/receipt/sections.ts`: new ids `riddle` and `tarot` in `SectionId` (`types.ts`), `SECTION_ORDER` (tarot after moon, riddle after story), `SECTIONS_BUILT`, `SECTION_FUNCTIONS`.
- `apps/brief/src/receipt/words.ts`: `riddleHeading`, `tarotHeading`, `amusementOnly`.
- `apps/brief/src/ui/text.ts`: `partNames` for the two ids.

## Layout

Label: `label(env, heading)` (small caps). Text: serif size 19, line 24, wrapped to the content width, one picture, left aligned. A verse riddle keeps its line breaks. Names and the yesterday heading: `headLine` (the sturdy headline face under 12 dots). Credit: `storyCredit` (small italic). The credit text is `From <book>, <year>.` for a riddle and `From <book>, <author>, <year>.` for a card.

Riddle: label, riddle text, `headLine` "Yesterday's answer", the answer, credit.
Tarot: label, card name in `headLine`, shortened meaning, then one credit line `WORDS.tarotCredit` ("From A. E. Waite's Pictorial Key to the Tarot, 1910. For amusement only.") with " Abridged." added when `isAbridged(card)` (fewer words than the full passage).

## Cut order

`PRIORITY.tarot = 4`, `PRIORITY.riddle = 5`. The kit removes the lowest priority first, and the existing lowest is `onThisDay` at 10, so the Extras go first. `CUT_ORDER` becomes `["tarot", "riddle", "onThisDay", "moon", "story", "sudoku"]`. The existing sections have the same priorities as before, so with the Extras removed the document is the document of master. Property 6 checks it.

## Properties

1. Picks are deterministic, in range, and cover all 25 and all 22 over a cycle. Yesterday's pick is the pick of the previous date. Checks 1.2, 2.2, 1.3.
2. The riddle text and the answer are copied from the record: the paper text contains the riddle's words in order, and yesterday's answer. Checks 1.3.
3. The Tarot is in the Daily Haunt and left out of the Morning Paper with "Only in the Daily Haunt." Checks 2.1.
4. The card name, shortened meaning and the credit line are in the Haunt text, with "Abridged." exactly when the meaning has fewer words than the full passage. Checks 2.3.
5. Ink limit and length: at 80 and 58 mm, both editions, a 35 cm budget gives at most 35 cm, and `inkReport` passes. Checks 3.2, 3.3.
6. Cut first: with the Extras removed by a tight budget, the other sections are the same as the paper built with no Extras. Checks 3.1.

Test file: `apps/brief/test/receipt/extras.property.test.ts`, tagged `// Feature: paper-extras, Property <n>`.

## Existing tests changed

`budget-build.property.test.ts` (Property 18) says that when anything was removed, `onThisDay` was removed. The Extras now go before it, so the check ignores the two Extras in the removed list. The test is not weakened for any existing section. `fits.property.test.ts` gets markers for the two new ids.
