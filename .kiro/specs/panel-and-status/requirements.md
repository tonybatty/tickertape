# Requirements: The story panel on a wide screen and the status line

## Introduction

Morning fixes 1c, items 3 and 4 (`MORNING-1C-REQUEST.md`). Item 3 changes the layout of the Story dispenser's "How long do you have?" panel (`apps/stories/src/style.css`). Item 4 changes the status row shared by all three pages (`kit/web/src/vue/PrinterRow.ts` and `kit/web/src/press.css`).

This spec amends `print-controls` requirement 2.3 (the panel sits right under the printer before the first print, then is fixed at the foot of the window) and `downward-feed` requirement 2.3 (room under the receipt for the fixed panel, wide screens only). It keeps the phone layout, the printer, the feed and every receipt as they are.

## Requirements

### 1. The panel on a wide screen

1. ON a screen at least 1280 px wide, THE panel SHALL stand beside the printer, to its right, and SHALL stay in the same place before a print, during it and after it. Its box (left, top, width, height, measured in the page) SHALL be the same at all three times. 1366 by 768, 1440 by 900 and 1920 by 1080 SHALL all qualify.
2. ON a screen at least 1280 px wide, NO part of the panel's box SHALL overlap the paper's box at any point of the feed. The paper's box is sampled at every animation frame of the print.
3. ON a screen at least 1280 px wide, THE panel SHALL be fully inside the window width, with no sideways scroll, and its keys SHALL stay at least 44 px tall.
4. ON a screen under 1280 px wide, THE layout SHALL stay as it was: the panel is under the printer before the first print and fixed at the foot of the window after, with the room under the receipt for it.

### 2. The status line

1. THE status line SHALL never end in an ellipsis, on any page, at any width. IT SHALL show its whole text: no `text-overflow: ellipsis`, no line clamp, `scrollWidth` no greater than `clientWidth`, and `scrollHeight` no greater than `clientHeight`.
2. THE status line SHALL have its own line in the row, above the buttons, with the whole width of the row. IT SHALL wrap to a second line when it must.
3. THE status line SHALL have a fixed height, so the printer under the row never moves while the line changes. The printer's box SHALL be the same for every status the row can show.
4. THE status messages the row can show are: waiting ("Ready to print." or the Story dispenser's own line), getting ready, printing at 0, 50 and 100 percent, done (the Story dispenser's own line too), failed, no printer chosen, and the connect prompt after an on-screen print. EACH of them SHALL pass requirement 2.1 on the site, the Story dispenser and the Morning Paper, at 1920 and 390 wide, in the light and the dark look.
5. THE Connect a printer button, the connected state and the Printer line SHALL stay in the row under the status line, as now.

## Requirements traceability

| Request | Requirement |
| --- | --- |
| Item 3: panel stays beside or under the printer on a wide screen, never moves at Print story | 1.1 |
| Item 3: never covers the paper at any point of the feed | 1.2 |
| Item 3: breakpoint covers 1366 by 768 and 1920 by 1080, panel fits | 1.1, 1.3 |
| Item 3: phone layout stays | 1.4 |
| Item 4: never ends in an ellipsis, own line or two lines | 2.1, 2.2 |
| Item 4: fixed row height, printer never moves | 2.3 |
| Item 4: check for every status, three pages, two widths, two looks | 2.4 |

## Amended by calm-row (4 December 2026)

Requirement 2.2 and 2.5: on a wide screen the status line shares one line with the controls, left and right, in a row as wide as the printer, with a fixed height. On a phone the status is the first line and the controls the second. Requirement 2.1 (never cut) and 2.3 (the printer never moves) stand. See `.kiro/specs/calm-row/requirements.md`.
