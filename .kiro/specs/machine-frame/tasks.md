# Implementation Plan: The machine frame

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Add the Grenze Gotisch font file and `OFL.txt`, and remove the Bebas Neue and IM Fell English files from `kit/web/src/fonts/`. _Requirements 2.2, 2.5._
- [x] 2. Write `kit/web/test/frame.tokens.unit.test.ts` (tokens, grid, contrast, fonts, no external address, reduced-motion block, credit and NOTICE), `kit/web/test/frame.unit.test.ts` (look helpers, header and footer markup) and update `newspaper.css.unit.test.ts`. _Requirements 1, 2, 3, 6.3._
- [x] 3. Write `site/test/frame.browser.test.ts` (letters apart, top edges, phone bar, focus ring, buttons, switch, reduced motion, pictures). _Requirements 2.4, 3.3, 3.4, 4, 5, 6, 7._
- [x] 4. Change `newspaper.css`, add `dom/frame.ts`, `vue/Frame.ts` and the fixture. _Requirements 1 to 6._
- [x] 5. Update the three page tests named in the requirements. _Requirements 2.2, 2.5._
- [x] 6. Checkpoint: run `pnpm test`.
- [x] 7. Recount spec folders, take the pictures into `records/images/round6/p1/`, write `## Part 1 shared frame` in `records/2026-12-03-round-6.md`. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["1"],
  "4": ["2", "3"],
  "5": ["4"],
  "6": ["5"],
  "7": ["6"]
}
```
