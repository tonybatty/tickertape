# Implementation Plan: README picture, app titles, merge marks, site icon and hello receipt

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Merge marks check `kit/core/test/judge-pack/merge-marks.test.ts`, then remove the marks from `records/2026-12-04-morning-1b.md`. _Requirement 5._
- [x] 2. Tests: README picture (`finish-readme.test.ts`), titles and icon links on the built pages (`tools/prove/test/titles-and-icons.browser.test.ts`), hello clearance (`site/test/hello-clearance.browser.test.ts`). _Requirements 1, 2, 6._
- [x] 3. Code: README, NOTICE, write-up, the two titles, the site icon. _Requirements 1, 2, 6.1._
- [x] 4. Checkpoint: run `pnpm test` from the repo root.
- [x] 5. Pictures in `records/images/morning-1c/docs/`, `## 1, 2, 5 and 6` in `records/2026-12-04-morning-1c.md`, recount spec folders.

## Task dependency graph

```json
{
  "1": [],
  "2": [],
  "3": ["1", "2"],
  "4": ["3"],
  "5": ["4"]
}
```
