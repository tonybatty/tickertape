# Implementation Plan

- [x] 1. Tests first
  - [x] 1.1 Replace the two tests of `Property 4` in `kit/core/test/judge-pack/judge-pack.test.ts` with Properties 1 to 3 of this spec, using a `marked(name)` helper
    - _Requirements: 1.1 to 1.3, 2.1, 2.2, 3.1 to 3.3_
  - [x] 1.2 Add the part "Run audit from Kiro Crew's saved run records" to the heading list of Property 7 in the same file
    - _Requirements: 4.1_

- [x] 2. Files
  - [x] 2.1 Add the two marked places to `README.md` and change no other prose
    - _Requirements: 1.1 to 1.3_
  - [x] 2.2 Add `records/2026-12-03-run-audit.md` and the audit part of `docs/write-up-facts.md`, read only from Crew's run records
    - _Requirements: 4.1 to 4.4_

- [x] 3. Checkpoint: run `pnpm test`

- [x] 4. Write the record `records/2026-12-03-judge-pack-links.md`
  - _Requirement: none. The roadmap asks for a short record at the end of every stage_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] }
  ]
}
```
