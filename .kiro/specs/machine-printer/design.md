# Design: The printer as an enamel machine

## Parts

- `kit/web/src/press.css`: the body is `.tt-press::before` (80 px, or 67 px with a 6 px lip in the window). The resting slot is `.tt-press:not([data-window="on"])::after`. The knife keeps `::after` while a cut runs. Colours are `var(--tt-*, light fallback)`.
- `kit/web/src/vue/ScreenPrinter.ts`: one new `span.tt-press-band` (aria-hidden). CSS shows it only while `data-window="on"`, so it is stationary: it is a child of the window, not of the paper.
- `.tt-paper:not(:has(canvas))` has no height, shadow or background, so a resting printer shows no slip.
- Variables a page may set: `--tt-printer-w`, `--tt-paper-w`, `--tt-window-h`.

## Correctness properties

1. **Tokens.** Body, brass, status and paper colours come from `--tt-*` variables, with no colour literal other than the two lip colours and shadows. _Requirement 1, 2, 5._
2. **Lip colours.** Light #1f1b18, dark #050405. _Requirement 5._
3. **No strip while printing.** The slot rule excludes `data-window="on"`. _Requirement 5._
4. **Band.** 35 px, 55 percent paper colour, 32 percent black, only in the window, not a child of `.tt-paper`. _Requirement 6._
5. **No blank slip.** A paper without a canvas has no height. _Requirement 3._
6. **Reduced motion.** Animations only inside the no-preference block. _Requirement 2, 8._
7. **Contrast.** `--tt-text-2` on `--tt-enamel` is 4.5 to 1 or better in both looks. _Requirement 9._
8. **Geometry.** The lip equals the bottom of the newest row (round 5 browser tests, unchanged), at 1920 by 1080 and 390 wide. _Requirement 5, 9._

## Choices

- The natural paper width cannot be read in CSS, so the default is the 80 mm width, 576 px, limited to the printer width less 24 px each side.
- The Story dispenser sets `--tt-printer-w: 640px` and `--tt-paper-w: 520px` itself (part of another worker's page work).
