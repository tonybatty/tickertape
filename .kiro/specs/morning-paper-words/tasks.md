# Implementation Plan

- [x] 1. Tests first: change the card line expectations in `site/test/copy.unit.test.ts` and `site/test/built-page.test.ts`
  - _Requirements: Expected 3_
- [x] 2. Change the words in `apps/brief/index.html`, `README.md`, `docs/kiro-writeup.md` and `site/src/copy.ts`
  - _Requirements: Expected 1, 2, 3_
- [x] 3. Set the spec folder count to 80 in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`
  - _Requirements: Unchanged 1_
- [x] 4. Checkpoint: run `pnpm test`
- [x] 5. Write the record under "2. Morning Paper descriptions" in `records/2026-12-04-overnight.md`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3"] },
    { "id": 2, "tasks": ["4"] },
    { "id": 3, "tasks": ["5"] }
  ]
}
```
