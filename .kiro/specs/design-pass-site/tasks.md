# Implementation Plan: Design pass, site

- [x] 1. Layout test first
  - [x] 1.1 Write `site/test/layout.browser.test.ts`: at 390x844 and 1366x768, no horizontal page scroll and the canvas fits its printer box; at 1366x768 both app cards end above 768 px. **Property 1 and 2. Validates: Requirements 2.1, 2.3**
  - [x] 1.2 Write `site/scripts/design-shots.ts` and its `design-shots` script. _Requirements: 1.1, 1.2_
- [x] 2. Round 1: pictures, list, fix, pictures. _Requirements: 1, 2_
- [x] 3. Round 2: pictures, list, fix, pictures. _Requirements: 1, 2_
- [x] 4. Round 3: pictures, list, fix, pictures. _Requirements: 1, 2_
- [x] 5. Checkpoint: run `pnpm test`.
- [x] 6. Write `records/2026-12-02-design-pass-site.md`. _Requirements: 4.1_

```json
{ "tasks": [ { "id": 1, "deps": [] }, { "id": 2, "deps": [1] }, { "id": 3, "deps": [2] }, { "id": 4, "deps": [3] }, { "id": 5, "deps": [4] }, { "id": 6, "deps": [5] } ] }
```
