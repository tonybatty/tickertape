# Bugfix requirements: masthead price box on the page

## Introduction

On the Morning Paper page the masthead's right box reads "No. 338 / PRICE / NE PENN" instead of "PRICE ONE PENNY". Item 4 of `POLISH-2-REQUEST.md`. An earlier unit test (`apps/brief/test/receipt/masthead-boxes.unit.test.ts`) passed because it only measures clear paper between the ink and the box line, so a letter that was cut off cleanly still left paper beside it.

## Current behaviour

1. WHEN the Morning Paper is built for wide paper (80 mm, 576 or 512 dots), THE right masthead box is 96 dots wide, so its text area is 80 dots wide.
2. "ONE PENNY" in small capitals is 107 dots wide, and the letter size cannot drop below 9 dots (`MIN_CAP_DOTS`). `setBlock` centres the line and cuts what falls outside the 80 dots, so the "O" and the "Y" are not in the receipt's bitmap. The page, the screen printer and a real printer all get that bitmap.
3. The look (light or dark) and the printer surface play no part: the bitmap is wrong before any scaling.

## Expected behaviour

1. EVERY word in both masthead boxes SHALL be in the bitmap in full, with at least 4 dots of clear paper each side, on 80 mm (576 and 512 dots) and 58 mm paper, in both editions.
2. WHEN "ONE PENNY" does not fit on one line in the box, THE box SHALL set the price as "PRICE", "ONE", "PENNY" on three lines.
3. A test SHALL read the bitmap along the page's own path (`buildPaper`, then `runJob`, as `usePaper` does) and find each word drawn in full, so a clipped letter fails it.

## Unchanged behaviour

1. On 58 mm paper the box keeps "PRICE" and "ONE PENNY" on two lines.
2. The ink limit, black dots only and the 45 cm fit hold, as `masthead-boxes.unit.test.ts` checks.
3. The Haunt edition's bat box and the left box are not changed.
4. The name plate's size and place are not changed.
