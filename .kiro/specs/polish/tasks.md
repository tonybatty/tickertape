# Implementation Plan

- [x] 1. Keyboard and screen reader checks
  - [x] 1.1 Write tests first: `apps/stories/test/browser/a11y.browser.test.ts`, `apps/brief/test/e2e/a11y.e2e.test.ts` and `site/test/a11y.browser.test.ts`, each with its copy of `a11y.ts` (Properties 1 to 6)
    - _Requirements: 1.1 to 1.4, 2.1, 2.2, 3.1, 3.2, 4.1, 4.2, 5.1 to 5.3_
  - [x] 1.2 Fix in the apps every check that fails (files named in the record), with no test weakened
    - _Requirements: 1.1 to 5.3_

- [x] 2. The Gallery
  - [x] 2.1 Write tests first: `site/test/gallery-core.unit.test.ts` (Property 10), `site/test/gallery.browser.test.ts` (Properties 7, 9), `site/test/gallery-build.test.ts` (Properties 7, 8), and the style test of the Gallery's words (Property 9)
    - _Requirements: 6.1 to 6.6, 7.1 to 7.5_
  - [x] 2.2 Add `site/src/gallery-core.ts`, `site/src/gallery-text.ts`, `site/src/gallery.ts`, `site/gallery/index.html`, the styles, the third page in `site/vite.config.ts` and the footer link in `site/index.html`. The home page's link count in `site/test/page.browser.test.ts` goes up by one, and nothing else in that test changes
    - _Requirements: 6.1 to 6.6, 7.1 to 7.3_

- [x] 3. Checkpoint: run `pnpm test`, `pnpm --filter ./site exec vite build`, and `pnpm prove`

- [x] 4. Write the record `records/2026-12-02-polish.md`
  - _Requirement: none. The roadmap asks for a short record at the end of every stage_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] }
  ]
}
```
