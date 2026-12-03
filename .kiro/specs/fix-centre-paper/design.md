# Design: The Morning Paper sits right of centre

## Cause

Three, all found by measuring dots (see requirements):

- The page prints a different paper from the one `buildPaper` measures. `buildPaper` lays the document out with a content width one cell narrower than the paper (`full - MARGIN`), but the page hands `result.document` to the kit's `usePrinting`, which lays it out again with the printer profile as it is (the whole paper width). Laid out that way, every picture is indented one cell and then centred in what is left, so it sits 6 dots right of centre (18 dots of paper on the left, 6 on the right), and the pixel-font text lines wrap one column wider and reach 1 dot from the right edge at 58 mm.
- The kit's tear line starts its first dash at dot 0, so at 384 and 576 dots it has 0 dots of paper on the left and 8 on the right.
- On screen, `kit/web/src/dom/canvas-surface.ts` sets `margin-left` only, and `apps/brief/src/ui/machine.css` stretches the paper to the column, so the left blank is the kit margin plus the paper padding and the right blank is whatever is left.

The name plate ears, the QR block and the story's column rule were measured and are centred within their pictures.

## Change

- `apps/brief/src/receipt/build.ts`: lay out with `profile.printer` as given, the same profile the page prints with. `indentLeaves` moves text and QR Parts one cell in, and no longer moves pictures: a picture is centred on the whole paper, and every broadsheet picture is the pieces' width (the paper less two cells), so it has one cell each side.
- `kit/core/src/raster/escpos-encode.ts`: `tearLineBitmap` shifts its dashes so the blank before the first dash and after the last differ by at most one dot. Still 8 on and 8 off, on rows 3 and 4. Every user reads the dashes from this one function, so the screen, the PNG and the printer bytes stay the same as each other.
- `apps/brief/src/ui/machine.css`: centre the canvas on the paper the way `apps/stories/src/style.css` and `site/src/front.css` already do (`margin-left: auto !important; margin-right: auto`).
- The remaining pixel-font text lines become pictures in spec `fix-pixel-font-leftovers`, so no text depends on how wide the kit wraps.

## Correctness properties

**Property 1: Equal ink margins.** For both editions at 80 mm and 58 mm, the drawn receipt's left and right ink margins differ by at most one dot, and rows outside tear lines keep 12 dots each side. _Checks expected behaviour 1, 2._

**Property 2: The tear line is centred.** For every width from 16 to 640 dots, the blank before the first dash and after the last differ by at most one dot, and the inner dashes and gaps are 8 dots. _Checks expected behaviour 1._

**Property 4 (layout e2e): The paper is centred on screen.** After Print, at laptop and phone width, the first canvas's left and right gaps to the paper differ by at most one CSS pixel. _Checks expected behaviour 3._

## Choices

- The tear line is fixed in the kit, where it is drawn, rather than moved in the app: the tear Row spans the content width by an approved requirement (receipt-layout 27.2, stub-additions 2.3), and that is unchanged.
- The kit golden pictures `todo-58mm.png` and `todo-80mm.png` (and the judge pack copy) are drawn again, because their tear lines moved 4 dots.
- The screen fix copies the rule the other two apps already use, rather than changing the kit surface, so the kit's tests and the other pages stay as they are.
