# Requirements: The press feeds the paper

## Introduction

The judges mostly watch the demo video, filmed at 1920 by 1080 (phones at 390 wide). Today each press can show a finished paper at once, the feed is too fast to see (2,400 dots a second), the Morning Paper page does not follow its paper, the site's receipt frame leaves empty space, and the Story dispenser page moves while the slip prints. This spec makes the press wait, then feed at the pace of a receipt printer, and keeps the page still. Source: `records/2026-12-03-polish.md`, Group 2.

## Glossary

- **Feed speed**: `PRESS_FEED_DOTS_PER_SECOND` in `kit/web/src/profile.ts`, the dots of paper the screen feed shows each second.
- **Longest feed**: `PRESS_FEED_LONGEST_SECONDS` in the same file, the most seconds a long receipt takes. A receipt that would take longer feeds faster.
- **Frame**: the box the paper moves inside. On the Morning Paper it is `.machine-paper`.
- **Newest row**: the last row of the paper that has been fed.

## Requirements

### Requirement 1: Each press waits, then feeds at a visible pace

**User story:** A judge watching the video sees the paper come out of the press, not a paper that is already there.

1. WHEN a press page opens, THE press SHALL show no printed paper. It shows an empty press, or a plain waiting line.
2. THE feed speed SHALL be one constant, `PRESS_FEED_DOTS_PER_SECOND`, and both web profiles SHALL take it.
3. WHEN Print is pressed, THE Screen_Printer SHALL feed the paper at the feed speed, except that a receipt SHALL NOT take longer than `PRESS_FEED_LONGEST_SECONDS`.
4. THE full Morning Paper (35 cm, about 2,800 dots) SHALL take 6 to 10 seconds to feed.
5. WHILE the device asks for reduced motion, THE press SHALL show the finished paper at once, with no animation and no moving part.
6. A tap on the paper SHALL still finish the feed.

### Requirement 2: The Morning Paper press follows the paper

1. WHILE the paper feeds on a screen 1100 px wide or more, THE Frame SHALL be no taller than the window, and THE browser page SHALL NOT scroll.
2. AS the feed advances, THE Frame SHALL keep the newest row in view, so the dark hours, the to-dos, the sudoku, the riddle and the card each pass through the window.
3. WHEN the feed ends, THE Frame SHALL come to rest at the top of the paper, so the name plate is readable, and the visitor MAY scroll the Frame or the page.
4. WHILE the device asks for reduced motion, THE Frame SHALL show the finished paper at once and SHALL NOT scroll by itself.
5. WHEN the page opens, THE Morning Paper page SHALL draw no paper until Print is pressed. The Fits list and the build checks SHALL still work from the built paper.

### Requirement 3: The site's hello receipt feeds, and its frame fits it

1. WHEN the site opens, THE hello receipt SHALL feed out for about 3 seconds (`HELLO_FEED_SECONDS` in `site/src/main.ts`).
2. WHILE the device asks for reduced motion, THE hello receipt SHALL show finished at once.
3. WHEN the feed ends, THE press SHALL have no empty space under the receipt: the gap between the bottom of the receipt and the bottom of the press SHALL be at most 48 px at 1920 by 1080, 1366 by 768 and 390 wide.
4. THE page SHALL NOT scroll sideways at 390 wide.

### Requirement 4: The Story dispenser does not jump while it prints

1. WHEN a story starts to print, THE Screen_Printer SHALL give the Surface the final number of rows, so the Surface makes each canvas at its final height before the first row is drawn.
2. WHILE the slip feeds, THE Story dispenser page SHALL NOT scroll, and the boxes of the page (the receipt, the status line, the dock) SHALL NOT change place or size.
3. WHEN the job ends, THE page SHALL move at most once, smoothly (or at once with reduced motion), to put the top of the story in view.
4. THE waiting state SHALL show no paper.

### Requirement 5: Quality

1. THE pages SHALL NOT scroll sideways at 1920 and at 390 wide.
2. THE text in the press SHALL keep its contrast. THE press CSS SHALL still hold every colour as a custom property.
3. Tests SHALL NOT use the network.

## Requirements traceability

| Request (Group 2) | Requirement |
| --- | --- |
| 1. Press starts empty or waiting; Print feeds at a printer's pace | 1.1 to 1.6 |
| 2. Morning Paper press follows the paper in a 1920 by 1080 window | 2.1 to 2.5 |
| 3. Site hello receipt feeds; frame fits it on laptop and phone | 3.1 to 3.4 |
| 4. Story dispenser does not jump while printing | 4.1 to 4.4 |
