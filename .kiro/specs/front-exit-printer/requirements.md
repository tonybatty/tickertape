# Requirements: The front-exit printer and the connect prompt

## Introduction

Morning fixes 1b, items 1 and 2 (`MORNING-1B-REQUEST.md`), for the on-screen printer in `kit/web/src/press.css`, `kit/web/src/vue/ScreenPrinter.ts` and `kit/web/src/vue/PrinterRow.ts`, on the site, the Story dispenser and the Morning Paper.

This spec amends `desk-printer` requirement 4 (the slot is no longer at the foot of the face and there is no lip), `printer-finish` requirements 1 to 4 and 12 (the slot, lip and tongue geometry) and `printer-settings` requirement 1.4 (the hint after an on-screen print). It keeps the rest of those specs: the feed, the tongue, the tear row, the stop at the end of the feed (`printer-stop` 4 and 5), the tear edge at the foot of the paper and reduced motion. Nothing here changes a receipt document or what prints on real paper. The Morning Paper's receipt in `apps/brief/src/receipt` is not touched.

## Requirements

### 1. The slot in the front face

1. THE slot SHALL sit in the front face of the body, with its bottom edge 28 px above the bottom of the body on a laptop, scaled by `--tt-u` on a phone (about 21 px at 390 wide).
2. THE front face SHALL continue below the slot, so the body shows under the slot on both sides of the paper.
3. THE slot SHALL be 10 px tall (scaled), near-black inside (`#050405`), and 10 px wider than the paper on each side (scaled), with a thin lighter rim, visible in both looks.
4. THE brass band and its screws SHALL sit above the slot, clear of it.

### 2. The paper

1. THE paper's top edge SHALL start inside the slot and SHALL NOT be visible in any frame of the feed or after it. The top part of the slot SHALL be drawn over the paper, opaque near-black, and cover the paper's top edge.
2. THE paper SHALL hang in front of the lower front face and on past the bottom of the body.
3. THE paper SHALL cast a faint shadow on the front face below the slot.
4. THERE SHALL be no tear bar on the screen: no strip, saw-tooth edge, metal colour or shadow of one, on any page, in either look, at any width. NOTHING SHALL be drawn across the paper below the slot except the paper's own receipt picture. THE paper SHALL come straight out of the dark slot.
5. THE masthead SHALL be fully visible after printing, and the blank lead SHALL stay as it is.
6. THE feed, the tongue, the tear buttons, the stop-dead end and reduced motion SHALL NOT change. THE tongue SHALL start inside the slot like the paper.

### 5. No cutter and no second receipt (morning fix 1d)

1. THERE SHALL be no saw-tooth or jagged edge on the printer itself: not on the slot, its rim or its cover, not on the tongue, not on any pseudo-element of the body. THE tongue's foot SHALL be straight. ONLY the receipt's own torn foot on the paper MAY be jagged.
2. THE tongue SHALL NOT move, fade or slide when a print starts. IT SHALL be gone in the first frame in which the paper holds canvases, in every motion setting.
3. DURING the first 600 ms after Print, exactly one paper SHALL hold canvases, no canvas SHALL lie outside the paper, no finished receipt SHALL show before the feed, and nothing SHALL slide away under the new paper. THIS SHALL hold for a second print after a first.

### 3. The connect button

1. WHEN the browser can print over USB and no printer is connected, THE "Connect a printer" button SHALL be a clear button in the shared secondary button style with a small printer icon (inline SVG, `aria-hidden`), at least 44 px tall, with its words always shown.

### 4. The connect prompt

1. WHEN a print has finished on the screen, the browser can print over USB, no printer is connected and the visitor did not cancel the chooser, THE status line above the printer SHALL read "Printed on screen. Connect a printer to print it on paper." and the Connect a printer button SHALL stand next to it. THIS line SHALL replace the old hint ("The receipt can also go to a real printer.") and the page's "done" line.
2. THE prompt SHALL be in the status row right above the printer, never only at the foot of the receipt. AFTER an on-screen print of the longest receipt (the Morning Paper with every section on, and a 5 minute story) THE prompt SHALL be inside the first screen without scrolling at 1920 by 1080 and at 390 wide.
3. ONCE a printer is connected, THE row SHALL show the printer's name with the green light and "Connected", as now.

Morning fix 1d (`MORNING-1C-REQUEST.md`) removed the tear bar: requirement 2.4 now says there is none, and the old 12 px shadow below the slot is gone with it. The real printer's cut bytes, the tongue's torn foot and the receipt's torn bottom edge are unchanged.

## Requirements traceability

| Request | Requirement |
| --- | --- |
| Item 1: slot position, face below the slot | 1.1, 1.2 |
| Item 1: slot size, rim, width | 1.3, 1.4 |
| Item 1: paper top edge never visible, hangs in front | 2.1, 2.2 |
| Item 1: shadow on the face | 2.3 |
| Item 1: tear bar (removed by morning fix 1d), nothing across the paper | 2.4 |
| Item 1: masthead, feed, tongue, tear row, stop, reduced motion | 2.5, 2.6 |
| 1d: no saw-tooth on the printer | 5.1 |
| 1d: two receipts at the start of a print | 5.2, 5.3 |
| Item 2: clear button with icon, second most important | 3.1 |
| Item 2: line above the printer, replaces the hint, connected state | 4.1, 4.3 |
| Item 2: visible without scrolling after the longest print | 4.2 |
