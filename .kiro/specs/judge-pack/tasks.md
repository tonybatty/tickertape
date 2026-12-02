# Implementation Plan

- [ ] 1. Write the tests
  - [ ] 1.1 Add `kit/core/test/judge-pack/repo.ts` and `judge-pack.test.ts` with Properties 1 to 8
    - They fail until tasks 2 to 5
    - _Requirements: 1.3 to 1.8, 2.1 to 2.3, 3.1 to 3.4, 4.1, 4.2, 5.1, 5.3, 5.4_

- [ ] 2. Make the pictures and tidy the research
  - [ ] 2.1 Write `docs/images/hello.json`, run `pnpm receipt:preview`, copy the pictures from the goldens
    - _Requirements: 3.1, 3.2, 3.4_
  - [ ] 2.2 Remove `/Users/` paths and "the brief" from `docs/research/`
    - _Requirements: 4.1, 4.2, 4.3_

- [ ] 3. Write the README
  - [ ] 3.1 Rewrite `README.md`, then run each command in it once by hand
    - _Requirements: 1.1 to 1.9, 2.1 to 2.3_

- [ ] 4. Write the facts
  - [ ] 4.1 Write `docs/write-up-facts.md` from `records/`, git history and the night plan's Credits table
    - _Requirements: 5.1 to 5.5_

- [ ] 5. Checkpoint - Ensure all tests pass
  - Run `pnpm test`

- [ ] 6. Write the stage record
  - [ ] 6.1 Add `records/2026-12-02-judge-pack.md`
    - _Requirement: 6.1_

- [ ] 7. Final checkpoint
  - Merge `master` again if `prove/apps` has merged, run `pnpm test`, check `git status --short`, push `feature/judge-pack`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3.1", "4.1"] },
    { "id": 3, "tasks": ["5"] },
    { "id": 4, "tasks": ["6.1"] },
    { "id": 5, "tasks": ["7"] }
  ]
}
```
