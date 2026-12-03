# Implementation Plan: The Daily Haunt cuts its tarot card first

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/haunt-card.property.test.ts` (Property 1). _Requirements 1 to 4._
- [x] 2. Add `HAUNT_PRIORITY` to `sections.ts` and use it in `build.ts`. _Requirements 1 to 3._
- [x] 3. Checkpoint: run `pnpm test` from the repo root.
- [x] 4. Write the Group 1 section of `records/2026-12-03-polish.md` with the before and after pictures in `records/images/polish/g1/`. _Requirements 3._

## Task Dependency Graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"]
}
```
