# Requirements Document

## Introduction

Night 2, job 4, part 4b. The everyday Morning Paper looks like the front page of an old broadsheet, made small for a receipt. The Daily Haunt is the same paper in a haunted dress, like a Victorian penny dreadful. Both are drawn with the kit's type and engraving functions from part 4a (`kit/core/docs/type-and-engraving.md`). This spec does not touch the story receipt (part 4c), the pages (job 7) or any story text. The Haunt carries the same story as the everyday paper.

The paper is built in `apps/brief/src/receipt/`. The new drawing code is in `apps/brief/src/receipt/broadsheet/`.

## Glossary

- **Dot**: One pixel of the print head. Sizes are in dots.
- **Picture**: An `image` Part made by `pictureOf` from a Bitmap drawn at the dot width it prints at.
- **Name_Plate**: The paper's title in blackletter.
- **Ear**: A small framed box beside the Name_Plate.
- **Dateline**: The line with place, date and issue number between double rules.
- **Dress**: The look. Everyday or Haunt.
- **Ink_Limit**: `inkReport(bitmap).withinLimit`: at most 35 percent ink and no near-solid band of 20 mm.
- **Cut_Order**: The order the length budget removes sections: `onThisDay`, `moon`, `story`, `sudoku`.

## Requirements

### Requirement 1: The everyday front page

**User Story:** As Tony, I want the Morning Paper to look like a broadsheet front page, so that a receipt reads as a small newspaper.

#### Acceptance Criteria

1. THE SYSTEM SHALL draw the Name_Plate full width in the `blackletter` face, with an Ear each side on 80 mm paper. On 58 mm paper THE SYSTEM SHALL put the two Ears in a row above the Name_Plate.
2. THE SYSTEM SHALL put the weather in the left Ear (an engraving and the high and low) and the issue number and price in the right Ear. WHEN there is no weather, THE SYSTEM SHALL say so plainly in the left Ear.
3. THE SYSTEM SHALL print the Dateline with the place, the day, the date and the issue number, framed by double rules.
4. THE SYSTEM SHALL set the first news item as a large headline in the `headline` face, with the sentence in italic under it, and the other items as smaller headlines with an italic line, separated by thin rules.
5. THE SYSTEM SHALL set section labels in small capitals, centred between thin rules.
6. THE SYSTEM SHALL draw the weather and the sky as engravings made of lines: fog, rain, cloud or sun for the weather, and a sunrise, a night sky with the moon and a sunset for the sky. THE SYSTEM SHALL NOT use grey or dither.
7. THE SYSTEM SHALL end with the back page: the sudoku, with yesterday's answers drawn in the `headline-sturdy` face, then the to-do stubs.
8. THE SYSTEM SHALL print the imprint line at the foot of the front page with the QR code beside it. WHEN no site address is set, THE SYSTEM SHALL print the imprint line alone.
9. THE SYSTEM SHALL leave a margin of one character cell (12 dots) each side, so that no printed text touches the edge. Tear lines run across the whole sheet.

### Requirement 2: The Daily Haunt dress

**User Story:** As a visitor with the Daily Haunt on, I want the same paper to look haunted, so that it feels like a penny dreadful.

#### Acceptance Criteria

1. THE SYSTEM SHALL set the Name_Plate "The Daily Haunt" in `blackletter-heavy`, drawn as outlined letters filled with lines. WHEN the Name_Plate is over the Ink_Limit, THE SYSTEM SHALL make its lettering smaller until it passes.
2. THE SYSTEM SHALL put an engraved bat in one Ear and an engraved moon in the other.
3. THE SYSTEM SHALL draw thin rules as thick black mourning rules, and put a printer's ornament above each section label.
4. THE SYSTEM SHALL turn the weather into an omen engraving, the sunrise into a cockcrow engraving, and each to-do into a stub with a little coffin box and the words in the sturdy face.
5. THE SYSTEM SHALL set the note as an epitaph in a frame. The paper has no other quote.
6. THE SYSTEM SHALL draw a graveyard engraving in the moon section.
7. THE SYSTEM SHALL NOT change which story is chosen, or its text. The Haunt paper carries the same story as the everyday paper for the same day.

### Requirement 3: Printing limits

**User Story:** As Tony, I want every paper to print light and short, so that it is cheap and quick.

#### Acceptance Criteria

1. THE SYSTEM SHALL draw only black dots, with no grey, in every picture it makes.
2. THE SYSTEM SHALL keep every picture and the whole rendered paper inside the Ink_Limit, at 80 mm and 58 mm, everyday and Haunt.
3. THE SYSTEM SHALL keep the paper under 35 cm at 80 mm and 58 mm for the sample inputs, cutting sections in Cut_Order when it has to, and SHALL record exactly what was cut.
4. THE SYSTEM SHALL keep working at 384, 512 and 576 dots.
5. THE SYSTEM SHALL NOT change a story's text or label.

### Requirement 4: The words in the pictures stay readable by tools

**User Story:** As a visitor who uses a screen reader, I want the paper's words read to me, so that the pictures do not hide them.

#### Acceptance Criteria

1. THE SYSTEM SHALL give the paper result a `text` field with the words of the paper in page order, including the words set inside pictures.
2. THE SYSTEM SHALL give the screen printer's reader text from that field.
3. THE SYSTEM SHALL give the paper result a `qr` field holding the address drawn as a QR picture, or null.

## Roadmap answers traced

| Roadmap answer (Job 4 of the night 2 request) | Requirement |
| --- | --- |
| Name plate full width in blackletter, a box each side | 1.1, 1.2 |
| Date line framed by double rules | 1.3 |
| Large lead headline, italic line, smaller headlines with thin rules | 1.4 |
| Section labels in small capitals between thin rules | 1.5 |
| Weather and sky as engravings of lines, never grey | 1.6, 3.1 |
| To-do list and sudoku with yesterday's answers last | 1.7 |
| Imprint line beside the QR code | 1.8 |
| Margins | 1.9 |
| Haunt: heavier blackletter, bat and moon | 2.1, 2.2 |
| Haunt: thick rules, printer's ornament | 2.3 |
| Haunt: omens, cockcrow, coffins, epitaph | 2.4, 2.5 |
| Haunt: outline letters filled with lines, graveyard | 2.1, 2.6 |
| Name plate over the ink limit gets smaller | 2.1 |
| Fine serifs break up below 12 dots: sturdy face for yesterday's answers | 1.7 |
| Under 35 cm, record what was cut | 3.3 |
| Ink limit, 80 mm and 58 mm | 3.2, 3.4 |
