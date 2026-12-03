# Requirements: Story supplement

## Introduction

The story receipt becomes a page of a literary supplement. It has a small supplement name plate in blackletter, a section label in small capitals between two thin rules, the story's picture as a plate nearly the width of the paper with a caption naming artist and year, then the title, the author, the reading time, a large first letter and, at the end, a small ornament. The reading text is set in an old style serif.

This is Job 4, part 4c, of night 2 (`.worktrees/NIGHT2-REQUEST.md`, `.worktrees/NIGHT2-BRIEF-ADDENDUM.md`). It uses the type and engraving kit of part 4a (`kit/core/docs/type-and-engraving.md`). It does not touch the Morning Paper receipt (part 4b), the Daily Haunt, or the look of any page (job 7). The story picture parts come from the story-pictures spec and are unchanged.

## Glossary

- **Supplement receipt**: the receipt of one story, as this spec defines it.
- **Content width**: 544 dots on 80 mm paper (print head of 576 dots or more) and 352 dots on 58 mm paper (a narrower head, including the 512 dot setting). These are the story plate widths.
- **Set text**: text drawn to dots with `typeBitmap` or `drawType` and sent as an `image` part.
- **Reading size**: the em size of the body, 20 dots. The serif has a cap height of about 0.68 of the size, so 20 gives 13 dots.
- **Page**: on 80 mm paper, a run of body lines about 7 cm (560 dots) deep, followed by a running head.
- **Running head**: a line between two pages: a thin rule, the story title at the left, the page number at the right, a thin rule.
- **Dark tale**: a story whose `mark` is `dark` or `ghost`.
- **Ink limit**: at most 35 percent of dots are ink, and no near-solid band of 20 mm. `inkReport` of the kit checks it.

## Requirements

### Requirement 1: The head of the receipt

**User story:** As a reader who takes a story from the dispenser, I want the slip to look like the top of a page of a literary supplement, so that it feels like a thing worth keeping.

#### Acceptance criteria

1. THE supplement receipt SHALL start with the supplement name plate: the words "Tickertape Supplement" in the `blackletter` face, centred, at the biggest size from 40 down to 20 dots that fits the content width.
2. THE name plate SHALL be followed by a section label in small capitals (`serif` with `smallCaps`), centred, with a thin rule of one dot above it and a thin rule below it, each the full content width.
3. THE section label SHALL be "Ghost Stories" for a story whose `mark` is `ghost`, "Dark Tales" for `dark` and "Short Stories" for `neither`.
4. THE name plate and the label SHALL be the same on 80 mm and on 58 mm paper, except for the size the name plate is fitted to.

### Requirement 2: The picture plate

**User story:** As a reader, I want the story's picture to fill the page like a plate in a book, and I do not want a stand-in when the story has none.

#### Acceptance criteria

1. WHEN a story has a picture, THE supplement receipt SHALL place the plate (the 544 dot plate on 80 mm paper, the 352 dot plate on narrower paper) after the section label, centred, followed by a caption.
2. THE caption SHALL be the text of the picture's caption (the artist and the year first published), centred, in `serif-italic` at the biggest size from 20 down to 18 dots that fits the content width.
3. WHEN a story has no picture, THE supplement receipt SHALL contain no plate and no caption, and no stand-in picture.
4. THE plate dots SHALL be the dots of the plate asset, with no change.

### Requirement 3: Title, author and reading time

**User story:** As a reader, I want to see what the story is, who wrote it and how long it takes.

#### Acceptance criteria

