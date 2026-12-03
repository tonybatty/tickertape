# Requirements: The press prints through a slot

The on-screen press prints like a real receipt printer. While a job prints, the paper is pushed up out of a slot and the newest row is always at the slot. When the cut is done, the finished receipt goes back to today's layout. Nothing here changes a receipt document or what prints on real paper. It is the on-screen animation and its presentation only (ROUND5-REQUEST.md, group C, parts 1 to 4).

## Requirements

### 1. The paper rises out of a slot

**User story:** A visitor who presses Print watches a receipt come out of a printer, newest line at the slot, the top rising away.

1. WHILE a job prints on the screen printer, and for the cut that ends it, THE press SHALL be a fixed window (`data-window="on"`).
2. THE window height SHALL be, on the Morning Paper, `max(320px, 100vh - 320px)`, and on the Story dispenser `min(512px, 70vh)`. Other pages take `min(420px, 70vh)` from `press.css`.
3. THE printer body SHALL be 67 px tall at the foot of the window. Its top edge is the slot. Its dark lip is 6 px and faces up.
4. THE lamp SHALL sit on the body, 20 px above the bottom of the window.
5. THE paper SHALL sit behind the body, and the bottom of the newest printed row SHALL be exactly on the slot, which is the top of the body. Paper below the slot is hidden by the body. Paper above the window is clipped.
6. EACH time rows are drawn, THE whole paper SHALL move up by the height of those rows.
7. THE receipt SHALL keep its width, position and pixel scale. THE paper SHALL move only vertically, with no scaling.
8. WHILE the window shows, THE page SHALL NOT scroll to follow the paper. On the Morning Paper the frame stays still. On the Story dispenser the page SHALL scroll once, if needed, so the whole press is above the fixed dock with 12 px to spare.
9. WHILE the window shows, THE tear buttons SHALL NOT be shown.
10. WHEN the cut has finished, THE press SHALL return to today's layout, and the frame or page SHALL come to rest at the top of the receipt as it does now.
11. THE short rise animation on the paper at the start of a job SHALL be removed.

### 2. A stepped feed that slows on pictures

1. THE paper SHALL move in steps of 32 dot rows.
2. EACH step SHALL wait its normal share of the feed time, and never less than 70 ms.
3. THE wait of a step SHALL be multiplied by `1 + 2.2 * b`, where `b` is the share of black dots in that step.
4. THE overall rules SHALL stay: feed speed `max(feedDotsPerSecond, rows / PRESS_FEED_LONGEST_SECONDS)`. WHEN the receipt is longer than the longest feed, THE total SHALL be exactly the longest feed: the floor of 70 ms no longer applies and the extra time of black steps is taken back from blank steps.
5. A tap on the paper SHALL finish the feed at once.

### 3. The cut

1. WHEN a job on the screen printer finishes successfully, THE press SHALL stay in the window view for 900 ms.
2. IN the first 220 ms, A dashed line 3 px tall, in dark ink, SHALL draw across the paper at the slot from left to right, speeding up.
3. THE paper SHALL jolt once, with straight moves and no easing: at 25% of the 900 ms it is at rest, at 31% it is 6 px up and 2 px right, at 40% it is 3 px below rest and 1 px left, at 50% it is 1 px above rest, and from 62% it is still.
4. A failed job SHALL have no cut. It stops where it stopped.

### 4. Reduced motion

1. WHEN the visitor asks for reduced motion, THE press SHALL show no window, no steps, no knife and no jolt. The finished receipt SHALL appear at once in today's layout.

### 5. Limits

1. THE change SHALL stay in the browser layer. The core SHALL stay free of page code. Real printing SHALL NOT change.

## Roadmap traceability

| Round 5 request | Requirement |
| --- | --- |
| C1 window, body, slot, lamp, paper, no scroll, tear buttons, return, rise removed | 1.1 to 1.11 |
| C2 stepped feed, floor, black slow-down, timing rules, tap | 2.1 to 2.5 |
| C3 cut, knife, jolt, failed job | 3.1 to 3.4 |
| C4 reduced motion | 4.1 |
