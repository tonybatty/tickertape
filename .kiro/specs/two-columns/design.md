# Design: Two columns

## Overview

One new kit module, `kit/core/src/raster/type/columns.ts`, holds the pure parts both apps share: the switch, the column width, the balanced split, the paging, the legibility measure and the side by side join. Each app uses it where it sets story lines. The kit exports it through `raster/type/index.ts`.

```
units (line, gap, cap block) with heights
   -> columnPages(units, capacityOf)    : pages of { left, right }
   -> joinColumns(leftBitmap, rightBitmap, width) : one Bitmap, rule in the gutter
```

## Kit: `columns.ts`

- `TWO_COLUMNS_ON: boolean`. The one switch (Requirement 5.3).
- `COLUMN_GUTTER = 24`, `MIN_COLUMN_CHARS = 28`.
- `columnWidth(textWidth)`: `floor((textWidth - COLUMN_GUTTER) / 2)`.
- `charsPerColumn(face, size, width)`: `width` divided by the average width of one character in a fixed English sample line, measured with `measureType`.
- `columnsFit(face, size, textWidth)`: `charsPerColumn(face, size, columnWidth(textWidth)) >= MIN_COLUMN_CHARS`.
- `balancedSplit(units)`: the index `k` between 0 and `units.length` that minimises the higher of the height of `units[0..k)` and `units[k..]`, with gaps at the foot of the left and at the top of the right counted as zero. The first best `k` wins.
- `columnPages(units, capacityOf)`: fills a page with units while the total height stays at most `capacityOf(pageIndex)`, then splits the page with `balancedSplit`, and drops a gap at the foot of the left, the top of the right, and the top of a page. A page always takes at least one unit.
- `joinColumns(left, right, width)`: a Bitmap `width` wide. The left column is at x 0, the right at `width - columnWidth(width)`, and a one dot rule is in the middle of the gutter, from the top to the foot. Height is the higher column.

A unit is `{ height: number; gap?: boolean }`. The functions are generic over a unit that has at least these fields.

## Story receipt: `supplement.ts`

`setSupplement(story, paper)` takes `paper.twoColumns` (optional, default `TWO_COLUMNS_ON`). Two columns are used when `paper.width >= 576`, the choice is true and `columnsFit("serif", BODY_SIZE, 544)`.

- The body lines are wrapped at the column width (the first letter block indents inside the left column), and each line row is the column width wide.
- The body units go to `columnPages` with a capacity of `2 * budget - LINE_PITCH` (budget as now: the first page `max(FIRST_PAGE_MIN, FIRST_PAGE_DOTS - headHeight)`, then `PAGE_DOTS`).
- Each page becomes one `joinColumns` Bitmap. The running head is added between pages as now.
- With one column the code path is the one that exists now, so Requirement 5.2 holds by construction.

## Morning Paper: `compose.ts`

`storyColumns(env, paragraphs, twoColumns)` returns image parts for the whole story. It is used by the `story` section in `sections.ts` when `dress.wide` and the choice and `columnsFit("serif", STORY_SIZE, dress.width)` hold, and when the serif draws every paragraph. Otherwise the section stays as now.

- Paragraph lines are wrapped at the column width, units are lines at `STORY_LINE` and a gap of `PARAGRAPH_GAP` between paragraphs.
- `columnPages` pages them at a capacity of 32 lines of `STORY_LINE` in all, so a picture is never taller than 16 lines of a column.
- The head lines (title, author) and the credit stay full width, as now.
- A test reads the words from `env.words`, the same as one column.

## Correctness properties

### Property 1: Balanced split

For any unit heights, `balancedSplit` gives a `k` whose higher column is not higher than the higher column of any other `k`.

_Validates: Requirement 1.3_

### Property 2: Order and completeness

For any units and capacity, the left units then the right units of each page, over all pages, are the input units in order, with only gaps at an edge dropped.

_Validates: Requirements 1.4, 1.5, 7.1_

### Property 3: Page capacity

For any units and capacities, each page's total height is at most its capacity, or the page has one unit.

_Validates: Requirement 3.2_

### Property 4: Same words

For any story, the words set by the paper and by the receipt with two columns are the words set with one column, in the same order.

_Validates: Requirements 1.5, 7.1_

### Property 5: Column height difference

For any story set in two columns, the two columns of a page differ in height by less than one line pitch plus one paragraph gap.

_Validates: Requirement 1.3_

### Property 6: Switch off is the old picture

With the choice false, the story receipt and the paper at both widths are the parts they were before. The golden images check this.

_Validates: Requirement 5.2_

### Property 7: 58 mm is one column

For any story at 58 mm, the choice true gives the same parts as the choice false.

_Validates: Requirement 5.1_

### Property 8: Legibility

The column width of both apps holds at least 28 characters, and a width that holds fewer gives one column.

_Validates: Requirements 4.1, 4.3_

### Property 9: Limits

For the test stories, the paper and the story receipt in two columns stay inside the ink limit, the paper is at most 35 cm at both widths and skins, and no image part is taller than `MAX_BLOCK`.

_Validates: Requirements 2.2, 3.4, 6.1_

## Error handling

A unit or a word that does not fit is handled as in one column. A story the serif cannot draw is set in one column in the paper, so no word is changed.

## Testing

Tests are vitest. The kit tests use `fast-check`. The app tests use the real story library and the sample inputs the other tests use. No network.
