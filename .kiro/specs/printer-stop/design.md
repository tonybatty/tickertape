# Design: The tear lip stays off the paper, and the paper stops without a jolt

## Cause

- The paper is pulled 12 px up into the body (`margin-top: -12u`) so it seems to come out of the slot, and the lip is a separate element after the paper, so it lies across the paper's first rows.
- The cut is two keyframe animations in the `prefers-reduced-motion: no-preference` block, keyed on `data-cut="on"`.

## Change

- `kit/web/src/vue/ScreenPrinter.ts`: the lip span moves from the press's children into `.tt-press-body`, after the slot. The `cut` prop and `data-cut` stay.
- `kit/web/src/press.css`:
  - `.tt-press-lip` is positioned in the body: `bottom: 0`, 4u tall, centred, `max-width: calc(100% - 24u)` so it stays inside the rounded corners. Its `::before` (shadow) and `::after` (saw-tooth) are deleted: both hang below the strip.
  - The paper's `margin-top` is `0`. The slot is drawn in the body and the paper hangs from the body's foot.
  - The knife and jolt rules and keyframes are deleted. The lamp's glow stays in the no-preference block.
- No change to `useScreenPrinting`, the feed, or the reverse-feed rules.

## Correctness properties

**Property 1: The lip is in the body.** `ScreenPrinter` renders the lip inside `.tt-press-body`, and the press's own children are the body, the paper, the reader text and the tear buttons. _Checks expected behaviour 1._

**Property 2: Nothing overlaps the paper's top.** The paper has `margin-top: 0`, the lip is positioned from the body's foot with no part below it, and no rule draws a shadow or tooth below it. In the browser, the lip's and the body's bottom edges are at or above the paper's top before, during and after printing, and the element at the first row after printing is the canvas. _Checks expected behaviour 2, 3._

**Property 3: The paper stops.** The stylesheet has no `tt-knife`, `tt-jolt` or paper `animation`, and no `data-cut` rule. In the browser, the paper's bounding box does not change in 50 ms samples from the last feed step to 1.5 s after it, and no knife element or generated content exists. _Checks expected behaviour 4, 5._

**Property 4: Still reduced-motion safe.** Every remaining animation sits inside the no-preference block. _Checks unchanged behaviour._

## Choices

- The `data-cut` mark and the `cutting` state stay: they hold the press in its feeding window for 900 ms, and `apps/stories`, `apps/brief`, `site` and their scripts read them. Removing them is a larger change than this fix.
- The lip loses its saw-tooth and shadow. Both lie below the strip, on the paper, and "no line ever crosses the receipt" outranks desk-printer requirement 4.4.
- The browser checks are a script (`site/scripts/printer-stop-checks.ts`, run by hand, like the other picture scripts), not a test, because the suite does not build both apps in a browser for the kit's tests.
