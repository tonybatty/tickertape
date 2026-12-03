# Implementation Plan: The desk printer

Tests come before the code. Run `pnpm test` at every checkpoint.

## Tasks

- [x] 1. Rewrite `kit/web/test/press.css.unit.test.ts` and `press.control.unit.test.ts` for the new parts (Requirements 1 to 5).
- [x] 2. Write `site/test/desk-printer.browser.test.ts`: sizes, parts and no paper above the slot at 1920 by 1080 and 390 in both looks (Requirements 1, 4.3).
- [x] 3. Rewrite `kit/web/src/press.css` and `ScreenPrinter.ts`; set `--tt-natural-w` in the canvas surface.
- [x] 4. Checkpoint: run `pnpm test` from the repo root.
- [x] 5. Take the pictures and append group A to `records/2026-12-03-round-7.md`.
