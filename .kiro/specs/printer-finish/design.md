# Design: The printer's finish

## Change

- `press.css`, the slot and lip. The body no longer has its own stacking level (`isolation` on the press keeps it under the page's bars). The slot has no transform, so its `::after` (3 px, black 85 percent to clear) can sit above the paper. The paper has `margin-top: calc(1px - 18 * var(--tt-u))`: its top is 1 px under the top of the slot. The lip keeps `z-index: 3`, centred by margins, with `::before` (shadow, 10 px, black 35 percent to clear, from under the teeth) and `::after` (2 px deep teeth, a conic-gradient mask 4 px wide).
- `press.css`, the tear edge. The paper box has no `overflow: hidden`. A `clip-path: inset(0 -40px -40px)` cuts only its top, where the reverse feed hangs rows above the box. Its `::after` is a 3 px strip below the box in the paper colour, masked into 6 px teeth. The paper's drop shadow follows the teeth.
- `canvas-surface.ts`. `begin` takes `blankTailRows` (trailing blank rows of the finished receipt, from `screen-printer.ts`). `reveal` sets the box height to the rows shown minus the rows of tail beyond 13 px, and the last canvases get a negative bottom margin and a `clip-path` for the part cut off. Shortcut: only a reverse feed trims; after a stub is torn off the paper is drawn whole.
- `ScreenPrinter.ts`. Tear buttons sit in `.tt-press-tears` (`tt-button tt-button--secondary`, 44 px).
- `press.css`, front details: the Feed key, plate and lamp colours are custom properties set per look. The pulse is `tt-bulb-glow` with a 1200 ms period inside the no-preference block.
- `press.css`, tongue: `.tt-press::before`, absolutely placed from the slot top to 24 px below the body, with the tear mask. When the paper has a canvas (the print has begun) it animates 280 ms downward and out (`visibility: hidden` at the end); under reduced motion it is hidden at once.
- Gutters: `apps/stories/src/style.css` drops its zero side padding on a phone. Nothing else changes.

## Correctness properties

**Property 1: Slot and lip.** The slot has a 3 px top shadow, the paper's top lies inside the slot, the lip's teeth are 4 by 2 px and its shadow is 10 px from 35 percent. _Checks requirements 1 to 3._

**Property 2: Masthead.** The blank lead of every receipt is longer than the part of the paper under the lip, teeth and shadow. _Checks requirement 4._

**Property 3: Gutters.** At 390 wide the body and the paper lie in 16 to 374 on every page. _Checks requirement 6._

**Property 4: Tear row.** One centred row, 16 px under the paper, 8 px apart, 44 px tall. _Checks requirement 7._

**Property 5: Tear edge.** Teeth 6 by 3 px, at most 16 px of blank above, and the box does not move after the last step. _Checks requirement 8 and 5._

**Property 6: Front details.** The colours of requirements 9 to 11 are in the stylesheet, the contrast is at least 3, and the pulse is inside the no-preference block. _Checks requirements 9 to 11._

**Property 7: Tongue.** The tongue is 24 px long with the same teeth, is gone within 300 ms of a print, and no frame moves the paper's top edge up. _Checks requirements 12 to 14._
