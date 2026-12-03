# Design: Story supplement

## Overview

One new pure module, `apps/stories/src/receipt/supplement.ts`, sets the story as dots. `receiptParts` in `parts.ts` calls it and returns `image` parts (made with `pictureOf` from the kit), then the credit line, the stub and the cut. The old pieces for the story (masthead, dropCap, ornament, textLine for body) are no longer used by this receipt. `pictureParts` is replaced by the plate step of the new module. The kit does not change.

```
ShownStory (text already cleaned) + paper {width, columns}
   -> setSupplement(story, paper) : { blocks: Bitmap[], lines: string[], pages: number }
   -> receiptParts: blocks.map(pictureOf) , credit textLine, stub, cut
```

## Components

- `contentWidth(paper)`: 544 when `paper.width >= 576`, else 352 (the rule `pictureParts` already used).
- `drawable(face, text)`: replaces each character the face lacks with its NFD base letter, else `?`.
- `wrap(face, text, size, maxWidth)`: greedy line breaking. Word widths come from `measureType`; a space is one measured space. A word wider than the line is cut at the character that overflows.
- `setSupplement(story, paper)`: builds, in order, the name plate, the label with its rules, the plate and caption, the title lines, the author, translator and review lines, the reading time, the body, the ornament. Each is a Bitmap of the content width. Adjacent small blocks are joined into one canvas to keep the part count low.
- Body: lines are drawn onto canvases of at most 600 dots. On 80 mm paper a canvas ends at a page end, and the running head is drawn on the next canvas, at its top.
- First letter: `capOf(paragraph)` takes leading non-letters and the first letter. The cap is drawn at 100 dots (`engraveLettering` for a dark tale, `typeBitmap` otherwise). The first three lines start at the cap's width plus 8 dots.
- `readingFace(size)`: `serif` when the size gives a cap height of 12 dots or more, otherwise `headline-sturdy` (capitals only). Every size this module uses gives `serif`, and a test fails if one does not.

## Sizes

| Item | Face | Size |
| --- | --- | --- |
| Name plate | blackletter | fitted, 40 down to 20 |
| Label, reading time | serif, small capitals | 24 (label tracking 2) |
| Caption | serif-italic | 20 down to 18 |
| Title | headline | fitted, 56 down to 30 |
| Author lines | serif-italic | 22 |
| Body | serif | 20, 26 dots line pitch |
| Running head | serif small capitals | 23 (20 gives a cap height of 11, found by Property 6) |
| First letter | serif | 100 |

The cap height of the serif is about 0.68 of the size, so 20 gives 13, 18 gives 12 and small capitals at 24 give 13 (24 times 0.8 times 0.68 is 13). These are checked by a test, not by eye.

## Pages

On 80 mm paper, a page holds at most `PAGE_DOTS` (546) dots of body, gaps included. The first page holds `max(156, 560 - headHeight)` dots of body; the picture alone is taller than 560 dots, so with a picture it holds 6 lines. Units that never split are a line, a gap and the first letter block. A gap at the top of a page is dropped.

## Correctness properties

### Property 1: The set lines hold every word of the story
For any story and any paper, the set body lines joined with a space hold the words of the story text, in order, where a line end may split only a word wider than the line. Checks 4.2, 5.2, 8.1.

### Property 2: The receipt fits and builds
For any story and each of 384, 512 and 576 dot paper, `buildReceipt` succeeds, and the layout has no note of kind `truncated`, `part-removed`, `budget-exceeded`, `unsupported-character` or `column-dropped`. Checks 8.4, 8.5.

### Property 3: Every image is inside the ink limit and one-bit
For every library story at 58 mm and 80 mm, every block Bitmap has `inkReport(...).withinLimit` and is not taller than 600 dots (the plate is the story's own asset and is checked by story-pictures). Checks 4.5, 4.6, 4.7, 5.4, 7.1.

### Property 4: Pictures, or none
A story with a picture has the plate asset's dots in the receipt and the caption under it. A story with no picture has no plate part and no caption. Checks 2.1, 2.3, 2.4.

### Property 5: Pages
At 80 mm a story of 200 lines gives pages of 21 lines after the first, with a running head between each, and no running head at 58 mm or 512. Checks 6.1 to 6.4.

### Property 6: No face below 12 dots
Every text set by the module uses a size whose cap height in the chosen face is at least 12 dots. Checks 4.4.

### Property 7: The first letter
A dark tale has an engraved first letter and a story that is not dark has a plain one, and the cap plus the rest of the first paragraph is the first paragraph. Checks 5.1 to 5.3.

### Property 8: The head
The receipt starts with a block of the name plate and the label, the label text follows the mark, and the translator and review lines appear when the story has them. Checks 1.1 to 1.3, 3.2 to 3.5.

### Property 9: Same dots every time
The same story and paper give equal Bitmaps. Checks 8.3.

### Property 10: Missing glyphs
A story with `ō` or `ū` builds, and the lines show `o` and `u`; the story object is not changed. Checks 3.6, 8.1.

## Reading by screen readers

The body is now dots, so the page's plain text no longer holds the story. The app already shows the receipt as the picture of a printer, and the story text is not read from it. `setSupplement` returns `lines`, the strings that were drawn, so the tests and a later change can offer the text. This is listed as a limit in the record.

## What this does not do

- No justified text. Lines are left aligned (`shortcut: ragged right, justify with hyphens when the kit has hyphenation`).
- No kerning (the kit applies none).
