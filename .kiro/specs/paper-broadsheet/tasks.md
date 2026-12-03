# Implementation Plan: Paper broadsheet

## Overview

Tests come before the code they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint.

## Tasks

- [x] 1. Pictures and sections
  - [x] 1.1 Write the tests
    - File: `apps/brief/test/receipt/broadsheet.unit.test.ts`: Properties 1 to 3, 5 to 8
    - _Requirements: 1.4 to 1.9, 2.1, 3.1 to 3.3_
  - [x] 1.2 Update the order and text checks that the new paper changes
    - Files: `apps/brief/test/receipt/build.property.test.ts`, `haunt.property.test.ts` and the tests that read `plainText`
    - _Requirements: 1.7, 1.8, 2.7, 4.1_
  - [x] 1.3 Write the code
    - Files: `apps/brief/src/receipt/broadsheet/*.ts`, `sections.ts`, `build.ts`, `todos.ts`, `types.ts`, `sudoku-image.ts`, `apps/brief/src/ui/Machine.ts`
    - _Requirements: 1.1 to 1.9, 2.1 to 2.7, 4.1 to 4.3_

- [x] 2. Checkpoint
  - Run `pnpm test`

- [x] 3. Pictures and record
  - Files: `apps/brief/scripts/paper-pictures.ts`, `records/images/night2/job4b/`, `records/2026-12-03-paper-broadsheet.md`, spec count in `docs/write-up-facts.md`
  - _Requirements: 3.3_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3"] },
    { "id": 2, "tasks": ["2"] },
    { "id": 3, "tasks": ["3"] }
  ]
}
```
