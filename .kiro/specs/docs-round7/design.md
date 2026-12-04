# Design: the round 7 docs refresh

Text changes in `README.md`, `docs/kiro-writeup.md` and `docs/write-up-facts.md`. `pnpm facts:snapshot` rewrites `docs/write-up-facts.git.json`. `site/scripts/readme-shots.ts` (`readme` phase) writes `docs/images/site-first.png`, `morning-paper-printing.png`, `daily-haunt-printing.png` and `story-dispenser-story-out.png`.

Test changes, each the minimum for the new facts: `OPENING` and `statedFacts` in `kit/core/test/judge-pack/history.ts` take a fifth day (4 December); in `judge-pack.test.ts` the "days of the work" truth becomes `[30, 4]` with 3 kept for "3 December", the "paper widths" pattern skips "mm head" and "mm tail", and a "head and tail" claim allows 5 and 20.

## Correctness properties

- **Property 1: the counts agree.** README, write-up and facts file give the snapshot's commit total, property tags, spec folders and the facts file's test counts. Validates: Expected 1, 2. Checked by `judge-pack.test.ts` and `writeup.test.ts` (Property 4).
- **Property 2: the pictures are real.** Every picture in `docs/images` is named in the README and every named picture exists. Validates: Expected 6. Checked by `judge-pack.test.ts` (Property 2).
- **Property 3: nothing is loosened.** Only the claims named in the design change. Validates: Unchanged 3.
