# Design: Press on screen

## Where it lives

- `kit/web/src/press.css`: the Stylesheet. Custom properties for every colour, so a test can read them.
- `kit/web/src/vue/ScreenPrinter.ts`: adds the class `tt-press`, the `data-haunt` and `data-lamp` attributes, and the Lamp element. The Proof stays the first child.
- `kit/web/src/text.ts`: `PRESS_TEXT` with `lampPrinting` and `lampReady`, apart from `SCREEN_TEXT` so that table and its test stay as they are.
- `kit/web/package.json`: exports `./press.css`.
- Each consumer imports `@tickertape/web/press.css` in its entry file and passes `job` (and, in the Morning Paper, `haunt`).

## Structure

The Press is the old root `div.tt-screen-printer`, now also `.tt-press`. It is a flex column. `order` puts the cast-iron head (drawn by `::before`) and the Lamp above the Proof. The Proof stays first in the DOM, because the click handler and the tests find it there.

- Room: the Press background. Newsprint grey with a faint grain made from a repeating gradient. With `data-haunt="on"` it is near black with a radial light on the Press.
- Body: `::before`, a cast-iron bar with rivets (radial gradients) and a roller.
- Lamp: `span.tt-press-lamp[data-lamp]`, a plate with a round bulb (`::before`). The bulb is amber for `printing`, green for `ready`.
- Proof: `.tt-paper`, off-white, padded by the margin, `max-width: 100%`, `box-sizing: border-box`. Canvases use `mix-blend-mode: multiply` so their white takes the paper's off-white.

## Motion

All motion lives in one block, `@media (prefers-reduced-motion: no-preference)`: the proof rise (`transform` and `clip-path` keyframes, run when `data-lamp="printing"`) and the lamp glow. Outside that block nothing moves, so reduced motion is the default state and not a patch.

## Phone

`min-width: 0` and `max-width: 100%` on the Press and the Proof, and `isolation: isolate` so the head never rises over a page's fixed bar. The Stylesheet leaves canvas sizing to each page: the Morning Paper needs a whole number of screen pixels per dot, while the Story dispenser and the site shrink the canvas to fit. The pages' own `zoom` rules for narrow screens stay.

## Choices

- The lamp state comes from a new optional `job` prop rather than from `surfaceReady`, because `surfaceReady` is true only after the feed ends and cannot say PRINTING.
- The dark Room is drawn inside the Press box and not as a page-wide overlay. An overlay would dim the Print button and the form, which must stay readable.

## Correctness properties

- **Property 1: the Lamp follows the job.** For every `JobState`, `drawing` and `sending` give `data-lamp="printing"` and text PRINTING; every other state, and an absent job, give `ready` and READY. Validates: Requirements 1.3, 1.4, 7.2.
- **Property 2: the API is stable.** For any props, the first child is the Proof with an `onClick`, the hidden text copy is present and the tear buttons are as before. Validates: Requirements 7.1, 7.3.
- **Property 3: haunt only changes the Room.** `haunt` true sets `data-haunt="on"`; false or absent sets `off`; nothing else in the tree differs. Validates: Requirements 3.1, 3.3.
- **Property 4: text is readable.** Each text and background pair in the Stylesheet is 4.5 to 1 or better. Validates: Requirement 5.1.
- **Property 5: reduced motion moves nothing.** Every `animation` and `transition` declaration in the Stylesheet sits inside the no-preference block. Validates: Requirements 4.1, 4.2.
- **Property 6: no sideways scroll.** In Chromium at 320 and 390 px, with a 58 mm and an 80 mm receipt, the page's scroll width is no wider than its client width and the Proof is no wider than the Press. Validates: Requirements 2.2, 6.1, 6.2.
- **Property 7: the haunt press stays visible.** The Press body and Lamp colours are lighter than the dark Room by a contrast of 3 to 1 or better. Validates: Requirement 3.2.
- **Property 8: no new typeface.** The Stylesheet has no `@font-face` and no `url(`. Validates: Requirements 1.1, 8.1.
