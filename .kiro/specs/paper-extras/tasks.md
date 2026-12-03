# Implementation Plan: Paper extras

## Overview

Tests come before the code they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint.

## Tasks

- [x] 1. Tests
  - File: `apps/brief/test/receipt/extras.property.test.ts`: Properties 1 to 6
  - Adapt `budget-build.property.test.ts` and `fits.property.test.ts` for the two new ids
  - _Requirements: 1.1 to 1.5, 2.1 to 2.3, 3.1 to 3.3_

- [x] 2. Code
  - Files: `apps/brief/src/receipt/extras/picks.ts`, `apps/brief/src/receipt/broadsheet/compose.ts`, `apps/brief/src/receipt/sections.ts`, `apps/brief/src/receipt/types.ts`, `apps/brief/src/receipt/words.ts`, `apps/brief/src/ui/text.ts`
  - _Requirements: 1.1 to 1.5, 2.1 to 2.3, 3.1, 3.3, 3.4_

- [x] 3. Checkpoint
  - Run `pnpm test`

- [x] 4. Pictures
  - Files: `records/images/round3/extras/` (before and after, 80 and 58 mm, both editions), from `apps/brief/scripts/paper-pictures.ts`
  - _Requirements: 3.2, 3.3_

- [x] 5. Write the record
  - File: `records/2026-12-03-round-3-extras.md`; spec count in `docs/write-up-facts.md`
  - _Requirements: 3.2_

- [x] 6. Final checkpoint
  - Run `pnpm test`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] }
  ]
}
```
