# Implementation Plan: Story supplement

## Overview

Tests first, then the module, then the receipt, then the pictures and the record. Every test task is required. Run `pnpm test` from the repo root at each checkpoint.

## Tasks

- [ ] 1. The setting module
  - [ ] 1.1 Write the tests
    - File: `apps/stories/test/supplement.unit.test.ts`: Properties 1, 3, 5, 6, 7, 8, 9, 10
    - _Requirements: 1.1 to 1.3, 3.2 to 3.6, 4.2, 4.4 to 4.7, 5.1 to 5.4, 6.1 to 6.4, 7.1, 8.1, 8.3_
  - [ ] 1.2 Write the code
    - File: `apps/stories/src/receipt/supplement.ts`
    - _Requirements: 1.1 to 7.1_

- [ ] 2. The receipt
  - [ ] 2.1 Update the tests that read the old parts
    - Files: `apps/stories/test/receipt.parts.property.test.ts`, `receipt.picture.unit.test.ts`, `receipt.words.property.test.ts`, `receipt.golden.test.ts`: read the new parts and the set lines. Properties 2 and 4. No check is removed, each is moved to the new place the words and the pieces are in
    - _Requirements: 2.1, 2.3, 2.4, 4.2, 7.2, 8.4, 8.5_
  - [ ] 2.2 Write the code
    - Files: `apps/stories/src/receipt/parts.ts` (calls the module, replaces `pictureParts`), `docs/write-up-facts.md` (spec count)
    - _Requirements: 2.1 to 2.4, 7.2_
  - [ ] 2.3 Write the golden images
    - Run once with `UPDATE_GOLDEN=1` for `apps/stories/test/golden/story-58mm.png` and `story-80mm.png`, and look at them
    - _Requirements: 8.3_

- [ ] 3. Checkpoint
  - Run `pnpm test`

- [ ] 4. The pictures for the record
  - File: `apps/stories/scripts/supplement-shots.ts`. Commit the before and after pictures in `records/images/night2/job4c/`, at 58 mm and 80 mm, for a story with a picture and a story without
  - _Requirements: 2.1, 2.3, 6.1, 6.4_

- [ ] 5. Write the record
  - File: `records/2026-12-03-story-supplement.md`: choices, limits, what was not checked
  - _Requirements: 8.2_

- [ ] 6. Final checkpoint
  - Run `pnpm test`. Check that no file under `story-library/src/data/stories/` changed, and that `git status --short` lists only the files of this spec

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["2.3"] },
    { "id": 5, "tasks": ["3"] },
    { "id": 6, "tasks": ["4"] },
    { "id": 7, "tasks": ["5"] },
    { "id": 8, "tasks": ["6"] }
  ]
}
```
