# Implementation Plan: Paper calm

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/paper-calm.test.ts` and update the sudoku image test. Requirements 1 to 11.
- [x] 2. Add `rhythm.ts` and use it in `pictures.ts`, `compose.ts` and `sections.ts`. Requirements 1, 2, 3, 5, 6.
- [x] 3. Drop the worked-out lines from the Dark Hours and the Moon (`sun.ts`, `moon.ts`). Requirement 4.
- [x] 4. Set the sudoku digits in the sturdy face and delete `digits.ts`. Requirement 7.
- [x] 5. Set the default to 45 cm and On this day to the lowest priority; move the tests that pinned the old values. Requirements 8 to 11.
- [x] 6. Design pass over both editions and the story receipt; redraw the story goldens. Requirements 12, 13.
- [x] 7. Checkpoint: run `pnpm test` from the repo root.
- [x] 8. Write the Group 2 section of `records/2026-12-03-finish-up.md` and recount the spec folders in `docs/write-up-facts.md`.

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["1"],
  "4": ["1"],
  "5": ["1"],
  "6": ["2", "3", "4", "5"],
  "7": ["6"],
  "8": ["7"]
}
```
