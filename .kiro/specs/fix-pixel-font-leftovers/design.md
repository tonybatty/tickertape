# Design: The pixel font still prints in the Morning Paper

## Cause

The story head, the story credit, the sudoku lines and the everyday to-do stubs were left as kit `textLine` and `stub` Parts when the broadsheet was drawn.

## Change

- `apps/brief/src/receipt/broadsheet/type.ts`: `capDots(face, size)`, the ink height of "H". `sturdyOr(size)` gives `headline` or, under `STURDY_BELOW_DOTS`, `headline-sturdy`.
- `apps/brief/src/receipt/broadsheet/compose.ts`:
  - `storyHead(env, head, credit)`: the title in `headline` (40 dots on wide paper, 32 on narrow), wrapped, never cut; the other head lines in `sturdyOr(18)`; the credit with `smallText` in italic. Each line whose face lacks a character is a kit `textLine`, as before.
  - `headLine(env, text, size)`: one centred line in `sturdyOr(size)`, used for the sudoku date and "Yesterday's answer".
  - `todoPicture(text, env)`: a stub of the serif at 36 dots, wrapped at the content width and centred, with 12 dots of paper above and below. It returns null when the serif lacks a character, and the caller then uses the kit stub as before.
- `apps/brief/src/receipt/sections.ts`: the story, sudoku and to-do sections use them. The to-dos pass `todoPicture` to `todosChildren` in the everyday paper (the Haunt keeps `coffinStub`).

## Correctness properties

**Property 1: No pixel font.** The sample paper (both editions, 80 and 58 mm) has no placed item of kind `text`. _Checks expected behaviour 1 to 3, 7._

**Property 2: To-do words kept.** For random to-dos the paper's words hold every to-do whole and in order, and each everyday to-do is a picture whose recorded words equal the to-do. A to-do with a character the serif lacks is kit text. _Checks expected behaviour 4, 5._

**Property 3: Limits kept.** The sample paper is under 35 cm and inside the ink limit at both widths and in both editions. _Checks expected behaviour 6._

## Choices

- Everyday to-dos in the serif (it keeps the case the visitor typed); the Haunt keeps its sturdy capitals in coffins.
- The credit line and "Yesterday's answer" are not named in the request; they are the last pixel lines in the same two sections, so they are set too.
