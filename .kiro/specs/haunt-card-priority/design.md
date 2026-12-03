# Design: The Daily Haunt cuts its tarot card first

## Cause

`PRIORITY.tarot` is 4, set so the card goes before the older Sections. The length budget removes the lowest priority first, so the Haunt loses the card before the riddle.

## Change

- `apps/brief/src/receipt/sections.ts`: add `HAUNT_PRIORITY`, equal to `PRIORITY` with `tarot: 45`, above the sudoku (40) and below the fixed Sections (100).
- `apps/brief/src/receipt/build.ts`: a Section's priority is `HAUNT_PRIORITY` when the Haunt is on, `PRIORITY` otherwise.
- `CUT_ORDER` is unchanged. It only says which Sections the budget may cut.

## Correctness properties

**Property 1: The card is the last cuttable Section to go in the Haunt.** For any date with the sample weather and news, the 80 mm Haunt at 35 cm keeps the card and is at most 35 cm. At both widths and any budget, if the card is left out, no other cuttable Section is kept. At 58 mm the riddle goes before the card. The everyday paper has no card. _Checks expected behaviour 1, 2, 3, 4._

## Choices

- Existing tests did not pin the old Haunt cut order, so none changed.
