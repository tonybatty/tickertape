# Design: Layout polish

## Changes

- `apps/brief/src/receipt/broadsheet/pictures.ts`: `namePlateSize` returns the size `namePlate` sets (0 when it falls back to small serif). `headline` also returns its `size`.
- `apps/brief/src/receipt/broadsheet/compose.ts`: `NEWS_SIZES` and `newsHeadline`. Wide paper: lead 36 to 28, others 26 to 20. Narrow paper: lead 30 to 24, others 22 to 18. Every headline is cut to two lines. The smallest name plate in either edition has a cap height of 30 dots (80 mm everyday). The lead's largest cap height is 26.
- `apps/brief/src/ui/machine.css`: `html:has(.desk.haunt)` takes `--desk` and `color-scheme: dark`; `html`, `body` and `body.np-page` use `var(--desk)`. The switch input uses `appearance: none` as a track with `::before` (ON or OFF) and `::after` (the knob).
- `apps/stories/src/style.css`: from 1600 px the Machine is `min(88rem, 100vw - 4rem)` wide, the heading is a row, the Dock is one row, `.shelf-scene` shows, and `.slot:empty` is `display: none`.
- `apps/stories/src/app.ts`: while empty, the page renders `.shelf-scene` with three `.shelf-block` elements, `aria-hidden`.

## Correctness properties

**Property 1: The plate is the largest lettering.** For the sample news and random sentences, at both widths, both editions, every news headline cap height is below the name plate's. _Checks 1.1._

**Property 2: Two lines, lead largest.** Every news headline has at most two lines and the lead's size is at least the others' size. _Checks 1.2, 1.3._

**Property 3: The paper keeps its limits.** Both editions at both widths stay within 35 cm and the ink limit. _Checks 1.4._

**Property 4: The dark reaches the edges.** In the browser, the edge pixels and the computed colours of `html` and `body` match the desk at four sizes. _Checks 2.1, 2.2, 2.3._

**Property 5: The dispenser fills the screen.** At 1920 the Machine is over 1200 px wide, the scene shows, and the page does not scroll sideways; at 1366 and 390 buttons are 44 px and in view. _Checks 3.1 to 3.4, 6.1._

**Property 6: The empty Slot has no height.** The Slot is 0 high when empty and more than 0 with text. _Checks 4.1, 4.2._

**Property 7: The switch is a switch.** Role, size, words, contrast, focus outline, keyboard, and no transition under reduced motion. _Checks 5.1 to 5.5._

## Choices

- The black bar is the Dock's `.slot`, always empty. It is hidden by `:empty`, and the element stays in the page.
