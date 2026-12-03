# Design Document

## Overview

`buildPaper` still builds one `group` per section, with the same priorities and variants, so the length budget and the Fits work as before. Inside the sections, the headings, headlines, weather, sky, imprint, note and (in the Haunt) to-dos are Pictures. The story text, the date line and "Yesterday's answer" label of the sudoku, and the plain stubs stay kit text.

Files:

- `apps/brief/src/receipt/broadsheet/type.ts`: wrap, set and stack bitmaps (`wrapLines`, `setBlock`, `setText`, `stack`, `row`, `rule`, `frame`, `printable`).
- `apps/brief/src/receipt/broadsheet/pictures.ts`: `dressFor`, `sectionLabel`, `headline`, `italicBlock`, `smallText`, `namePlate`, `weatherKind`, `weatherPicture`, `qrBitmap`.
- `apps/brief/src/receipt/broadsheet/compose.ts`: the sections as Parts: `masthead`, `news`, `onThisDay`, `weather`, `sky`, `moon`, `imprint`, `note`, `coffinStub`, `headlineOf`.
- `apps/brief/src/receipt/sections.ts`: calls them. Section order is now masthead, weather, news, onThisDay, sky, moon, story, storyStub, note, sudoku, todos.
- `apps/brief/src/receipt/build.ts`: builds with a content width of the paper less 12 dots, and moves every `textLine`, `image` and `qrCode` right one cell (`indentLeaves`). It collects the words of each Picture and returns `text` and `qr`.
- `apps/brief/src/receipt/sudoku-image.ts`: yesterday's answers use `headline-sturdy` at size 14.
- `apps/brief/scripts/paper-pictures.ts`: draws the four papers at both widths for the records.

## Decisions

- The kit's `paperWidth` is limited to 384, 512 and 576 dots, so a margin cannot come from a narrower paper. The pieces are built for a content width 24 dots narrower and every printing leaf has `indent: 1`.
- The QR code is drawn by the kit's own layout and renderer, then cropped, so it is the code the kit prints. If it cannot be drawn, the kit's `qrCode` Part is used.
- The feed has sentences, not headlines. `headlineOf` cuts a short headline before the first connecting word or comma, at most nine words. The sentence is the italic line.
- Snow has no engraving: it is drawn as cloud.
- The Haunt's epitaph dress goes on the note, because the paper has no quote.
- Text a face cannot draw (a note with an emoji) stays kit text instead of being dropped.

## Correctness Properties

### Property 1: Black dots only and inside the ink limit
For the sample inputs, every paper at 80 mm and 58 mm, everyday and Haunt, is inside the Ink_Limit and the Name_Plate is inside it at every width. _Validates: Requirements 2.1, 3.1, 3.2_

### Property 2: Short enough
Those papers are 35 cm or less with no overrun. _Validates: Requirement 3.3_

### Property 3: Margins
No ink is within 8 dots of either edge except on tear lines. _Validates: Requirement 1.9_

### Property 4: Same story
For any input, the Haunt and everyday papers have the same story text and the same Fit for it. _Validates: Requirement 2.7_

### Property 5: Back page order
The sudoku follows the imprint line and the to-dos follow the sudoku, the first to-do last. _Validates: Requirement 1.7_

### Property 6: QR beside the imprint
`qr` equals the address when one is set, and no stand-alone `qr` item is placed. _Validates: Requirement 1.8_

### Property 7: Name plate shrinks
A lower maximum size gives a smaller plate that still passes the ink limit. _Validates: Requirement 2.1_

### Property 8: Headlines and weather
`headlineOf` cuts a short headline, and `weatherKind` maps codes to fog, rain, cloud or sun. _Validates: Requirements 1.4, 1.6_

## Testing

`apps/brief/test/receipt/broadsheet.unit.test.ts` and the existing receipt tests. The order and QR tests changed with the new order and the picture QR; the text checks read `result.text`.
