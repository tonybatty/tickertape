# Implementation Plan

- [x] 1. Tests first: the opening sentence, the days of the work, the head and tail claim in `kit/core/test/judge-pack/`
  - _Requirements: Expected 1, 7_
- [x] 2. Retake the pictures with `site/scripts/readme-shots.ts readme` and view each
  - _Requirements: Expected 6_
- [x] 3. Write the new text in `README.md`, `docs/kiro-writeup.md` and `docs/write-up-facts.md`
  - _Requirements: Expected 1, 3, 4, 5, Unchanged 1, 2_
- [x] 4. Run `pnpm facts:snapshot` and set the counts
  - _Requirements: Expected 2_
- [x] 5. Checkpoint: run `pnpm test`, `pnpm release:check` and the publish workflow's check and build steps locally
- [x] 6. Write the record under "3. Round 7 group I: docs refresh" in `records/2026-12-04-overnight.md`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2"] },
    { "id": 1, "tasks": ["3"] },
    { "id": 2, "tasks": ["4"] },
    { "id": 3, "tasks": ["5"] },
    { "id": 4, "tasks": ["6"] }
  ]
}
```
