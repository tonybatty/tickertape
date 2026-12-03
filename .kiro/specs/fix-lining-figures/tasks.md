# Implementation Plan: The old style 1 reads as an I in small capital labels

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `kit/core/test/raster/lining-figures.unit.test.ts` (Properties 1 and 2).
- [x] 2. Add `LINING_FIGURES` and the figure lookup to `place` in `kit/core/src/raster/type/typeface.ts`.
- [x] 3. Draw the Story dispenser receipt before and after (`apps/stories/scripts/supplement-shots.ts`).
- [x] 4. Checkpoint: run `pnpm test` from the repo root. See `records/2026-12-03-round-3-fixes.md`.
