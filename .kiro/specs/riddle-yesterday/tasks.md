# Implementation Plan: Yesterday's riddle answer reads as the answer to today's riddle

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/riddle-yesterday.test.ts` and update the riddle test in `apps/brief/test/receipt/extras.property.test.ts`. _Requirements 1 to 3, 6._
- [x] 2. Add `WORDS.yesterdayRiddle` and change `riddle()` in `compose.ts`. _Requirements 1 to 5._
- [x] 3. Checkpoint: run `pnpm test` from the repo root.
- [x] 4. Take before and after pictures into `records/images/round5/a/` and write `## Group A` in `records/2026-12-03-round-5.md`. Recount spec folders in `docs/write-up-facts.md` and `README.md`.

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"]
}
```
