# Implementation Plan

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

- [x] 1. Tests first
  - [x] 1.1 `apps/brief/test/e2e/finish-g3.e2e.test.ts`: waiting line contrast and size in both looks, no On or Off word beside the switch
    - _Requirements: 1.1 to 1.3, 2.1 to 2.3_
  - [x] 1.2 `kit/core/test/judge-pack/finish-readme.test.ts`: pictures, release counts, page links, ports, list, details, Inspired by
    - _Requirements: 3 to 9_
  - [x] 1.3 `kit/core/test/judge-pack/judge-pack.test.ts`: add the two claims
    - _Requirements: 4.1, 4.2_

- [x] 2. Code
  - [x] 2.1 `machine.css`, `Form.ts`, `text.ts`
    - _Requirements: 1, 2_
  - [x] 2.2 Ports in `site/vite.config.ts`, `apps/brief/vite.config.ts`, `apps/stories/vite/plugin.ts`
    - _Requirements: 6.1, 6.2_
  - [x] 2.3 `site/scripts/readme-shots.ts`; pictures into `docs/images/` and `records/images/finish/g34/`
    - _Requirements: 3.2, 10.1_

- [x] 3. Files
  - [x] 3.1 README
    - _Requirements: 3 to 9_
  - [x] 3.2 Recount the spec folders in `docs/write-up-facts.md`
    - _Requirements: 10.3_

- [x] 4. Checkpoint: run `pnpm test`

- [x] 5. Append "Group 3 and 4" to `records/2026-12-03-finish-up.md`
  - _Requirements: 10.2_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] }
  ]
}
```
