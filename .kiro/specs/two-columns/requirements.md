# Requirements: Two columns

## Introduction

On 80 mm paper, the story text of the Morning Paper and of the story receipt is set in two columns, like a newspaper. The text is balanced as a whole: both columns end at about the same height, a column breaks only between lines, and a heading spans both columns. On 58 mm paper the text stays one column.

This is Job 8 of night 2 (`.worktrees/NIGHT2-REQUEST.md`, `.worktrees/NIGHT2-BRIEF-ADDENDUM.md`). It changes only how story lines are placed. It does not change a story's text or label, the pictures, the faces or the page look.

Two columns are on only when they pass the checks in Requirement 6. If any check fails, the one-column default stays and the code stays on the branch behind an off switch (Requirement 5).

## Glossary

- **Column text**: the body lines of a story, set in the old style serif, that the two columns hold. A heading, a title, a picture, a label and a running head are not column text.
- **Unit**: a line of column text, a paragraph gap, or the first letter block (three lines high). A unit is never split.
- **Gutter**: the 24 dots between two columns. A one dot vertical rule sits in the middle of it.
- **Column width**: (text width minus the gutter) divided by two, rounded down.
- **Balanced split**: the place between two units that makes the higher of the two columns as low as possible. A gap at the foot of the left column or the top of the right column counts as no height.
- **Ink limit**: at most 35 percent of dots are ink, and no near-solid band of 20 mm. `inkReport` of the kit checks it.
- **Two columns switch**: the exported constant `TWO_COLUMNS_ON` in `kit/core/src/raster/type/columns.ts`.

## Requirements

### Requirement 1: Balanced columns

**User story:** As a reader of the Morning Paper, I want the story to read like a newspaper story in two even columns, so that the paper is short and has no ragged hole.

#### Acceptance criteria

1. WHEN the paper is 80 mm and the switch is on, THE story text of the Morning Paper SHALL be set in two columns of equal width, with the gutter between them.
2. WHEN the paper is 80 mm and the switch is on, THE body of a story receipt SHALL be set in two columns of equal width, with the gutter between them.
3. THE two columns of one page SHALL be placed at a balanced split, so that their heights differ by less than one line pitch plus one paragraph gap.
4. A column SHALL break only between two units. No line is cut and no word is cut across columns, except a word wider than a column, which is cut as it is cut in one column.
5. THE text SHALL read in order: every unit of the left column, then every unit of the right column, then the next page. The words and their order are the story's words and order.
6. THE text SHALL have no justification and no stretched spaces, so no line has a wide gap.
7. A heading (the label, the title, the author, the reading time, the section label of the paper, the running head) SHALL span the whole text width.

### Requirement 2: The Morning Paper

**User story:** As the Morning Paper's reader, I want the story to stay a short part of a paper under 35 cm.

#### Acceptance criteria

1. WHEN the paper is 80 mm and the switch is on, THE Morning Paper SHALL set its story in two columns as Requirement 1 says.
2. THE Morning Paper at 80 mm, everyday and Daily Haunt, SHALL be at most 35 cm long and SHALL keep every section it kept in one column.
3. WHEN the story has a character the serif cannot draw, THE paper SHALL set that story in one column, as it does now.

### Requirement 3: The story receipt

**User story:** As a reader of a long story at 80 mm, I want the pages to stay about 7 cm deep.

#### Acceptance criteria

1. THE story receipt at 80 mm SHALL break the column text into pages as it does now, each page holding two columns, and SHALL put the running head between pages.
2. A page SHALL be no taller than the one column page was, plus one line pitch.
3. THE story receipt SHALL keep the large first letter at the top of the left column on the first page.
4. THE story receipt SHALL keep every part below the image height of `MAX_BLOCK` (600 dots).

### Requirement 4: Legibility

**User story:** As a reader, I want narrow columns to stay easy to read.

#### Acceptance criteria

1. THE column width SHALL hold at least 28 average characters of the body face at the body size, measured on a fixed English sample line.
2. THE body face and size SHALL stay as they are (serif at 20 dots in the story receipt, 19 dots in the paper), so that the cap height stays at 12 dots or more.
3. IF a column width would hold fewer than 28 characters, THEN THE text SHALL be set in one column.

### Requirement 5: One column at 58 mm, and the off switch

**User story:** As the owner, I want a safe way to turn the change off.

#### Acceptance criteria

1. THE receipt and the paper at 58 mm (a print head narrower than 576 dots) SHALL set the text in one column, whatever the switch says.
2. WHEN `TWO_COLUMNS_ON` is false, THE receipt and the paper SHALL be dot for dot what they were before this spec, at both widths.
3. THE switch SHALL be one constant, read by both apps, and each setting function SHALL take the choice as an argument that defaults to the constant, so a test can try both.

### Requirement 6: Passing the limits

**User story:** As the owner, I want two columns on by default only if every limit holds.

#### Acceptance criteria

1. THE `TWO_COLUMNS_ON` constant SHALL be true only when, with two columns on, all of these hold: every receipt in the test set stays inside the ink limit with black dots only; the Morning Paper stays at most 35 cm at 80 mm and 58 mm, in the everyday skin and the Daily Haunt; Requirement 4 holds; and `pnpm test` passes.
2. IF a check fails, THEN `TWO_COLUMNS_ON` SHALL be false and the record `records/2026-12-03-two-columns.md` SHALL say which check failed.
3. THE record SHALL say whether two columns are on by default and why, and SHALL show the before and after pictures at 80 mm and 58 mm.

### Requirement 7: Nothing else changes

#### Acceptance criteria

1. THE text of a story and its label SHALL NOT change. A test SHALL check that the words set in two columns are the words set in one column.
2. THE pictures, the faces, the sizes and the section order SHALL NOT change.
3. THE golden images SHALL change only if the switch is on, and then only at 80 mm.

## Traceability

| Tony's request (NIGHT2-REQUEST.md, Job 8, and the task) | Requirement |
| --- | --- |
| Morning Paper in two columns at 80 mm | 1.1, 2.1 |
| Story text in two columns at 80 mm | 1.2, 3.1 |
| Paragraphs balanced as a whole, no wide gaps | 1.3, 1.6 |
| Break only between lines | 1.4 |
| A heading spans both columns | 1.7 |
| 58 mm stays one column | 5.1 |
| Keep one column if the limits fail, say why | 6.1, 6.2, 6.3 |
| Under 35 cm at both widths and skins | 2.2, 6.1 |
| Column holds about 28 characters or stays one column | 4.1, 4.3 |
| Never change story text | 7.1 |
| Off switch, work stays on the branch | 5.2, 5.3 |
| Before and after pictures at 80 and 58 mm | 6.3 |
