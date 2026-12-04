# Implementation Plan: Answer and stub words

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Update the checks that pin the old words or the answer's position. _Requirements 1 and 2._
  - `apps/brief/test/receipt/paper-choices.test.ts`: answer above the to-dos, last with none; new QR words test.
  - `apps/brief/test/receipt/paper-calm.test.ts`: the 45 cm check reads the answer above the to-dos. The to-do stub check (16 dots clear above each tear line) now also covers the answer's foot.
  - `apps/brief/test/receipt/extras.property.test.ts`: answer above the to-dos, last with none.
  - `apps/brief/test/receipt/build.property.test.ts`, `budget-build.property.test.ts`, `fits.property.test.ts`, `pixel-font.unit.test.ts`: "Another story?" is "Fancy a story?".
  - There are no golden files for the paper.
- [x] 2. `sections.ts` order, `words.ts`, `compose.ts` (`imprint`, `riddleAnswer` with a 16 dot clear foot above the tear line), `types.ts` comment. _Requirements 1 and 2._
- [x] 3. Checkpoint: run `pnpm test` from the repo root.
- [x] 4. Pictures in `records/images/morning-1b/paper/`, `## 3 and 4. Riddle answer above the to-dos, Fancy a story` in `records/2026-12-04-morning-1b.md`, recount spec folders.

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"]
}
```
