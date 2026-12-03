# Design: The downward feed

## Parts

- `kit/web/src/surface.ts`: `Surface` gets an optional `reveal(rows)`: the paper shows only its last `rows` rows.
- `kit/web/src/screen-printer.ts`: `setFinalBitmap(bitmap)` (given by `usePrinting` at `onReady`). With it the printer feeds in reverse: at each step, `n` rows are due (as now, from the bytes decoded so far and the stepped plan), the tiles holding rows `[total - n, total)` are painted from the final bitmap, and `surface.reveal(n)` is called. The bytes sent and the result are unchanged. Without a final bitmap the printer feeds forward as before (shortcut: for callers that do not pass it).
- `kit/web/src/dom/canvas-surface.ts`: `reveal(rows)` sets the height of the paper box to the last `rows` rows (`data-reveal="on"`, clipped, canvases anchored to the bottom). `--tt-feed` and `onFeed` are removed. Canvases are zoomed with `zoom = min(1, boxWidth / naturalWidth)`, kept on resize.
- `kit/web/src/vue/use-printing.ts` and `ScreenPrinter.ts`: `windowing` becomes `feeding` and the `window` prop becomes `feeding` (`data-feeding`). The tear buttons wait while it is true.
- `kit/web/src/press.css`: the press window rules are removed. The jolt moves the paper sideways and down only.
- `kit/web/src/dom/browser.ts`: `showPrinter(doc, win)` scrolls once, smoothly (at once with reduced motion), when the printer is out of view.
- Pages: no inner scroll box on the Morning Paper; no settling scroll and no dock clearing on the Story dispenser (they call `showPrinter` at the start); padding under the receipt for the fixed bars.

## Correctness properties

1. **Reverse.** The rows shown after each step are the last rows of the final bitmap, and after the last step all of it. _Requirement 1.3._
2. **Same bytes.** The bytes sent to a fake USB printer equal the document's bytes in top to bottom order. _Requirement 5.1._
3. **Printer fixed.** The printer's rectangle is the same before, during and after a print on all three pages. _Requirement 1.1._
4. **No scroll.** The page scroll does not change during a print except for the one scroll when the printer is out of view. _Requirement 2.2._
5. **Fit.** At 390 wide the receipt is no wider than its column. _Requirement 3.1._
6. **Masthead.** After the print the first line under the slot is the masthead and the screen shows the finished receipt. _Requirements 1.3._
7. **Reduced motion.** The finished receipt is complete at once. _Requirement 4.3._
8. **Cut.** The jolt moves the paper only and the printer's rectangle does not change. _Requirement 4.2._
9. **Clearance.** The last line of the receipt can scroll clear of the fixed bars. _Requirement 2.3._
10. **Old window gone.** No `data-window`, `--tt-window-h` or `--tt-feed` is left in the source. _Requirement 1.1._
