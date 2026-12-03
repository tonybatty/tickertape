# Implementation Plan: The site's Use the kit steps leave out the browser install

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Change the expectation in `site/test/copy.unit.test.ts`.
- [x] 2. Add the step to `site/src/copy.ts`.
- [x] 3. Checkpoint: run `pnpm test` from the repo root. See the job 1 record for the pass and fail counts.
