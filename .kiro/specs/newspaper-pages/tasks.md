# Implementation Plan: Newspaper pages

- [x] 1. Tests first
  - [x] 1.1 Write `kit/web/test/newspaper.css.unit.test.ts`: Properties 1, 2, 3 and 6. **Validates: Requirements 1.3, 2.2, 2.3, 3.1, 3.3**
  - [x] 1.2 Write `site/test/newspaper.browser.test.ts`: Properties 3, 4, 5 and 6. **Validates: Requirements 3.3, 3.4, 4.1, 4.3, 4.4**
  - [x] 1.3 Write `apps/stories/test/browser/keys.browser.test.ts`: Property 7. **Validates: Requirements 3.2, 6.1, 6.2**
  - [x] 1.4 Write `apps/brief/test/e2e/order.e2e.test.ts`: Properties 5 and 8. **Validates: Requirements 3.4, 5.1, 5.3**
- [x] 2. Copy the fonts with their licences to `kit/web/src/fonts/`, write `kit/web/src/newspaper.css` and export it. _Requirements: 1, 2, 3_
- [x] 3. Site front page: `site/index.html`, `site/src/front.css`, `site/src/copy.ts`, `site/vite.config.ts`, `site/src/main.ts`. _Requirements: 4_
- [x] 4. Story dispenser: `style.css`, `theme.ts`, `Dock`, `index.html`, `main.ts`, theme colour. _Requirements: 3, 6_
- [x] 5. Morning Paper: `machine.css`, `Form`, `text.ts`, `main.ts`, `index.html`. _Requirements: 3, 5_
- [x] 6. Change the existing tests that read the old markup or colours. _Requirements: 4.2, 6.3_
- [x] 7. Checkpoint: run `pnpm test`.
- [x] 8. Pictures of each page at laptop and phone width, before and after, in `records/images/night2/job7/`. _Requirements: 4, 5, 6_
- [x] 9. Write `records/2026-12-03-newspaper-pages.md`.

```json
{ "tasks": [ { "id": 1, "deps": [] }, { "id": 2, "deps": [1] }, { "id": 3, "deps": [2] }, { "id": 4, "deps": [2] }, { "id": 5, "deps": [2] }, { "id": 6, "deps": [3, 4, 5] }, { "id": 7, "deps": [6] }, { "id": 8, "deps": [7] }, { "id": 9, "deps": [8] } ] }
```
