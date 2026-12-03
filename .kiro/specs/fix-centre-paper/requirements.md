# Bugfix Requirements: The Morning Paper sits right of centre

## Introduction

On the Morning Paper page the printed receipt sits right of centre on the on-screen paper, and on real paper the dashed tear lines between the to-do stubs stick out to the left. Measured in dots on the drawn receipt (London, 1 December 2026, the sample feeds) before the fix:

| Edition | Paper | Left ink margin | Right ink margin | Without the tear lines |
| --- | --- | --- | --- | --- |
| Morning Paper | 80 mm (576) | 0 | 12 | 12 / 12 |
| Morning Paper | 58 mm (384) | 0 | 12 | 12 / 12 |
| Daily Haunt | 80 mm | 0 | 12 | 12 / 12 |
| Daily Haunt | 58 mm | 0 | 12 | 12 / 12 |

On screen at a laptop width (1366 px, 80 mm), the white paper runs from x 653 to 1287 and the ink from 716 to 1268: 63 px of paper on the left, 19 px on the right.

## Current behaviour

- `buildPaper` makes the margin by indenting every text and picture Part one cell. The kit's tear line (`cut` with style `tear`) takes no indent, so it starts at dot 0 and ends 12 dots from the right edge.
- The kit's canvas surface gives each canvas an inline left margin for the blank paper beyond the print head (32 dots at 80 mm, 40 at 58 mm) and none on the right. The Story dispenser and the site centre the canvas in their own stylesheets; the Morning Paper's `machine.css` does not, so its receipt sits right of centre.

## Expected behaviour

1. The drawn receipt's left and right ink margins are equal within one dot, at 80 mm and 58 mm, for the Morning Paper and the Daily Haunt, with the tear lines counted.
2. Every row that is not a tear line keeps at least 12 dots of paper each side.
3. On the Morning Paper page the receipt canvas is centred on the on-screen paper within one CSS pixel, at laptop and phone width.

## Unchanged behaviour

- The kit's layout rules for `cut` (receipt-layout 27.1, 27.2; stub-additions 2.3): a tear Row still spans the content width in the kit. The tear positions, the Cut_Marks and the stub tear-off on screen.
- The words, the length and the ink of the paper.
- The Story dispenser's and the site's screen paper.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 2 | `apps/brief/test/receipt/margins.test.ts` |
| 3 | `apps/brief/test/e2e/layout.e2e.test.ts` (Property 4) |
