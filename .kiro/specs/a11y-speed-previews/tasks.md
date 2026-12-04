# Implementation Plan

- [x] 1. Tests first
  - [x] 1.1 Write `tools/prove/test/a11y-speed-previews.browser.test.ts` for Properties 1 to 3 and run it against the unfixed pages to see it fail
    - _Requirements: 1.1, 2.1, 4.1 to 4.3, 5.1, 5.2_

- [x] 2. Fixes
  - [x] 2.1 Fix the Story dispenser names and regions and the Morning Paper's second banner
    - _Requirements: 1.1 to 1.3_
  - [x] 2.2 Add a meta description to the five `index.html` files, `addPreviewTags` in `kit/deploy/src/preview.ts` with `kit/deploy/test/preview.unit.test.ts`, and `tools/prove/scripts/previews.ts` with its five images
    - _Requirements: 4.1 to 4.4_
  - [x] 2.3 Add `tools/prove/scripts/a11y-report.ts`, the `@axe-core/playwright` dev dependency and its line in `NOTICE`
    - _Requirements: 3.2, 5.3_

- [x] 3. Checkpoint: run `pnpm test`

- [x] 4. Write the results under "5. Accessibility, speed and link previews" in `records/2026-12-04-overnight.md`, and recount the spec folders in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`
  - _Requirements: 3.1, 2.2_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] }
  ]
}
```
