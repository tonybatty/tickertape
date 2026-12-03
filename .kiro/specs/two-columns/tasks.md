# Implementation Plan: Two columns

## Overview

Tests come before the code they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint. The default stays one column until task 6 says the limits pass.

## Tasks

- [ ] 1. The kit module
  - [ ] 1.1 Write the tests
    - File: `kit/core/test/raster/columns.test.ts`: Properties 1, 2, 3 and 8
    - _Requirements: 1.3, 1.4, 1.5, 3.2, 4.1, 4.3_
  - [ ] 1.2 Write the code
    - Files: `kit/core/src/raster/type/columns.ts`, `kit/core/src/raster/type/index.ts`
    - _Requirements: 1.3 to 1.6, 4.1, 5.3_

- [ ] 2. Checkpoint
  - Run `pnpm test`

- [ ] 3. The story receipt and the Morning Paper
  - [ ] 3.1 Write the tests
    - Files: `apps/stories/test/receipt.columns.test.ts`, `apps/brief/test/receipt/columns.test.ts`: Properties 4, 5, 6, 7 and 9
    - _Requirements: 1.1, 1.2, 1.5, 2.2, 3.1 to 3.4, 5.1, 5.2, 7.1_
  - [ ] 3.2 Write the code
    - Files: `apps/stories/src/receipt/supplement.ts`, `apps/stories/src/receipt/parts.ts`, `apps/brief/src/receipt/broadsheet/compose.ts`, `apps/brief/src/receipt/sections.ts`
    - _Requirements: 1.1 to 1.7, 2.1 to 2.3, 3.1 to 3.4, 5.1 to 5.3_

- [ ] 4. Checkpoint
  - Run `pnpm test`

- [ ] 5. Pictures and measures
  - Files: `apps/brief/scripts/paper-pictures.ts`, `apps/stories/scripts/supplement-shots.ts`, `records/images/night2/job8/`
  - Measure length, ink and column width in characters, with two columns on, at both widths and skins
  - _Requirements: 6.1, 6.3_

- [ ] 6. Decide the default
  - Set `TWO_COLUMNS_ON` to true only if every check of Requirement 6.1 passes; update the golden images only then
  - _Requirements: 5.2, 6.1, 6.2, 7.3_

- [ ] 7. Write the record
  - File: `records/2026-12-03-two-columns.md`, spec count in `docs/write-up-facts.md`
  - _Requirements: 6.2, 6.3_

- [ ] 8. Final checkpoint
  - Run `pnpm test`. Check that no file under `story-library/src/data/` changed

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["4"] },
    { "id": 6, "tasks": ["5"] },
    { "id": 7, "tasks": ["6"] },
    { "id": 8, "tasks": ["7"] },
    { "id": 9, "tasks": ["8"] }
  ]
}
```
