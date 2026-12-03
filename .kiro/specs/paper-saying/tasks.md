# Implementation Plan: Saying of the day

## Overview

Tests come before the code. Every test task is required. Run `pnpm test` from the repo root at each checkpoint.

## Tasks

- [x] 1. Tests
  - Files: `apps/brief/test/receipt/sayings.property.test.ts`, and the older section tests that list the new ids
  - _Requirements: 1.1 to 1.3, 2.1 to 2.3, 3.1, 3.2_

- [x] 2. Data and reading file
  - Files: `apps/brief/src/receipt/extras/sayings.ts`, `docs/sayings.md`
  - _Requirements: 1.1 to 1.4_

- [x] 3. Section
  - Files: `apps/brief/src/receipt/extras/picks.ts`, `apps/brief/src/receipt/broadsheet/compose.ts`, `apps/brief/src/receipt/sections.ts`, `apps/brief/src/receipt/types.ts`, `apps/brief/src/receipt/words.ts`, `apps/brief/src/ui/text.ts`
  - _Requirements: 2.1 to 2.4, 3.1_

- [x] 4. Checkpoint
  - Run `pnpm test`

- [x] 5. Pictures and record
  - Files: `records/images/round3/extras/`, `records/2026-12-03-round-3-extras.md`
  - _Requirements: 3.2_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] }
  ]
}
```
