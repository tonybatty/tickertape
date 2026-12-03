# Implementation Plan: The Story dispenser in the machine look

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Rewrite the tests that pinned the old design (see the table in `requirements.md`), and add the panel, header, look and waiting checks. _Requirements 1 to 16._
- [x] 2. Page: `index.html`, `vite/plugin.ts` placeholders, `src/app.ts`, `src/ui/dock.ts`, remove `src/ui/cover.ts`, notices. _Requirements 1 to 6, 8, 9, 11, 12._
- [x] 3. Style: `src/style.css`, `src/theme.ts`. _Requirements 2 to 4, 7 to 11, 13 to 16._
- [x] 4. Checkpoint: run `pnpm test`.
- [x] 5. Pictures into `records/images/round6/stories/`. _Requirements 1 to 13._
- [x] 6. Write `## Part 4 Story dispenser` in `records/2026-12-03-round-6.md`, recount spec folders. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"],
  "5": ["4"],
  "6": ["5"]
}
```
