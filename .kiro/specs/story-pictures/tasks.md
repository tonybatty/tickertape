# Implementation Plan: Story pictures

## Overview

Data and check first, then the plate maker and script, then the receipt and the page, then the record. Tests come before the code they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint. The network is used only by task 3.3.

## Tasks

- [x] 1. The picture records and the rule
  - [x] 1.1 Write the tests
    - File: `story-library/test/pictures.unit.test.ts`: Properties 1, 2, 3, and the checks that the 19 records exist, pass, and have captions of at most 32 characters that the body font can print
    - _Requirements: 1.1, 1.4, 2.1 to 2.8_
  - [x] 1.2 Write the code
    - Files: `story-library/src/pictures.ts`, `story-library/src/data/pictures.ts`; `story-library/scripts/check.ts` lists pictures that failed
    - _Requirements: 1.1 to 1.4, 2.1 to 2.8_

- [x] 2. The plate maker
  - [x] 2.1 Write the tests
    - File: `story-library/test/pictures.unit.test.ts`: Property 10, and that a black picture is lightened and a pale one is not
    - _Requirements: 3.6, 4.1, 4.3, 4.4, 4.5_
  - [x] 2.2 Write the code
    - File: `story-library/src/picture-plate.ts`
    - _Requirements: 4.1 to 4.5_

- [x] 3. The script and the plates
  - [x] 3.1 Write the test
    - File: `story-library/test/pictures.unit.test.ts`: Property 4 over the committed plate files
    - _Requirements: 4.1, 4.2, 4.4, 4.6, 4.7_
  - [x] 3.2 Write the script
    - Files: `story-library/scripts/pictures.ts`, the `stories:pictures` line in `package.json`, devDependencies `jpeg-js` and `fast-png` in `story-library/package.json`
    - _Requirements: 3.1 to 3.6_
  - [x] 3.3 Run it
    - Run `pnpm stories:pictures`. Commit `story-library/pictures/`. Do not commit `story-library/.cache/`
    - _Requirements: 3.2, 4.6, 4.7_

- [x] 4. Checkpoint
  - Run `pnpm test`

- [x] 5. The story receipt, the build and the page
  - [x] 5.1 Write the tests
    - File: `apps/stories/test/receipt.picture.unit.test.ts`: Properties 5, 6, 7, 8, 9, and that no story word, title or byline changes
    - _Requirements: 5.1 to 5.6, 6.1 to 6.3, 7.1_
  - [x] 5.2 Write the code
    - Files: `story-library/scripts/picture-assets.ts`, `apps/stories/vite/stories-module.ts`, `apps/stories/vite/plugin.ts`, `apps/stories/src/story.ts`, `apps/stories/src/receipt/parts.ts`, `apps/stories/src/receipt/index.ts`, `apps/stories/src/ui/cover.ts`, `apps/stories/src/app.ts`, `apps/stories/src/style.css`
    - _Requirements: 5.1 to 5.6, 6.1 to 6.6, 7.1 to 7.3_
  - [x] 5.3 Make the pictures for the record
    - File: `apps/stories/scripts/picture-shots.ts`. Commit the six pictures in `records/images/night2/job5/`
    - _Requirements: 8.4_

- [x] 6. Write the record
  - File: `records/2026-12-03-story-pictures.md`: pictures that failed, pictures that were lightened, choices, what was not checked
  - _Requirements: 8.4_

- [x] 7. Final checkpoint
  - Run `pnpm test`. Check that no file under `story-library/src/data/stories/` changed and `git status --short` lists no cache

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1", "3.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3.2"] },
    { "id": 3, "tasks": ["3.3"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["5.2"] },
    { "id": 7, "tasks": ["5.3"] },
    { "id": 8, "tasks": ["6"] },
    { "id": 9, "tasks": ["7"] }
  ]
}
```
