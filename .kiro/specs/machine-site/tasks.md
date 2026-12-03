# Implementation Plan: The site front page in the machine look

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `site/test/machine-site.browser.test.ts` and update the source checks in `site/test/index-source.unit.test.ts`. _Requirements 1 to 7._
- [x] 2. Rewrite `site/index.html`, `site/src/front.css`, `site/src/main.ts` and the `%LINK_HOME%` fill in `site/vite.config.ts`. _Requirements 1 to 7._
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Pictures into `records/images/round6/site/`. _Requirements 2, 3, 4._
- [x] 5. Write `## Part 3 site` in `records/2026-12-03-round-6.md`, recount spec folders. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"],
  "5": ["4"]
}
```
