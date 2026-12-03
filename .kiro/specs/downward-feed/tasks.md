# Implementation Plan: The downward feed

Tests come before the code. Run `pnpm test` at every checkpoint.

## Tasks

- [x] 1. Rewrite the press-slot, press-feed, press css and press control tests, and the page browser tests that pinned the window (Requirements 1, 4).
- [x] 2. Write the reverse feed, same-bytes and fit tests (Requirements 1.3, 3.1, 5.1).
- [x] 3. Write the browser checks: printer fixed, scroll, masthead, reduced motion, clearance, no paper above the slot (Requirements 1, 2, 4.3).
- [x] 4. Build the reverse feed, `reveal`, the zoom, `feeding` and `showPrinter`, and change the pages.
- [x] 5. Checkpoint: run `pnpm test` from the repo root.
- [x] 6. Take the pictures and append group B to `records/2026-12-03-round-7.md`.
