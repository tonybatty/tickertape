# Implementation Plan: Dark Tales

## Overview

This follow-up changes `story-library/` and its research, and amends two specs. It touches no kit file and no app. The order of work: the research (so the picks are known), the mark field with its tests, the counts and reports, the new data, the ten per shelf, and a record.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: dark-tales, Property N: ...` tag on each. Within each task the test sub-tasks come first. Every test task is required. Nothing is marked optional.

Run `pnpm test` from the repo root for every checkpoint, and before every commit. Commit after each task, by explicit path, after `git status --short`. Push the branch `feature/dark-tales` after each task.

This spec never records a Review or a Rejection, never edits a text, and never uses the network in a test. `pnpm stories:fetch` uses the network once, to fill the cache `story-library/.cache/gutenberg/`, which is not committed.

## Tasks

- [x] 1. Write this spec and amend the other two
  - [x] 1.1 Add the spec
    - Files: `.kiro/specs/dark-tales/requirements.md`, `design.md`, `tasks.md`, `.config.kiro`
    - _Requirements: 10.1, 10.2, 10.3, 10.4_
  - [x] 1.2 Amend the story-library and story-dispenser specs
    - Add "Amendment: dark tales" to the three files of `.kiro/specs/story-library/`. Edit the three files of `.kiro/specs/story-dispenser/` so the Ghost_Switch is the Dark_Switch
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 2. Write the research
  - [x] 2.1 Write the research files
    - Files: `docs/research/story-candidates.md`, `story-candidates.csv`, `story-candidates.markers.json`. Add the public domain facts and sources for Bierce, Hearn and Saki, the counts for the new editions, every Candidate with a mark and a reason, the per-shelf counts of ghost, dark and neither, what was left out and why, the shortest ghost stories (the 1 minute shelf has none), and the markers and hashes of the new picks
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  - [x] 2.2 Write the check of the research
    - File: `story-library/test/research.unit.test.ts`: the CSV has the columns `mark` and `mark_reason`, no `ghost` column, every mark is one of three, every reason is one line of at most 200 characters, ids are unique, no `chekhov-fat-and-thin` row is marked as a pick, the picks in the CSV are 30 first choice (ten per shelf) and the rest reserve, and the markers file has one row for each pick in the CSV. Task 5.1 adds the check against `picks.ts`
    - _Requirements: 7.3, 9.9_

- [x] 3. The mark field
  - [x] 3.1 Write the tests
    - File: `story-library/test/mark.property.test.ts`: **Property 1: A mark is always valid. Validates: Requirement 1.3**
    - File: `story-library/test/review.property.test.ts` (changed): **Property 2: A review is tied to the text and the mark. Validates: Requirements 2.1, 2.2**
    - File: `story-library/test/review.command.property.test.ts` (changed): **Property 3: The review command stores the mark. Validates: Requirements 2.3, 2.4**
    - Change the fakes in `story-library/test/fakes/` and `story-library/test/arbitraries.ts` to build `mark` and `markReason`, and change every test that names `ghost` or `ghostReason` (Requirement 11.2). Do not weaken any of them
    - _Requirements: 1.1, 1.3, 2.1, 2.2, 2.3, 2.4, 11.2_
  - [x] 3.2 Change the code
    - Files: `story-library/src/types.ts`, `select.ts`, `status.ts`, `check.ts`, `store.ts`, `commands/review.ts`, `commands/fetch.ts`, `index.ts`, and the data files of the 18 stories and `picks.ts` (mark and reason for each, from the research), by running `pnpm stories:fetch --all` after the change to `picks.ts`. Check that every existing text hash is unchanged
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 2.1, 2.2, 2.3, 9.1_
  - [x] 3.3 Checkpoint: run `pnpm test`

- [x] 4. Counts, order and reports
  - [x] 4.1 Write the tests
    - File: `story-library/test/active.property.test.ts` (changed): **Property 4: Active stories follow the target. Validates: Requirements 3.1, 3.5**
    - File: `story-library/test/select.property.test.ts` (changed): **Property 5: Active order puts ghost, then dark, then neither. Validates: Requirement 4.1**
    - File: `story-library/test/ghost.property.test.ts` (changed): **Property 6: The ghost and dark reports are honest. Validates: Requirements 3.2, 3.3, 3.4**
    - File: `story-library/test/reviewOrder.property.test.ts`: **Property 7: Review order is dark first, shortest first. Validates: Requirements 4.2, 4.3, 4.4**
    - File: `story-library/test/reports.property.test.ts`: **Property 8: The reports name every thin shelf. Validates: Requirements 5.1, 5.2, 5.3, 5.4**
    - Files `status.unit.test.ts`, `shelves.unit.test.ts`, `check.unit.test.ts`, `words.unit.test.ts` and `index.unit.test.ts` (changed): the exact report lines of Requirement 5, `SHELF_TARGET` 10, `DARK_TARGET` 4, and the export list with `DARK_TARGET`, `isDark` and `shelvesThinOnDark`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4_
  - [x] 4.2 Change the code
    - Files: `story-library/src/words.ts`, `select.ts`, `status.ts`, `shelves.ts`, `check.ts`, `index.ts`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4_
  - [x] 4.3 Checkpoint: run `pnpm test`

- [x] 5. The new stories and the ten per shelf
  - [x] 5.1 Write the tests on the real data
    - File: `story-library/test/picks.unit.test.ts` (changed) and `story-library/test/stories.unit.test.ts` (changed): everything under "Example-based tests on the real data" in the design. **Property 9: Stored data is unchanged except for the mark. Validates: Requirements 1.4, 8.2**
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 9.1, 9.2, 9.3, 9.4, 9.6, 9.7, 9.8, 9.9, 11.3_
  - [x] 5.2 Add the picks and the records
    - Files: `story-library/src/data/picks.ts` (44 picks), `story-library/src/data/index.ts`, and 26 new files in `story-library/src/data/stories/`, made by `pnpm stories:fetch --all`. Fill the cache by hand from the mirror in the research, or let the command fetch. Never use `--replace`. Run `pnpm stories:check` and `pnpm stories:status` and read them
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9_
  - [x] 5.3 Checkpoint: run `pnpm test`

- [x] 6. Write the stage record
  - [x] 6.1 Add the record
    - File: `records/<date>-dark-tales.md`, as Requirement 12 says, with the exact counts from `pnpm stories:shelves` and `pnpm stories:status`
    - _Requirements: 12.1, 12.2_

- [x] 7. Final checkpoint
  - Check that `story-library/src/data/stories/` holds 44 files, `picks.ts` holds 44 picks, and `reviews.ts` and `rejections.ts` are empty lists
  - Run `pnpm test`, `pnpm stories:check`, `pnpm stories:status` and `pnpm stories:shelves`, and read them. `pnpm stories:check --release` is expected to fail until Tony reviews stories
  - If any test fails or a file is missing, stop and say why. Do not ask the user for input

## Notes

- Every test task is required. Nothing is optional
- Never edit `.kiro/steering/roadmap.md` or `.kiro/steering/unattended.md`, or a requirements or design file of `receipt-document`
- Never run `pnpm stories:review` or `pnpm stories:reject`
- Never trim or edit a story text, and there is no slur list and no screening: Tony reads every story and leaves out any story with an offensive word

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2", "3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["3.3"] },
    { "id": 6, "tasks": ["4.1"] },
    { "id": 7, "tasks": ["4.2"] },
    { "id": 8, "tasks": ["4.3"] },
    { "id": 9, "tasks": ["5.1"] },
    { "id": 10, "tasks": ["5.2"] },
    { "id": 11, "tasks": ["5.3"] },
    { "id": 12, "tasks": ["6.1"] },
    { "id": 13, "tasks": ["7"] }
  ]
}
```
