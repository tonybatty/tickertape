# Design: The press prints through a slot

## Parts

- `kit/web/src/feed-step.ts` (new, pure): `STEP_ROWS = 32`, `MIN_STEP_MS = 70`, `BLACK_SLOWDOWN = 2.2`, `CUT_MS = 900`, `stepWait(normalMs, blackShare)`, `stepShares(bitmap)` and `planFeed({ shares, rows, dotsPerSecond, longestMs? })`.
- `kit/web/src/screen-printer.ts`: feeds on the grid of 32 rows, waits `plan[step] * rowsDrawn / stepRows`. `setBlackShares(shares)` gives the plan from the final bitmap (from `onReady`). Without it, the share comes from the rows decoded so far.
- `kit/web/src/vue/use-printing.ts`: `windowing` (true while a screen job prints, then through the cut) and `cutting` (true for the 900 ms after a successful screen job). Both stay false for reduced motion, a USB printer and a failed job.
- `kit/web/src/vue/ScreenPrinter.ts`: props `window` and `cut` set `data-window` and `data-cut`. No tear buttons while `window` is true.
- `kit/web/src/dom/canvas-surface.ts`: sets `--tt-feed` (CSS px) on the container at each paint: the bottom of the newest row.
- `kit/web/src/press.css`: the window, body, lamp, slot, knife and jolt. `--tt-window-h` is the height. All motion is in the no-preference block.
- Pages: `apps/brief` sets `--tt-window-h` and no longer scrolls the frame while feeding. `apps/stories` sets `--tt-window-h`, clears the dock once at the start of the window, and settles after the cut. The site hello receipt uses the default height.

## Geometry

`slot = windowHeight - 67px`. The paper is absolutely placed at `top: 0` and moved with `transform: translateY(slot - var(--tt-feed))`. It moves only along y. The body (`::before`, z-index 2) covers the paper below the slot. The lip is the body's top border, 6 px.

## Correctness properties

1. **Step size.** Every feed step draws at most 32 rows and the grid is 32 rows. _Requirement 2.1._
2. **Slow-down math.** `stepWait(n, b) = max(70, n) * (1 + 2.2 b)`, so a blank step is normal, half black is 2.1 times, solid black is 3.2 times. _Requirements 2.2, 2.3._
3. **Floor.** No planned wait is under 70 ms unless the receipt is longer than the longest feed. _Requirement 2.2, 2.4._
4. **Longest feed.** For any plan, the planned total is at most the longest feed when the receipt is longer than it, and equals it when the blank steps can pay. _Requirement 2.4._
5. **Speed.** For a short receipt the total is at least rows / dotsPerSecond and at most 3.2 times that plus one floor. _Requirement 2.4._
6. **Geometry.** At 1920 by 1080 and 390 wide, during the feed the slot lip y equals the bottom of the newest row. _Requirements 1.3, 1.5, 1.6._
7. **No page scroll.** On the Morning Paper the page and the frame do not scroll while feeding. The Story dispenser clears the dock by 12 px. _Requirement 1.8._
8. **Reduced motion.** No window, no sleep, finished receipt at once. _Requirement 4.1._
9. **Failed job.** No cut, window gone. _Requirement 3.4._
10. **Layout restored.** After 900 ms `data-window` is gone and tear buttons are back. _Requirements 1.9, 1.10, 3.1._
11. **Cut styling.** The knife is 3 px, dashed, 220 ms, and the jolt keyframes are at 25, 31, 40, 50 and 62 percent with linear timing. _Requirement 3.2, 3.3._

## Choices

- The longest-feed limit is exact only because the page gives the printer the share of black dots of the whole receipt (`setBlackShares`). Without it, the cap is by proportion only.
- A receipt longer than 5,485 rows (12 s at 70 ms a step) has no floor: the longest feed wins.
