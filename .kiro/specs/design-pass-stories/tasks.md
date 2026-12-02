# Implementation Plan: Design pass, Story dispenser

## Overview

Changes go in `apps/stories/` only, plus this spec and `records/`. Tests come before code. Run `pnpm test` from the repo root at each checkpoint.

## Tasks

- [x] 1. The picture script
  - [x] 1.1 Write the tests
    - `apps/stories/test/design-shots.unit.test.ts`: **Property 1: Picture names follow the rule. Validates: Requirements 1.3**, at least 100 runs, tagged `// Feature: design-pass-stories, Property 1`
    - _Requirements: 1.3_
  - [x] 1.2 Write the script
    - `apps/stories/scripts/design-shots.ts` as the design says
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Round 1
  - [x] 2.1 Take the before pictures, open each, list what is wrong in the Record
    - _Requirements: 2.1_
  - [x] 2.2 Write the layout test `apps/stories/test/browser/layout.browser.test.ts` (**Property 2. Validates: Requirements 4.1, 4.2, 4.3, 3.3**), then fix what is wrong, then take the after pictures
    - _Requirements: 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [x] 3. Checkpoint: run `pnpm test`

- [x] 4. Round 2: before pictures, list, fix, after pictures
  - _Requirements: 2.1, 2.2, 2.3, 6.1_

- [x] 5. Round 3: before pictures, list, fix, after pictures
  - _Requirements: 2.1, 2.2, 2.3, 6.1_

- [x] 5b. Round 4: wider Machine on a laptop, Halloween page, waiting paper; before pictures, fix, after pictures
  - _Requirements: 2.1, 2.2, 2.3, 6.1_

- [x] 6. Checkpoint: run `pnpm test`

- [x] 7. Write the Record `records/2026-12-02-design-pass-stories.md`
  - Per round: what was wrong, what changed, picture names. The drop cap question for Tony. What is left for Tony
  - _Requirements: 2.3, 5.5, 6.2_

## Notes

- Every test task is required
- Never weaken a test. Never change kit code except for a bug, with a test

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["3"] },
    { "id": 5, "tasks": ["4"] },
    { "id": 6, "tasks": ["5"] },
    { "id": 7, "tasks": ["5b"] },
    { "id": 8, "tasks": ["6"] },
    { "id": 9, "tasks": ["7"] }
  ]
}
```
