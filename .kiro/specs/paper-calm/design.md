# Design: Paper calm

## Spacing module

`apps/brief/src/receipt/broadsheet/rhythm.ts` exports `U` (8), `RULE_PAD` (1 U), `SECTION_GAP` (2 U), `STUB_PAD` (3 U), `STUB_CLEAR` (2 U), `CREDIT_SIZE` and `CREDIT_LINE`. `sectionLabel` in `pictures.ts` draws SECTION_GAP, one rule, RULE_PAD, the title, RULE_PAD (and the Haunt's ornament). Compositions in `compose.ts` use the same constants for the masthead, news, On this day, weather, sky, moon, imprint and the extras. `gap(env, h)` makes a blank picture with no words.

## Test hook

`buildPaper` returns `art`: the rows of pictures with no words (engravings, blank gaps, the sudoku grids). The spacing test skips rule-like rows inside them, so a ground line in the graveyard or a grid line is not read as a Rule.

## Other changes

- Stubs: `todoPicture` and `coffinStub` use `STUB_SIZE` 44 and `STUB_PAD`. The Haunt coffin is 36 by 60.
- Sudoku: `drawGrid` in `sudoku-image.ts` sets digits with `typeBitmap("headline-sturdy")` at `digitSize(cell)`. `digits.ts` has no user and is deleted.
- Cut order: `PRIORITY.onThisDay` is 1 and `CUT_ORDER` starts with `onThisDay`.
- Default length: `DEFAULT_BUDGET_CM` is 45.
- `moonLines` drops its second line. `skyLines` adds the worked-out line for the everyday Sky only.
- Story receipt: `apps/stories/src/receipt/parts.ts` indents the credit to the middle. Goldens redrawn.

## Correctness properties

- Property 1: Clear paper round every Rule. Every Rule of both editions at both widths has at least RULE_PAD blank dots above and below. Checks requirements 1 and 2.
- Property 2: Stubs have room. Each tear line has at least STUB_CLEAR blank dots to the words on both sides, in both editions at both widths. Checks requirement 6.
- Property 3: Credits stay, worked-out lines go. The weather and news credits are in the text; the Haunt text has no "Worked out on this device". Checks requirements 4 and 5.
- Property 4: 45 cm keeps everything. At 80 mm, 45 cm, nothing is left out for length or shortened, in both editions. Checks requirement 9.
- Property 5: On this day goes first. It has the lowest priority and leads `CUT_ORDER`; whenever a length cut happens, it is among the cut sections. Checks requirement 10.
- Property 6: Default and choices. Default 45, 35 in the choices, a saved 35 is read. Checks requirement 8.
- Property 7: 35 cm and ink. At 35 cm the paper is within 35 cm and the ink limit, both editions and widths. Checks requirements 11 and 12.
- Property 8: Sudoku digits are the sturdy face and clear of the lines (`sudoku-image.property.test.ts`). Checks requirement 7.
