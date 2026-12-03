# Bugfix Requirements: Yesterday's riddle answer reads as the answer to today's riddle

## Introduction

A reader of the Morning Paper or the Daily Haunt sees today's riddle with "Yesterday's answer" directly under it. The answer belongs to a different riddle, so the reader takes it as the wrong answer to the riddle above it.

## Current behaviour

- `riddle()` in `apps/brief/src/receipt/broadsheet/compose.ts` prints today's riddle, then the label "Yesterday's answer", then yesterday's answer, then the book credit.
- Yesterday's question is never printed, so the answer has nothing to belong to.

## Expected behaviour

1. WHEN the riddle section prints, THE paper SHALL print today's riddle, then its book credit, then a thin rule, then the label "Yesterday's riddle", then yesterday's riddle question in small type, then yesterday's answer in the same small type under it.
2. THE text of both riddles and the answer SHALL be copied word for word from `riddles.ts`. No riddle text is written by the project.
3. THE small type SHALL be the serif face at size 17, whose capitals are 12 dots tall, so the 12 dot cap-height rule holds. The label uses the sturdy headline face as other labels do.
4. THE spacing SHALL follow `rhythm.ts`: at least `RULE_PAD` blank dots above and below the thin rule.
5. THE riddle section SHALL still be cut before "On this day", in the same cut order, and keep the 80 mm and 58 mm editions, the ink limit and black dots only.
6. WHEN the paper is 45 cm long (the default) at 80 mm, both editions SHALL still fit every section on a normal day, card and riddle included.

## Unchanged behaviour

- The sudoku keeps its own "Yesterday's answer" label and picture.
- `CUT_ORDER`, `PRIORITY`, `HAUNT_PRIORITY`, the fit reasons and the section order.
- Today's riddle text and the book credit words.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 2 | `apps/brief/test/receipt/riddle-yesterday.test.ts`, `apps/brief/test/receipt/extras.property.test.ts` |
| 3 | `apps/brief/test/receipt/riddle-yesterday.test.ts` |
| 4 | `apps/brief/test/receipt/paper-calm.test.ts` |
| 5 | `apps/brief/test/receipt/extras.property.test.ts`, `apps/brief/test/receipt/sayings.property.test.ts`, `apps/brief/test/receipt/paper-calm.test.ts` |
| 6 | `apps/brief/test/receipt/riddle-yesterday.test.ts` |
