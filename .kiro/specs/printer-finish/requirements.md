# Requirements: The printer's finish (slot, gutters, tear edge, front details, tongue)

## Introduction

Polish 2, items 2, 3, 5, 6 and 11, for the on-screen printer in `kit/web/src/press.css` and `kit/web/src/vue/ScreenPrinter.ts`, on the site, the Story dispenser and the Morning Paper. This spec amends `printer-stop` requirement 2 (the paper no longer starts below the body: it starts inside the slot, and the lip and its shadow lie over the blank lead of the paper only) and keeps the rest of it.

## Requirements

1. WHEN the printer is drawn, THE slot SHALL be a dark opening in the body with a 3 px inner shadow along its top edge.
2. THE paper's top edge SHALL be hidden inside the slot: it lies between the top of the slot and the top of the lip, under the slot's top shadow.
3. THE tear lip SHALL lie over the paper at the foot of the slot. A 10 px shadow SHALL fall on the paper below the lip, from black at 35 percent to clear. THE lower edge of the lip SHALL be a saw-tooth with teeth 4 px wide and 2 px deep, in both looks.
4. THE lip, its teeth and its shadow SHALL overlap only blank paper above the first printed row. THE masthead SHALL be fully visible after printing.
5. THE stepped reverse downward feed, the stop at the end of the feed (`printer-stop` 4 and 5) and reduced motion SHALL NOT change.
6. WHEN the viewport is 390 px wide, THE printer body and the paper of every page SHALL lie between x = 16 and x = 374.
7. THE tear buttons (each "Tear off stub n of m" and "Tear off slip") SHALL share one centred row under the paper, 16 px under it, 8 px apart, wrapping on a narrow screen. Each SHALL use the shared secondary button style and be 44 px tall.
8. WHEN a job has been fed on the screen, THE bottom of the paper SHALL be a saw-tooth tear with teeth 6 px wide and 3 px deep, with at most 16 px of blank paper above it. (Screen only: the bytes, the real tail and the cut marks do not change.)
9. THE Feed key SHALL be `#2c2830` with a 1 px top edge of white at 10 percent in the dark look, and `#e6dfd1` with a 1 px `#b9b0a0` edge in the light look.
10. THE name plate text SHALL have a contrast of at least 3 to 1 against the plate, in both looks.
11. THE lamps SHALL glow with `0 0 6px 2px` of their own colour at 60 percent. THE printing lamp SHALL be `#e07a3c` in the light look and `#f0a070` in the dark look, and pulse between full and 45 percent brightness every 1200 ms while printing. UNDER reduced motion it SHALL NOT pulse.
12. BEFORE the first print, THE slot SHALL show a tongue of blank paper 24 px below the body, with the saw-tooth tear of requirement 8 at its bottom.
13. WHEN a print starts, THE tongue SHALL leave downward and be out of view within 300 ms. THE paper's top edge SHALL NOT move up in any frame.
14. UNDER reduced motion, THE tongue SHALL disappear when the receipt appears.

## Requirements traceability

| Requirement | Checked by |
| --- | --- |
| 1 to 5, 8, 9, 11, 12, 14 | `kit/web/test/press.css.unit.test.ts`, `kit/web/test/press.finish.unit.test.ts` |
| 7 | `kit/web/test/press.control.unit.test.ts`, `site/scripts/press-finish-checks.ts` |
| 6, 13 and the measured parts of the rest | `site/scripts/press-finish-checks.ts` (Playwright, three pages, 1920 and 390 wide, light and dark) |
| 10 | `kit/web/test/press.finish.unit.test.ts` |

## Amended by front-exit-printer (4 December 2026)

Requirements 1 to 4 and 12 (the slot, the lip, the paper start and the tongue) now follow `.kiro/specs/front-exit-printer/requirements.md`, requirements 1 and 2. Requirements 5 to 11, 13 and 14 stand.
