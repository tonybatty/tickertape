# Implementation Plan: Fonts never pop in

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write the sampler `tools/prove/src/pop.ts` and the "before" pictures and recordings in `records/images/round7/d/`. _Requirements 6.1._
- [x] 2. Write `kit/web/test/fonts.unit.test.ts` (Properties 1 to 5) and update `newspaper.css.unit.test.ts` and `frame.tokens.unit.test.ts`, which still expect `.ttf`. They fail first. _Requirements 1 to 5._
- [x] 3. Write `tools/prove/test/round7-cd.browser.test.ts` (Property 6). _Requirements 6.1._
- [x] 4. Add `wawoff2`, write `kit/web/scripts/make-woff2.mjs`, commit the `.woff2` files. _Requirements 1.1, 1.2._
- [x] 5. Change the `@font-face` block of `newspaper.css`, add the fallbacks, add the preload to the three heads, teach `pages-server.ts` the woff2 type. _Requirements 1 to 4._
- [x] 6. Checkpoint: run `pnpm test`.
- [x] 7. Take the "after" pictures and recordings into `records/images/round7/d/`, recount spec folders, write `## Group D` in `records/2026-12-03-round-7.md` listing every check that changed. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": [],
  "3": ["1"],
  "4": [],
  "5": ["2", "3", "4"],
  "6": ["5"],
  "7": ["6"]
}
```
