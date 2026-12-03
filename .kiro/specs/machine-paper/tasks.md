# Implementation Plan: The Morning Paper page in the machine look

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Change the tests that pinned the old look (`polish-layout`, `finish-g3`, `feed`, `layout`, `build-output`, `order`) and add `apps/brief/test/e2e/machine-look.e2e.test.ts`. _Requirements 1 to 12._
- [x] 2. Restyle `index.html`, `App.ts`, `Form.ts`, `FitsPanel.ts`, `machine.css`, `main.ts`, `site.ts`. _Requirements 1 to 12._
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Pictures into `records/images/round6/brief/`. _Requirements 2, 3, 8, 9, 12._
- [x] 5. Write `## Part 5 Morning Paper` in `records/2026-12-03-round-6.md`, recount spec folders. _All._
- [x] 6. Round 7, group G: remove the "What fits on the paper" heading and list. Tests first: `apps/brief/test/ui/views.unit.test.ts` now checks that `FitsPanel` renders the length lines and no `h2`, `li` or "What fits". Then `FitsPanel.ts`, `ui/text.ts` (drop `fitsHeading`, `fitFull`, `fitShortened`, `fitLeftOut`, `partNames`) and `machine.css`. The receipt builder's `fits` data stays. _Requirement 10._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"],
  "5": ["4"],
  "6": ["5"]
}
```
