# Implementation Plan: The press feeds the paper

Tests come before the code they test. Every test task is required. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Tests for the kit
  - [x] 1.1 `kit/web/test/press-feed.unit.test.ts`: the constant, both profiles, the 6 to 10 s for 2,800 rows, the longest feed, the total passed to `begin`, reduced motion, the canvas Surface at final height and `onFeed`.
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 4.1_
  - [x] 1.2 Change `screen.story.property.test.ts` and `profile.property.test.ts` to read the constant instead of 2400.
    - _Requirements: 1.2, 1.3_
- [x] 2. Kit code: constants, `setTotalRows`, `begin` total, canvas Surface, `use-printing`.
  - _Requirements: 1.2, 1.3, 4.1_
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Browser tests (Playwright, no network)
  - [x] 4.1 `apps/brief/test/e2e/feed.e2e.test.ts`: waiting, follow, rest, reduced motion at 1920 by 1080 and 390.
    - _Requirements: 1.1, 2.1 to 2.5, 5.1_
  - [x] 4.2 `site/test/feed.browser.test.ts`: feeding, gap under the receipt at three sizes, reduced motion.
    - _Requirements: 3.1 to 3.4_
  - [x] 4.3 `apps/stories/test/browser/feed.browser.test.ts`: waiting, layout shift and boxes while the slip feeds, at 1920 by 1080 and 390.
    - _Requirements: 4.1 to 4.4, 5.1_
- [x] 5. Page code: Morning Paper, site, Story dispenser. Fix the older tests that expected a drawn paper on open.
  - _Requirements: 1.1, 2.1 to 2.5, 3.1 to 3.4, 4.1 to 4.4_
- [x] 6. Checkpoint: run `pnpm test`.
- [x] 7. Pictures, the record section, the spec count
  - [x] 7.1 Before and after pictures in `records/images/polish/g2/`, a Group 2 section in `records/2026-12-03-polish.md`, and the spec count in `docs/write-up-facts.md`.
    - _Requirements: 1 to 5_
- [x] 8. Final checkpoint: run `pnpm test`, check `git status --short`, push `polish/g2`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] },
    { "id": 6, "tasks": ["7.1"] },
    { "id": 7, "tasks": ["8"] }
  ]
}
```
