# Design: Yesterday's riddle answer reads as the answer to today's riddle

## Cause

`riddle()` printed only yesterday's answer, under today's riddle. Nothing said which riddle it answered.

## Change

- `apps/brief/src/receipt/words.ts`: `WORDS.yesterdayRiddle` is "Yesterday's riddle", a fixed section label.
- `apps/brief/src/receipt/broadsheet/compose.ts`: `copiedText` takes an optional size and line height. `riddle()` prints label, today's text, gap, credit, gap, thin rule (`thinRule`), gap, `headLine(yesterdayRiddle, 16)`, yesterday's text and answer at `YESTERDAY_SIZE` 17 and `YESTERDAY_LINE` 21, all with `RULE_PAD` gaps.
- The credit moves up under today's riddle, because it names today's book.

## Correctness properties

**Property 1: Both riddles are copied.** For any date and both editions, the text holds today's riddle, yesterday's riddle and yesterday's answer word for word, and the label "Yesterday's riddle". _Checks expected behaviour 1, 2._

**Property 2: The small type is legible.** `capDots("serif", 17)` is at least 12. _Checks expected behaviour 3._

**Property 3: The default length keeps everything.** At 45 cm and 80 mm, on a normal day, no section is cut in either edition. _Checks expected behaviour 6._

**Property 4: Cut order holds.** The existing cut-order tests pass unchanged. _Checks expected behaviour 5._

## Choices

- Serif size 17 is the smallest serif size with 12 dot capitals (size 16 gives 11).
- The label uses the sturdy headline face at 16, as the sudoku label does.
