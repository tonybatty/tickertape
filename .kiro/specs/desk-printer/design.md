# Design: The desk printer

## Parts

- `kit/web/src/vue/ScreenPrinter.ts`: draws `div.tt-press-body` (aria-hidden parts: `tt-press-lid`, `tt-press-plate`, `tt-press-key`, `tt-press-band` with `tt-press-screw` x 2, `tt-press-slot`; and the lamp `span.tt-press-lamp` with `data-lamp`), then `tt-paper`, the reader text, `tt-press-lip` and the tear buttons. The root keeps `data-lamp` and `data-haunt`.
- `kit/web/src/press.css`: one stylesheet, CSS only. `--tt-u` is the unit (1px, 112/150 px on a phone). The body is `calc(150px * var(--tt-u))` tall. The paper starts 6 u above the foot of the body, inside the 12 u slot, and the lip is drawn over it.
- `kit/web/src/dom/canvas-surface.ts`: sets `--tt-natural-w` on the printer root (the paper's natural width), so the body and the slot follow the paper width (672 or 480).
- Tokens (set by the pages): `--tt-enamel`, `--tt-enamel-low`, `--tt-brass*`, `--tt-ready`, `--tt-printing`. The dark look sets its own brass values.

## Correctness properties

1. **Sizes.** At 1920 by 1080 the body is paper + 96 px wide and 150 px tall; at 390 wide it is the column wide and 112 px tall. _Requirements 1.1, 1.2._
2. **Parts.** The lid is 30 percent of the body with the 22 px corners; the face has 14 px bottom corners; the seam is 2 px; the plate is 13 px; the lamp 8 px; the key 36 x 20 with `aria-hidden`; the band 8 px; the slot paper + 16 by 12 px `#050405`; the lip 6 px. _Requirements 2, 3, 4.1, 4.2._
3. **Lamp.** Green and still when ready, orange and pulsing while printing, still with reduced motion. _Requirement 3.2._
4. **No paper above the slot.** At rest, during the feed and after, no part of the paper is above the slot's top edge. _Requirement 4.3._
5. **Pictures.** Pictures before, during and after printing at 1920 by 1080 and 390 wide in both looks are in `records/images/round7/a/`. _Requirement 5._
6. **Children.** The Control's children are the body, the paper, the reader text, the lip, then the tear buttons. _Requirement 5.3._
