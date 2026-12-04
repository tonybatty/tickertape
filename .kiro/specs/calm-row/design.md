# Design: One calm row above the printer

## Change

- `kit/web/src/text.ts`: `connectHint` is "Printed on screen."; `statusPrinting` is "Printing, {percent}%"; `statusDone` is "Done."; `statusNoPrinter` is "No printer chosen."; `printerLine` and `changeButton` are removed; `settingsButton` is "Printer settings". The Story dispenser's idle line (`apps/stories/src/text.ts`) is shortened to fit one line on a phone.
- `kit/web/src/vue/PrinterRow.ts`: the right side is Connect (or the connected name) and a settings button (`data-testid="printer-settings"`, inline gear SVG with `aria-hidden`). Pressing it toggles a panel (`data-testid="printer-settings-panel"`, `id` from `aria-controls`) that holds the existing `PaperPicker`. Escape closes it. The row sets `--tt-natural-w` from `paperCssWidth`, the same call `ScreenPrinter` makes.
- `kit/web/src/press.css`: `.tt-row` width is `min(100%, calc(min(var(--tt-natural-w, 440px), 100% - var(--tt-side)) + var(--tt-side)))`, the formula of `.tt-press-body`, with `--tt-side` 96 px, and 32 px under 600 px. The row is centred. `.tt-row__main` is a flex row: status on the left (`flex: 1 1 0`), controls on the right. Under 600 px the status takes the whole first line and the controls the second. The panel is absolutely placed under the gear, so the row's height does not change when it opens.
- `apps/stories/src/style.css`: the 415 px row cap and centred text rule are removed; the row follows the printer.

## Correctness properties

**Property 1: Edges.** On all three pages, at 1920 and 390, for 80 and 58 mm, the row's left and right edges are within 1 px of `.tt-press-body`'s. _Checks 1.1._

**Property 2: No cut, short.** For every message the row can show, the status line has `scrollWidth <= clientWidth` and `scrollHeight <= clientHeight`, no ellipsis, and the row stays within its fixed height. _Checks 2.4, 5.1, 6.1._

**Property 3: Words.** The row's text holds neither "Connect a printer to print it on paper", nor "Change", nor "dots"; the settings button's name is "Printer settings" and it is 44 px or larger. _Checks 2.2, 3.1, 3.3, 4.2._

**Property 4: Settings set the shared setting.** Choosing 58 mm in the panel on one page shows 58 mm on the others and prints at 384 dots (the 1e browser test, through the new panel). _Checks 4.3._

**Property 5: The printer stays put.** The printer's box is the same before, during and after a print. _Checks 6.1._

## Checks

`site/scripts/panel-and-status-checks.ts` (edges, cut text, fixed height, pictures), `kit/web/test/press.css.unit.test.ts`, `kit/web/test/text.unit.test.ts`, `kit/web/test/settings-row.unit.test.ts` (words and controls, server-rendered), `tools/prove/test/shared-printer.browser.test.ts`, `site/scripts/front-exit-checks.ts`.
