# Design: The front-exit printer and the connect prompt

## Change

- `press.css`, the slot. The body is 150 u tall (`--tt-u`). The slot is 10 u tall with its bottom 28 u above the body's bottom (`bottom: calc(28 * var(--tt-u))`), `--tt-slot-inset` is 76 px on a laptop and 17 px on a phone, so the slot is the paper plus 20 px (scaled 10 px a side). A rim of `0 0 0 1px var(--tt-slot-rim)` is set per look (mid grey in the light look, white at 28 percent in the dark look). The band moves up to `top: 98u`.
- `press.css`, the paper. Its top is 2 u under the top of the slot: `margin-top: calc(2 * var(--tt-u) - 36 * var(--tt-u))`. The paper keeps `z-index: 2`, so it hangs in front of the face. `.tt-press-slot::after` (z-index 3) is now 5 u tall, opaque `#050405`: it covers the paper's top edge, and the lower 3 u of the slot show the paper entering. The 30 px blank lead is unchanged. The paper's existing `drop-shadow` filter is the faint shadow on the face.
- `press.css`, no tear bar (morning fix 1d). `.tt-press-lip` and its `::before` and `::after`, the `--tt-bar-hi` and `--tt-bar-lo` colours in both looks, and the span in `ScreenPrinter.ts` are deleted. The paper comes straight out of the slot and its top edge stays under the slot's opaque `::after`.
- `press.css`, the tongue starts at the same top as the paper (`36 u` above the body's bottom) and ends 24 px below the body. Morning fix 1d: its saw-tooth mask and the `tt-tongue-out` animation are deleted. It is `visibility: hidden` the moment the paper holds canvases, in every motion setting.
- `press.css`, `.tt-row .tt-connect-button`: secondary look (field background, hairline, 10 px radius), `min-height: 44px`, weight 600, an icon 18 px beside the words.
- `ScreenPrinter.ts` no longer renders the `tt-press-lip` span.
- `PrinterRow.ts`. The Connect button gets the class `tt-button tt-button--secondary tt-connect-button` and an inline `<svg aria-hidden="true">` printer before the words. After an on-screen print (`view.kind === "done"`, USB-capable, no printer, no cancel) the line is `t.connectHint` alone.
- `text.ts`. `connectHint` is "Printed on screen. Connect a printer to print it on paper." (also `kit/web/test/text.unit.test.ts` and `browser-printing/design.md`).

## Correctness properties

**Property 1: Slot geometry.** `bottom: calc(28 * var(--tt-u))`, `height: calc(10 * var(--tt-u))`, `#050405`, a rim variable in both looks, inset 76 px and 17 px on a phone. _Checks requirements 1.1 to 1.4._

**Property 2: The paper starts in the slot.** The paper's margin puts its top 2 u under the top of the slot, the slot's `::after` is opaque and at least 3 u tall, the lead stays 30 px. In the browser, every frame of the feed has the paper's top between the top of the slot and the bottom of its mask. _Checks requirements 2.1, 2.2, 2.5._

**Property 3: No tear bar.** `press.css` has no `.tt-press-lip` rule, no `--tt-bar-*` variable and no pseudo-element on the body or the paper other than the paper's torn foot (`.tt-paper:has(canvas)::after`) and the tongue; `ScreenPrinter` renders no `tt-press-lip` child. In the browser, no element other than the paper overlaps a band 4 to 16 px below the slot, and the paper's pixels in that band match the receipt bitmap's rows. _Checks requirements 2.3, 2.4._

**Property 4: The body shows under the slot.** In the browser the face colour at the left and right of the paper under the slot equals the face's colour. _Checks requirement 1.2._

**Property 5: Unchanged.** The tongue, the tear row, the tear edge and the animations are as before, and every animation is inside the no-preference block. _Checks requirement 2.6._

**Property 6: The prompt.** After an on-screen print with `navigator.usb` present, the status line is the new sentence and the Connect button (44 px or more, with an `aria-hidden` icon) is in the first screen at 1920 by 1080 and 390 wide, for the longest receipt. _Checks requirements 3.1, 4.1, 4.2._

**Property 7: Connected.** With a printer connected, the row shows the name, the light and "Connected" and no prompt. _Checks requirement 4.3._

**Property 8: The tongue is still.** `.tt-press::before` has no `mask`, `animation`, `transform` or `opacity`; `tt-tongue-out` is gone; the `:has(> .tt-paper canvas)` rule hides it. _Checks requirements 5.1, 5.2._

**Property 9: One paper at the start of a print.** In the first 600 ms after Print, on each page, in both looks and widths, and on a second print: at most one `.tt-paper`, no canvas outside it, every frame with canvases is in reveal mode, the first such frame shows 80 px or less, and the tongue never moves. _Checks requirement 5.3._

## Checks

`kit/web/test/press.css.unit.test.ts`, `press.finish.unit.test.ts`, `press-slot.unit.test.ts` (the old geometry, rewritten), and `site/scripts/front-exit-checks.ts`, the measured check `site/scripts/print-start-checks.ts` (the first 600 ms of a print, a frame log from `requestAnimationFrame` plus a picture burst; the site prints on mount, so it has no second print) and `front-exit-checks.ts` (Playwright, three pages, both widths and looks, fake `navigator.usb`).
