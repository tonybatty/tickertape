# Implementation Plan: Design pass, Morning Paper

## Overview

Files: `apps/brief/scripts/design-shots.ts`, `apps/brief/test/e2e/layout.e2e.test.ts`, styles and views in `apps/brief/src/ui/`, pictures in `records/design-pass/paper/`, record in `records/2026-12-02-design-pass-paper.md`. Every test task is required. Run `pnpm test` from the repo root at each checkpoint.

## Tasks

- [x] 1. The Shots script
  - [x] 1.1 Write `apps/brief/scripts/design-shots.ts` and take the round 1 "before" Shots
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Round 1
  - [x] 2.1 Write the browser test `apps/brief/test/e2e/layout.e2e.test.ts` (Properties 1 to 3). It fails on the round 1 "before" build
    - _Requirements: 3.1, 3.2, 3.3, 3.6_
  - [x] 2.2 Look at the Shots, list what is wrong, fix it in `apps/brief/`, take the "after" Shots, make the test pass
    - _Requirements: 3.1 to 3.9, 4.1, 5.1 to 5.4_

- [x] 3. Checkpoint: `pnpm test`

- [x] 4. Round 2: "before" Shots, look, fix, "after" Shots
  - _Requirements: 2.1, 3.1 to 3.9, 4.1_

- [x] 5. Round 3: "before" Shots, look, fix, "after" Shots
  - _Requirements: 2.1, 3.1 to 3.9, 4.1_

- [x] 6. Checkpoint: `pnpm test`

- [x] 6a. Round 4: Haunt look Shots, printed Shots that wait for the slip, the sliver above Print, Property names
  - _Requirements: 1.1 to 1.4, 2.1, 3.1 to 3.9, 4.1_

- [x] 7. Write `records/2026-12-02-design-pass-paper.md`
  - _Requirements: 2.2_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5"] },
    { "id": 6, "tasks": ["6"] },
    { "id": 7, "tasks": ["6a"] },
    { "id": 8, "tasks": ["7"] }
  ]
}
```