1. THE title SHALL be set in `headline` capitals, centred, over as many lines as it needs, at the biggest size from 56 down to 30 dots at which no word is wider than the content width and no line is wider than the content width.
2. THE author line SHALL read "by <author>", set in `serif-italic` at 22 dots, centred.
3. WHEN the story has a translator, THE receipt SHALL carry "Translated by <translator>" in the same style, under the author line.
4. WHEN the story is awaiting review, THE receipt SHALL carry the awaiting review notice (`SCREEN_TEXT.awaitingReview`) in the same style.
5. THE reading time line SHALL read "A <shelf> minute read", where shelf is the story's shelf, set in small capitals at 24 dots, centred.
6. WHEN a character is not in the face (for example a macron in Hearn's tales), THE character SHALL be drawn as its base letter with the mark removed, and a character with no base letter SHALL be drawn as a question mark. The stored text SHALL NOT change.

### Requirement 4: The reading text

**User story:** As a reader, I want to read the story in an old style serif that I can make out on a thermal slip.

#### Acceptance criteria

1. THE body SHALL be the story text as the print path gives it (`cleanForPrint` applied by the build), set in the `serif` face at the reading size, with 26 dots from one baseline to the next, left aligned.
2. THE set lines SHALL hold every word of the story, in order, with no word changed, added, cut or split except at a line end where a word is wider than the content width.
3. A blank line of 13 dots SHALL separate paragraphs.
4. THE set text SHALL NOT use a size whose cap height is below 12 dots in the `serif` or `serif-italic` face. WHEN a text must be set smaller, THE receipt SHALL use `headline-sturdy` for it.
5. THE body SHALL be set in `image` parts of at most 600 dots in height, so that no part nears the image limit, with no visible join.
6. EVERY image part of the receipt SHALL be within the ink limit.
7. EVERY dot SHALL be black or white. THE receipt SHALL use no grey, no dither and no `fill` stretching.

### Requirement 5: The first letter

**User story:** As a reader, I want a large first letter at the start of the story, like a book.

#### Acceptance criteria

1. THE first paragraph SHALL start with a large first letter in the `serif` face, three lines of body deep. The first three body lines SHALL be set to the right of it, and the later lines under it.
2. THE first letter SHALL be the first letter of the story together with any quote marks or other marks before it. The rest of the paragraph SHALL follow with no word changed.
3. WHEN the story is a dark tale, THE first letter SHALL be an outline filled with engraving lines (`engraveLettering`). OTHERWISE it SHALL be drawn in plain dots.
4. THE first letter SHALL be within the ink limit.

### Requirement 6: Pages and the running head

**User story:** As a reader of a long story on wide paper, I want the text broken into short pages, so that I can tear it and read it in pieces.

#### Acceptance criteria

1. WHEN the paper is 80 mm, THE body SHALL be broken into pages. The first page holds the head of the receipt and at least six body lines. Every later page holds at most 546 dots of body (21 lines at 26 dots, about 7 cm), counting the 13 dot gaps between paragraphs, except the last, which holds the rest. A line, a gap and the first letter block are never split.
2. BETWEEN two pages THE receipt SHALL carry a running head: a gap of 16 dots, a thin rule, a line with the title at the left and "Page <n>" at the right in small capitals, and a thin rule. The running head SHALL be part of the picture dots.
3. WHEN the title is too wide for the running head at 23 dots, THE running head SHALL show the page number only, centred.
4. WHEN the paper is 58 mm or the 512 dot setting, THE body SHALL be one flow with no running head.

### Requirement 7: The end

**User story:** As a reader, I want a quiet end to the story.

#### Acceptance criteria

1. THE body SHALL be followed by a blank line and a small ornament, set with `engraveOrnament` at 320 by 22 dots and centred.
2. THE receipt SHALL then carry the credit line ("<year> edition. Public domain.") and the stub and the cut, exactly as before.

### Requirement 8: What does not change

**User story:** As the owner of the library, I want no story to change and no other receipt to move.

#### Acceptance criteria

1. THE stored text of a story SHALL NOT change. THE receipt SHALL be built from the `text` of the shown story, which the build already passes through `cleanForPrint`.
2. THE receipt of the Morning Paper, the Daily Haunt, the kit's parts and the kit's skins SHALL NOT change.
3. THE same story and paper SHALL give the same dots every time.
4. THE receipt SHALL build with no failure for every story of the library at 58 mm, 512 dots and 80 mm.
5. THE receipt SHALL lay out with no note of kind `truncated`, `part-removed`, `budget-exceeded`, `unsupported-character` or `column-dropped`.

## Traceability

| Request item (night 2, job 4c) | Requirement |
| --- | --- |
| Supplement name plate, blackletter, small | 1.1 |
| Section label in small capitals between rules | 1.2, 1.3 |
| Picture plate nearly full width, caption with artist and year | 2.1, 2.2, 2.4 |
| No picture, no stand-in | 2.3 |
| Title, author, reading time | 3.1 to 3.5 |
| Large first letter, engraved for dark tales | 5.1 to 5.4 |
| Small ornament at the end | 7.1 |
| 80 mm pages about 7 cm with a running head; 58 mm one flow | 6.1 to 6.4 |
| Old style serif; sturdy face below 12 dots | 4.1, 4.4 |
| Never change story text; `cleanForPrint` | 3.6, 4.2, 8.1 |
| Do not touch the Morning Paper receipt | 8.2 |
| Black dots only, ink limit, 80 and 58 mm | 4.6, 4.7, 8.4, 8.5 |
