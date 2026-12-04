# Design: The story panel on a wide screen and the status line

## Change

- `apps/stories/src/style.css`. A block `@media (min-width: 1280px)`. `.machine` is `position: relative`. `.dock` is `position: absolute`, `top: 0`, `left: calc(50% + 207px + 32px)` (half the 415 px printer, then a 32 px gap), `transform: none`, `margin: 0`, `width: min(480px, calc(50vw - 207px - 32px - 24px))`. `body.tt-desk` and `.machine:has(.tt-paper canvas)` lose the extra bottom room they keep for the fixed panel. The old `@media (min-width: 601px)` rule that puts the panel under the printer before a print applies only from 601 to 1279 px.
- `kit/web/src/press.css`, `.tt-row .tt-status`. No `white-space: nowrap`, no `overflow: hidden`, no `text-overflow`, no line clamp. `flex: 0 0 100%`, so the line has its own line above the buttons. `height: 40px` under 700 px (two lines of 20 px) and `20px` from 700 px. Under 700 px the longest status (the connect prompt, 58 characters) fits in two lines at 390 wide.
- `PrinterRow.ts` keeps its logic. Only its comment is updated; the status `title` stays.
- `.tt-row__main` wraps on every width. `.tt-row__printer` is on the second line and aligns right from 601 px, left on a phone, as now.

## Correctness properties

**Property 1: The panel does not move.** At 1920 by 1080, 1440 by 900 and 1366 by 768 the panel's box before Print story, during the print and after it is the same. _Checks requirement 1.1._

**Property 2: The panel never covers the paper.** At the same sizes, in every animation frame of the print, the panel's box and the paper's box do not overlap. _Checks requirement 1.2._

**Property 3: Fits.** At the same sizes the panel's right edge is inside the window, the page has no sideways scroll, and the keys are 44 px or more tall. _Checks requirement 1.3._

**Property 4: The phone is unchanged.** At 390 by 844 and 1000 by 800 the panel is fixed at the foot after a print, as before. _Checks requirement 1.4._

**Property 5: The status is never cut.** For each status message, on each of the three pages, at 1920 and 390 wide, in both looks: `scrollWidth <= clientWidth`, `scrollHeight <= clientHeight`, computed `text-overflow` is not `ellipsis`, the text is the full message, and the status box is not taller than its fixed height. _Checks requirements 2.1, 2.2, 2.4._

**Property 6: The printer stays put.** For every status message the printer's box (`.tt-screen-printer`) is the same. _Checks requirement 2.3._

## Checks

`kit/web/test/press.css.unit.test.ts` (the CSS rules), and `site/scripts/panel-and-status-checks.ts` (Playwright over the three pages, Properties 5 and 6, and the before and after pictures in `records/images/morning-1c/ui/`). The script runs as a test in `tools/prove/test/panel-and-status.browser.test.ts`. On a wide screen the Story dispenser's row is 415 px wide (the printer's width), so it does not run under the panel, and its status line is two lines tall.
