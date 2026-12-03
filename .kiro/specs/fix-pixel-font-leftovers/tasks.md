# Implementation Plan: The pixel font still prints in the Morning Paper

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `apps/brief/test/receipt/pixel-font.unit.test.ts` (Properties 1 to 3).
- [x] 2. Add `capDots` and `sturdyOr` to `type.ts`, and `storyHead`, `headLine` and `todoPicture` to `compose.ts`.
- [x] 3. Use them in `sections.ts`.
- [x] 4. Checkpoint: run `pnpm test` from the repo root. See `records/2026-12-03-round-3-fixes.md`.
