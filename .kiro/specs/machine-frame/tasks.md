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

## Amendment: narrow header (round 6, finish)

The shared header overflowed by 34 px at 320 px, and the site and the Story dispenser each carried their own rule below 360 px. The Morning Paper had none.

- [x] 8. Add the test in `tools/prove/test/prove.browser.test.ts` ("Fix: the shared header fits a 320 px phone"): all three built pages, both looks, 320 and 390 px, `scrollWidth <= clientWidth` and one top edge in the header. It failed first on the Morning Paper. _Requirements 3.3, 4._
- [x] 9. Move one `max-width: 360px` rule into `kit/web/src/newspaper.css`, delete the copies in `site/src/front.css` and `apps/stories/src/style.css`. _Requirements 3.3, 4._
- [x] 10. Checkpoint: run `pnpm test`. Pictures in `records/images/round6/fin/`, section `## Finish: narrow header` in `records/2026-12-03-round-6.md`. No new spec folder, so the spec count stays 67.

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
