# Implementation Plan: Prove apps

## Overview

Code goes in `tools/prove/`. Tests come before the code they test. Every test task is required. Run `pnpm test` from the repo root at each checkpoint. Never weaken a test.

## Tasks

- [x] 1. Make the package
  - [x] 1.1 Write the server tests
    - File: `tools/prove/test/pages-server.unit.test.ts`: Property 2 with a small fake folder.
    - _Requirements: 1.3, 4.2_
  - [x] 1.2 Write the package, the server and the artifact builder
    - `tools/prove/package.json` (scripts `prove`), `tsconfig` entries, `src/pages-server.ts`, `src/build-artifact.ts`, `src/fakes.ts`
    - _Requirements: 1.1, 1.3, 7.2_

- [x] 2. Write the Prover
  - [x] 2.1 Write `tools/prove/test/prove.browser.test.ts` for Properties 1 to 7
    - _Requirements: 1.2, 2.1 to 2.5, 3.1 to 3.3, 4.1 to 4.3_

- [x] 3. Fix what the Prover finds
  - [x] 3.1 For each defect, a test that fails on the old code, then the fix
    - _Requirements: 5.1, 5.2, 5.3_

- [x] 4. Checkpoint: `pnpm test` passes.

- [ ] 5. Fix the visible Can wait items
  - [ ] 5.1 A test and a fix for each
    - _Requirements: 6.1_

- [ ] 6. Checkpoint: `pnpm test` passes.

- [ ] 7. Write `records/2026-12-02-prove-apps.md`
  - _Requirements: 6.2, 7.1_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["6"] },
    { "id": 7, "tasks": ["7"] }
  ]
}
```
