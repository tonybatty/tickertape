# Tasks: 30 mm of feed before the cut

- [x] 1. Tests first
  - [x] 1.1 `kit/web/test/real-tail.ts` and the three `feed-30.unit.test.ts` files: the tail of every page on every printer path, and the last to-do stub of the longest Morning Paper.
    - _Requirements: 1.2, 2.1, 2.2, 2.3_
  - [x] 1.2 Update `kit/web/test/real-printer.margins.unit.test.ts` from 20 mm and 160 dots to 30 mm and 240 dots.
    - _Requirements: 1.1, 1.3_
- [x] 2. Code: `tailFeedMm` 30 in `kit/web/src/profile.ts` and `story-library/scripts/real-paper-shots.ts`.
  - _Requirements: 1.1_
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Record `records/2026-12-04-morning-1h.md`; recount spec folders in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`.
  - _Requirements: 1 to 3_
- [x] 5. Final checkpoint: run `pnpm test`, check `git status --short`, push `morning/feed-30`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] }
  ]
}
```
