# Design: The press feeds the paper

## Changes

- `kit/web/src/profile.ts`: `PRESS_FEED_DOTS_PER_SECOND = 400` (50 mm a second at 8 dots a millimetre) and `PRESS_FEED_LONGEST_SECONDS = 12`. Both profiles use the first. A 1,250 word story (9,600 rows) would take 24 s at 400, so the longest feed makes it 800 dots a second.
- `kit/web/src/surface.ts`: `begin` takes an optional `totalRows`. A Surface that does not use it ignores it.
- `kit/web/src/dom/canvas-surface.ts`: with `totalRows`, each canvas is made at its final height before the first row, so the page height is final at the first row and nothing below the paper moves. A new optional fourth argument `onFeed(bottomPx)` is called after each paint with the bottom of the newest row, in CSS pixels from the top of the container.
- `kit/web/src/screen-printer.ts`: `setTotalRows(rows)` (like `setCutMarks`) is kept until the next call. `open()` passes it to `surface.begin`. The feed speed of a send is `max(feedDotsPerSecond, totalRows / PRESS_FEED_LONGEST_SECONDS)` when the total is known.
- `kit/web/src/vue/use-printing.ts`: `onReady` calls `screen.setTotalRows(bitmap.height)`.
- `apps/brief/src/ui/usePaper.ts`: `preview()` always rebuilds, and draws only after a paper was printed. `apps/brief/src/ui/Machine.ts` shows a waiting line while nothing has printed.
- `apps/brief/src/main.ts` and `machine.css`: on 1100 px and wider, `.machine-paper` is at most the window high minus the head and the controls and scrolls inside. `onFeed` sets its `scrollTop` so the newest row is at its foot. When the job is done it returns to the top.
- `site/src/main.ts`, `front.css`: the profile is `GENERIC_58MM` with `feedDotsPerSecond = rows / HELLO_FEED_SECONDS`. The 19.5 rem minimum height is removed, because the canvas is now at final height from the first row.
- `apps/stories/src/app.ts`, `main.ts`: no `scrollToEnd` while the slip feeds. The cover keeps its place until the job ends and the page settles once.

## Correctness properties

**Property 1: One feed speed.** Both web profiles have `feedDotsPerSecond` equal to `PRESS_FEED_DOTS_PER_SECOND`, and a full Morning Paper (2,800 rows) takes 6 to 10 s. _Checks 1.2, 1.3, 1.4._

**Property 2: The longest feed.** For any receipt whose total rows are known, the seconds slept are at most `PRESS_FEED_LONGEST_SECONDS` plus one step. _Checks 1.3._

**Property 3: The Surface gets the total.** `surface.begin` gets `totalRows` equal to the bitmap height, and a canvas Surface makes each canvas at its final height at its first paint. _Checks 4.1._

**Property 4: Reduced motion shows all.** With reduced motion, the first `send` paints all rows and sleeps for no time. _Checks 1.5, 2.4, 3.2._

**Property 5: Waiting.** On a fresh page, no canvas is in the press: Morning Paper, Story dispenser. _Checks 1.1, 2.5, 4.4._

**Property 6: The Frame follows.** At 1920 by 1080, during the feed, the page does not scroll, the newest row is inside the Frame, and the Frame has shown each of the dark hours, the to-dos, the sudoku, the riddle and the card. _Checks 2.1, 2.2._

**Property 7: Rest.** After the feed, the Frame is at its top and the page has no sideways scroll. _Checks 2.3, 5.1._

**Property 8: The site frame fits.** After the feed, the gap under the receipt is at most 48 px at 1920 by 1080, 1366 by 768 and 390 wide. _Checks 3.3, 3.4._

**Property 9: The hello receipt feeds.** At the first second the receipt is part drawn, and at the end it is whole. _Checks 3.1._

**Property 10: The dispenser stands still.** While the slip feeds, the page scroll does not change, the layout shift score is 0, and the bounding boxes of the receipt, the status line and the dock do not change. _Checks 4.2, 4.3._

## Choices

- A phone keeps the page scroll for the Morning Paper. A scrolling box inside a scrolling page is hard to use with a thumb, and `fix-print-shows-paper` already brings the paper into view.
- The longest feed is an addition to the one constant. Without it a long story takes 24 s.
- The paper is made at its final height up front, so the unprinted part is blank paper under the slot. The alternative, a frame with a hidden overflow, needs the same height.
