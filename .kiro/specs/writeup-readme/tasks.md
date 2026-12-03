# Implementation Plan

- [x] 1. Tests first
  - [x] 1.1 Write `kit/core/test/judge-pack/writeup.test.ts` with Properties 1 to 7 of the design
    - _Requirements: 1.1 to 1.4, 2.1 to 2.3, 3.1 to 3.4, 4.1 to 4.3, 5.1 to 5.3, 6.1 to 6.5, 7.1 to 7.3_
  - [x] 1.2 Write `apps/brief/test/receipt/missing-data.unit.test.ts` (Property 8, the paper with no weather and no news) and the README checks of Property 8 in `writeup.test.ts`
    - _Requirements: 8.1 to 8.5_
  - [x] 1.3 Add the two claims (paper length in cm, retirement years) to `CLAIMS` in `kit/core/test/judge-pack/judge-pack.test.ts`
    - _Requirements: 8.6_

- [x] 2. Files
  - [x] 2.1 Write `docs/kiro-writeup.md`
    - _Requirements: 1.1 to 1.4, 2.1 to 2.3, 3.1 to 3.4, 4.1 to 4.3, 5.1 to 5.3_
  - [x] 2.2 Add "How Kiro built this" and the data paragraph to `README.md`, and keep the marked places and "Not built yet" last
    - _Requirements: 6.1 to 6.5, 8.1 to 8.5_
  - [x] 2.3 Append the Who_For sentence to `SITE_TEXT.sentence` in `site/src/copy.ts`
    - _Requirements: 7.1 to 7.3_
  - [x] 2.4 Update `docs/write-up-facts.md`: the spec count and a fact line for the write-up
    - _Requirements: 9.1, 9.2_

- [x] 3. Checkpoint: run `pnpm test`

- [x] 4. Write the record `records/2026-12-03-writeup.md`
  - _Requirement: none. The roadmap asks for a short record at the end of every stage_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] }
  ]
}
```
