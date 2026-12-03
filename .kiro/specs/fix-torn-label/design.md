# Design: After a tear-off, the tear-off buttons still say the paper can be torn

## Cause

`ScreenPrinter` read `tearPoints()` without any reactive dependency, and nothing told it the slip was torn.

## Change

- `kit/web/src/vue/use-printing.ts`: `slipTorn` ref, set by a successful `tearOff`, cleared by the next screen print.
- `kit/web/src/vue/ScreenPrinter.ts`: `slipTorn` prop, a counter of torn stubs read at render, the disabled 'Slip torn off' button.
- `kit/web/src/text.ts`: `STUB_TEXT.slipTornButton`.
- `apps/brief/src/ui/Machine.ts`: passes `slipTorn`.

## Correctness properties

**Property 1: A torn slip offers no tear.** With slipTorn true, the rendered Control holds no text starting 'Tear off' and one disabled 'Slip torn off' button. _Checks expected behaviour 2._

**Property 2: slipTorn follows the slip.** slipTorn is false, true after a successful tearOff, and false after the next print. _Checks expected behaviour 2, 3._

## Choices

- The label lives in `STUB_TEXT`, not `SCREEN_TEXT`, because a test pins every key of `SCREEN_TEXT`.
- The Story dispenser never shows a tear button (surfaceReady is false), so it is not changed.
