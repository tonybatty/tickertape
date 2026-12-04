# Bugfix Requirements: The story ticket and the site finish

## Introduction

Two small things a visitor sees in the first two minutes (Polish 2, items 8 and 10). Unit: one dot is one CSS pixel at the page's paper scale on the Story dispenser (80 mm is 576 dots), so a 16 dot inset is the 16 px the page's picture margin already has (the set pages are 544 dots wide on 576 dots of paper, 352 on 384).

Measured on the Story dispenser receipt bitmap before the fix (fixed story, 1,042 words):

| Paper | Dashed rule | Ticket text centre | Paper centre |
| --- | --- | --- | --- |
| 80 mm (576) | 98 to 465 | about 286 | 287.5 |
| 58 mm (384) | 14 to 381 | about 200 | 191.5 |

## Current behaviour

- The ticket is the kit's `stub` part: a 58 mm block of text lines. Text lines move in whole cells (12 dots), and `buildReceipt` adds one more cell to every text line, so the centre of the ticket text is off the paper centre by up to 9 dots and the rules are not the same distance from each edge. On 58 mm paper the 32 cell rule is wider than the 30 cells of room, so its right end is 3 dots from the edge and the rule is not inset on the left.
- The site's two card buttons wrap their label onto two left aligned lines at 1440 and 1920 wide.
- In the code sample and the repository steps, long lines wrap, which breaks indentation, and on a phone the clone address breaks inside a word.
- The hello receipt's text, ticks and ornament rows reach both edges of the paper. The Story dispenser receipt keeps 16 dots each side.

## Expected behaviour

1. On the Story dispenser receipt bitmap at 80 mm and 58 mm, the "Story ticket" line, the word count line and the shelf line each have their ink centre within 1 dot of the paper centre.
2. Both dashed rules start 16 dots from the left edge and end 16 dots from the right edge, at 80 mm and 58 mm, so they are never off the paper.
3. On the site at 1440 and 1920 wide, "Open the Story dispenser" and "Open the Morning Paper" each sit on one centred line in a button at least 44 px tall.
4. In the code sample and in the repository steps, long lines do not wrap. The block scrolls sideways inside itself and has 16 px of padding. At 390 wide the page itself does not scroll sideways.
5. On the hello receipt bitmap, the blank columns at the left and right edges are each at least as many as on the Story dispenser receipt (the one cell, 12 dots, that the Story dispenser keeps at the side of its text), at 80 mm and 58 mm.

## Unchanged behaviour

- The kit's `stub` part and every other receipt (Morning Paper, Daily Haunt, gallery, playground).
- The words of the ticket: "Story ticket", "<n> words", "<kind>, <n> min".
- The story text, the credit line and the cut.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 2 | `apps/stories/test/receipt.ticket.test.ts` |
| 3, 4 | `site/test/finish.browser.test.ts` |
| 5 | `site/test/hello-margin.unit.test.ts` |
