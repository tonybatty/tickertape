# Bugfix Requirements: The pixel font still prints in the Morning Paper

## Introduction

Night 2 set the Morning Paper in the new faces (blackletter, headline, sturdy headline, old style serif). Some lines were left as kit text, which prints in the 12 by 24 dot pixel font: they look like a different, older receipt.

## Current behaviour

In `apps/brief/src/receipt/sections.ts` and `todos.ts`, these are kit `textLine` or `stub` Parts, so they print in the pixel font:

- The story section: the title, the "by" line and the "translated by" line, and the credit line ("From an edition of 1867. Public domain.").
- The sudoku section: the date line ("Tuesday 1 December 2026") and the line "Yesterday's answer".
- The to-do stubs in the everyday paper (the kit's big stub). The Daily Haunt's coffin stubs already use the sturdy face.

## Expected behaviour

1. The story title is set in the headline face; the "by" and "translated by" lines in a headline face, the sturdy one when their cap height is under 12 dots (`STURDY_BELOW_DOTS`).
2. The story credit line is set in the serif italic.
3. The sudoku date line is set in a headline face, the sturdy one under 12 dots cap height. "Yesterday's answer" is set the same way.
4. Each everyday to-do is a picture stub set in the serif, large, centred, with every word kept: no word is cut or dropped, and no ellipsis is added.
5. A line with a character the face cannot draw stays kit text, as before, so no word is changed.
6. The paper stays inside the ink limit and under 35 cm at 80 mm and 58 mm, in both editions, with the sample day.
7. No pixel-font text row is left in the sample paper at either width or edition.

## Unchanged behaviour

- The words of the paper (`PaperResult.text`) and their order.
- The tear lines between stubs and the Cut_Order.
- The Daily Haunt's coffin stubs.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 to 3, 7 | `apps/brief/test/receipt/pixel-font.unit.test.ts` (no text rows) |
| 4, 5 | `apps/brief/test/receipt/pixel-font.unit.test.ts` (to-dos), `apps/brief/test/receipt/todos.property.test.ts` |
| 6 | `apps/brief/test/receipt/broadsheet.unit.test.ts`, `apps/brief/test/receipt/pixel-font.unit.test.ts` |
