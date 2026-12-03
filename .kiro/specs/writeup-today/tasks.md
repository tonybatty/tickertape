# Implementation Plan

- [x] 1. Tests first
  - [x] 1.1 In `kit/core/test/judge-pack/writeup.test.ts`, change the section order and add the table, tools and rounds tests
    - _Requirements: 1.1 to 1.4, 2.1, 2.2, 3.1, 3.2, 3.3, 5.3_
  - [x] 1.2 In `kit/core/test/judge-pack/history.ts` and `judge-pack.test.ts`, take four days in the opening paragraph, add the Plan_Facts heading and test, and check the README counts
    - _Requirements: 4.1 to 4.4, 5.1, 5.2_

- [x] 2. Files
  - [x] 2.1 Rewrite `docs/kiro-writeup.md` with the summary, the table, the tools and the rounds
    - _Requirements: 1.1 to 1.4, 2.1, 2.2, 3.1 to 3.3_
  - [x] 2.2 Update `docs/write-up-facts.md`: the counts, and the Plan_Facts under their own heading
    - _Requirements: 4.1, 4.2, 5.1, 5.2_
  - [x] 2.3 Make `docs/write-up-facts.git.json` again with `computeSnapshot`, and add the counts to `README.md`
    - _Requirements: 4.3, 4.4_

- [x] 3. Checkpoint: run `pnpm test`

- [x] 4. Write the stage record under "Group 5 write-up and facts" in `records/2026-12-03-finish-up.md`, with the command for each count
  - _Requirement: 4.5_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["2.3"] },
    { "id": 3, "tasks": ["3"] },
    { "id": 4, "tasks": ["4"] }
  ]
}
```
