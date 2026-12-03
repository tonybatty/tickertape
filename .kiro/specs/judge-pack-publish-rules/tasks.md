# Implementation Plan

- [x] 1. Tests first
  - [x] 1.1 Change `kit/core/test/judge-pack/writeup.test.ts`: Own_Sections must exist and not be empty, and the link, outside-source and style checks skip them; add the placeholder and sample prose tests
    - _Requirements: 1.1 to 1.4_
  - [x] 1.2 Change `kit/core/test/judge-pack/judge-pack.test.ts`: remove the per-item and release build tests of Not built yet
    - _Requirements: 2.1 to 2.3_
  - [x] 1.3 In the same file, drop the "no live link yet" assertion and keep the marker checks
    - _Requirements: 3.1 to 3.3_

- [x] 2. Files
  - [x] 2.1 Recount the spec folders in `docs/write-up-facts.md`
    - _Requirements: none. The facts file states the count and a test checks it_

- [x] 3. Checkpoint: run `pnpm test`

- [x] 4. Write the stage record under "Group 1" in `records/2026-12-03-finish-up.md`
  - _Requirement: none. The roadmap asks for a record at the end of every stage_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] }
  ]
}
```
