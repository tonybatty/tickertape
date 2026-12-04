# Requirements: The on-screen paper at real proportions

ROUND7B-REQUEST.md item 10. The picture of the paper shows real paper: the print area plus a narrow margin each side. This amends desk-printer, which keeps the body at paper plus 96 px.

## Requirements

1. FOR 80 mm paper THE drawn paper SHALL be 80 mm wide and the 576-dot print area 72 mm, so each side has 4 mm of paper.
2. FOR 58 mm paper THE drawn paper SHALL be 58 mm wide and the 384-dot print area 48 mm, so each side has 5 mm. (The request says about 3 mm; the sums 58 - 48 = 10 mm give 5 mm each side, and the request's own totals win.)
3. AT 1920 by 1080 THE 80 mm paper SHALL be drawn about 400 to 460 px wide, and the 58 mm paper in proportion.
4. THE dots SHALL stay crisp: the canvas SHALL be drawn with `image-rendering: pixelated`, and the scale is the one number of px per dot for the page.
5. THE printer body SHALL be the paper width plus 96 px.
6. ON a phone THE paper SHALL fit the column, as group B does.
7. A picture `records/images/round7/eh/paper-scale-compare.png` SHALL set the drawing beside a scale drawing of real 80 mm paper at the same px per mm.

## Request traceability

| Request | Requirement |
| --- | --- |
| ROUND7B item 10: real proportions at 80 and 58 mm | 1, 2 |
| ROUND7B item 10: believable size, crisp dots | 3, 4 |
| ROUND7B item 10: body follows the paper; phone fits | 5, 6 |
| ROUND7B item 10: side-by-side scale picture | 7 |
