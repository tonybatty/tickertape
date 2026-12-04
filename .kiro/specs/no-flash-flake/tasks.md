# Implementation Plan

- [x] 1. Measure: record the walk, read each frame, and find the one frame about 4 percent brighter than both pages in every patch
  - _Requirements: Current 2_
- [x] 2. Add the three lines to the three page heads
  - _Requirements: Expected 1_
- [x] 3. Run `tools/prove/test/round7-cd.browser.test.ts` ten times in a row; all ten pass
  - _Requirements: Expected 1, 2_
- [x] 4. Checkpoint: run `pnpm test`
- [x] 5. Write the record under "1. The no-flash flake" in `records/2026-12-04-overnight.md`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] }
  ]
}
```
