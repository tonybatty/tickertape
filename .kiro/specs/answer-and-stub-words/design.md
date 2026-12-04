# Design: Answer and stub words

## Changes

- `apps/brief/src/receipt/sections.ts`: in `SECTION_ORDER`, `riddleAnswer` moves from last to just before `todos`. The tear line is the first part of the `todos` Section (`todosChildren`), so the answer lies above it. With no to-dos the `todos` Section is absent and the answer is last. `PRIORITY` and the cut link in `build.ts` are unchanged: `build.ts` builds `riddleAnswer` only when `riddle` is already built, which holds because `riddle` is earlier in the order.
- `apps/brief/src/receipt/words.ts`: `storyStubTitle` is "Fancy a story?". New `storyStubLine` is "Scan for the Story dispenser.". `storyStubCode` and `storyStubNote` are removed.
- `apps/brief/src/receipt/broadsheet/compose.ts`, `imprint()`: the second line is `WORDS.storyStubLine`.
- The doc comments of `riddleAnswer` (compose.ts, types.ts) say "end of the body, above the to-dos".

## Correctness properties

- Property 1: with to-dos set, the answer picture is above the first tear line and every stub, and is the last picture before them. Validates Requirements 1.1, 1.2.
- Property 2: with no to-dos, the answer is the last placed item. Validates Requirement 1.3.
- Property 3: with the riddle off, or cut by the budget, the answer text is absent. Validates Requirements 1.4, 1.5.
- Property 4: the paper text holds "Fancy a story?" and "Scan for the Story dispenser." and never "Another story?". Validates Requirements 2.1, 2.2.
- Property 5: the QR code is placed when `storiesAddress` is set. Validates Requirement 2.3.

## Checks and goldens updated

Listed in `tasks.md`.
