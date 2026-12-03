# Implementation Plan: Layout polish

Tests come before the code they test. Every test task is required. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Tests first
  - [x] 1.1 `apps/brief/test/receipt/news-sizes.unit.test.ts`: headline cap heights against the name plate, two lines, lead largest, 35 cm and ink limit (Properties 1 to 3).
    - _Requirements: 1.1 to 1.4_
  - [x] 1.2 `apps/brief/test/e2e/polish-layout.e2e.test.ts`: the Haunt background at four sizes, the switch (Properties 4, 7).
    - _Requirements: 2.1 to 2.3, 5.1 to 5.5, 6.1_
  - [x] 1.3 `apps/stories/test/browser/polish-layout.browser.test.ts`: the scene, the Slot, sizes 1920, 1366 and 390 (Properties 5, 6).
    - _Requirements: 3.1 to 3.4, 4.1, 4.2, 6.1_
- [x] 2. Code: news sizes, Haunt background, switch, dispenser scene, Slot.
  - _Requirements: 1 to 5_
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Pictures, the record section, the spec count
  - [x] 4.1 Before and after pictures in `records/images/polish/g3/`, a Group 3 section in `records/2026-12-03-polish.md`, the spec count in `docs/write-up-facts.md`.
    - _Requirements: 1 to 5_
- [x] 5. Final checkpoint: run `pnpm test`, check `git status --short`, push `polish/g3`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["5"] }
  ]
}
```
