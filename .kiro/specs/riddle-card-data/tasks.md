# Implementation Plan: Riddle and card data

## Overview

Tests come before the data they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint. The paper receipt code is not touched.

## Tasks

- [x] 1. Tests
  - File: `apps/brief/test/receipt/extras-data.unit.test.ts`: Properties 1 to 5
  - _Requirements: 1.1 to 1.4, 2.1 to 2.4_

- [x] 2. Data
  - [x] 2.1 Riddles: `apps/brief/src/receipt/extras/riddles.ts`
    - _Requirements: 1.1 to 1.6_
  - [x] 2.2 Cards: `apps/brief/src/receipt/extras/cards.ts`
    - _Requirements: 2.1 to 2.4_

- [x] 3. Reading file
  - File: `docs/riddles-and-cards.md`
  - _Requirements: 3.1, 3.2_

- [x] 4. Checkpoint
  - Run `pnpm test`

- [x] 5. Write the record
  - File: `records/2026-12-03-round-3-data.md`
  - _Requirements: 1.5, 4.1_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] }
  ]
}
```
