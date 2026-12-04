# Bugfix Requirements: The tear lip stays off the paper, and the paper stops without a jolt

## Introduction

Two faults in the on-screen printer (`kit/web/src/press.css`, `kit/web/src/vue/ScreenPrinter.ts`). Measured on the Story dispenser and the Morning Paper, light and dark, at 1920 by 1080 and 390 wide, before the fix (`records/2026-12-03-printer-stop.md`):

- The paper's top edge is 12 CSS px (9 px on a phone) above the bottom of the lip, in every case. The lip is a brass strip drawn over the paper, with a saw-tooth edge and a shadow under it, so it covers the first lines. On the Story dispenser "Tickertape Supplement" is cut off under it.
- When the last line is out, the paper moves for 900 ms: the cut animation jolts it right, down and up (up to 5 px), and the paper's box changes after the cut ends. The paper does not stop where it stays.

## Current behaviour

1. `.tt-press > .tt-paper` has `margin-top: calc(-12 * var(--tt-u))`, so its top edge starts 12 px inside the body, and `.tt-press-lip` (z-index 3, a sibling after the paper) is drawn across it, with a `::before` shadow and a saw-tooth `::after` hanging below the strip.
2. WHEN a job ends on the screen, `data-cut="on"` runs `tt-knife` (a dashed line over the paper, 220 ms) and `tt-jolt` (the paper translates, 900 ms).

## Expected behaviour

1. THE tear lip SHALL be part of the printer body: a child of `.tt-press-body`, at its foot, with no shadow or tooth below the body.
2. THE paper SHALL start at the bottom edge of the printer body. THE bottom edge of the lip, and of the whole body, SHALL be at or above the top edge of the paper, before, during and after printing.
3. THE first drawn row of the receipt SHALL be fully visible after printing: nothing is drawn over it.
4. WHEN the last line is out, THE paper SHALL stop in exactly the position it stays in. Its bounding box, sampled every 50 ms from the last feed step to 1.5 s after it, SHALL NOT change at all.
5. THE screen SHALL show no cut animation: no knife line, no jolt, and no element or generated content for them. (This replaces press-slot requirement 3.2 and 3.3, and the cut parts of the round 5 press-slot requirement. Real printers still cut: the cut bytes and the cut marks are unchanged.)

## Unchanged behaviour

- The stepped reverse downward feed (`downward-feed`), the tap to finish the feed, and the tear buttons waiting until the job ends.
- Reduced motion: still no steps and no animation.
- The `cutting` state and the 900 ms hold in `useScreenPrinting`, and the `data-cut` mark on the press, so pages and scripts that wait on it still work.
- The look of the body, lid, plate, lamp, key, band and slot, the lamp's glow, the paper width and position, and everything the receipt prints.
- A failed job still stops where it stopped.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 2 | `kit/web/test/press.css.unit.test.ts`, `kit/web/test/press.control.unit.test.ts`, `site/scripts/printer-stop-checks.ts` |
| 3 | `site/scripts/printer-stop-checks.ts` |
| 4, 5 | `kit/web/test/press-slot.unit.test.ts`, `kit/web/test/press.css.unit.test.ts`, `site/scripts/printer-stop-checks.ts` |
