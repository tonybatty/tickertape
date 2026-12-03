# Implementation Plan: Receipt type and engraving

## Overview

Fonts and the type module first, then the engravings, then the docs and the record. Tests come before the code they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint. The network is used only by task 1.3, to download the fonts.

## Tasks

- [x] 1. Fonts and outlines
  - [x] 1.1 Write the tests
    - File: `kit/core/test/raster/type.test.ts`: Properties 2 and 3
    - _Requirements: 1.2, 1.5_
  - [x] 1.2 Write the outline script
    - File: `kit/core/scripts/generate-outlines.ts`, devDependency `opentype.js` in `kit/core/package.json`
    - _Requirements: 1.1, 1.2_
  - [x] 1.3 Download the fonts and run the script
    - Files: `kit/core/src/raster/type/fonts/*/` (font and `OFL.txt` each), `kit/core/src/raster/type/outlines.generated.ts`, `NOTICE`
    - _Requirements: 1.1, 1.2, 1.7_

- [x] 2. The type module
  - [x] 2.1 Write the tests
    - File: `kit/core/test/raster/type.test.ts`: Properties 1, 4, 5, 6, 7
    - _Requirements: 1.3, 1.4, 1.6, 2.2 to 2.5_
  - [x] 2.2 Write the code
    - Files: `kit/core/src/raster/type/fill.ts`, `typeface.ts`, `index.ts`; export line in `kit/core/src/raster/index.ts`
    - _Requirements: 2.1 to 2.5_

- [x] 3. The engravings
  - [x] 3.1 Write the tests
    - File: `kit/core/test/engraving/engraving.test.ts`: Properties 8, 9, 10, 11, 12, 13
    - _Requirements: 3.2 to 3.4, 4.1 to 4.4, 5.1 to 5.4, 6.1, 6.2_
  - [x] 3.2 Write the code
    - Files: `kit/core/src/engraving/canvas.ts`, `weather.ts`, `haunt.ts`, `lettering.ts`, `ink.ts`, `picture.ts`, `index.ts`; export line in `kit/core/src/index.ts`
    - _Requirements: 3.1 to 3.5, 4.1 to 4.4, 5.1 to 5.4, 6.1, 6.2_

- [x] 4. Checkpoint
  - Run `pnpm test`

- [x] 5. Docs and record
  - File: `kit/core/docs/type-and-engraving.md`, `records/2026-12-03-type-and-engraving.md`, and the spec count and tag count in `docs/write-up-facts.md`
  - _Requirements: 7.3_

- [x] 6. Final checkpoint
  - Run `pnpm test` (Property 14). Check that `git status --short` lists only the files above

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3"] },
    { "id": 2, "tasks": ["2.1", "3.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["4"] },
    { "id": 6, "tasks": ["5"] },
    { "id": 7, "tasks": ["6"] }
  ]
}
