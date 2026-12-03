# Implementation Plan: Press on screen

- [x] 1. Tests first
  - [x] 1.1 Write `kit/web/test/press.control.unit.test.ts`: Properties 1, 2 and 3. **Validates: Requirements 1.3, 1.4, 3.1, 3.3, 7.1, 7.2, 7.3**
  - [x] 1.2 Write `kit/web/test/press.css.unit.test.ts`: Properties 4, 5, 7 and 8. **Validates: Requirements 1.1, 3.2, 4.1, 4.2, 5.1, 8.1**
  - [x] 1.3 Write `site/test/press.browser.test.ts` and `apps/stories/test/browser/press.browser.test.ts`: Property 6 (58 mm and 80 mm), and Property 5 in Chromium. **Validates: Requirements 2.2, 6.1, 6.2**
- [x] 2. Write `kit/web/src/press.css` and export it from `kit/web/package.json`. _Requirements: 1, 2, 3, 4, 5, 8_
- [x] 3. Change `kit/web/src/vue/ScreenPrinter.ts` and add `PRESS_TEXT` to `kit/web/src/text.ts`. _Requirements: 1.3, 1.4, 3, 7_
- [x] 4. Use it in the three consumers. _Requirements: 7.4_
  - [x] 4.1 `apps/brief`: import the Stylesheet, pass `job` and `haunt`, remove page rules the Press now owns.
  - [x] 4.2 `apps/stories`: import the Stylesheet, pass `job`.
  - [x] 4.3 `site`: import the Stylesheet, pass `job`.
- [x] 5. Checkpoint: run `pnpm test`.
- [x] 6. Pictures: before and after at laptop and phone width, in `records/images/night2/`. _Requirements: 1, 2, 3_
- [x] 7. Write `records/2026-12-03-press-on-screen.md`.

```json
{ "tasks": [ { "id": 1, "deps": [] }, { "id": 2, "deps": [1] }, { "id": 3, "deps": [1] }, { "id": 4, "deps": [2, 3] }, { "id": 5, "deps": [4] }, { "id": 6, "deps": [5] }, { "id": 7, "deps": [6] } ] }
```
