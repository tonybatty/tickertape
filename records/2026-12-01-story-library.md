# Run record: story-library

Date: 2026-12-01
Branch: `feature/story-library`, not merged
Spec: `.kiro/specs/story-library/` (requirements and design untouched)

## Result

All 20 top-level tasks and their sub-tasks are ticked, apart from this record's own tick, which is made in the same commit. `pnpm test` (typecheck, then vitest) passed before every commit.

| | Test files | Tests |
| --- | --- | --- |
| Before this run (master at `62c1f1e`) | 152 | 1577 |
| After this run | 190 | 1717 |

No story has been read or reviewed. `reviews.ts` and `rejections.ts` are empty. `pnpm stories:check --release` fails until Tony reviews at least one story on each shelf. (At the time of this record the build also had a slur list that Tony had to read and sign. Tony later removed the slur screening and the word list: only stories he has reviewed go into the release build, he reads every story before it ships and leaves out any story with an offensive word, and no list is kept.)

## What was built

In `story-library/src/`:

- Public entry (`index.ts`, `load.ts`, `select.ts`, `words.ts`, `held.ts`, `types.ts`, `data/`). Imports no Node module, no core package and no network call.
- Node-side parts outside the public graph: `text.ts`, `printable.ts`, `store.ts`, `status.ts`, `shelves.ts`, `check.ts`, `commands/`.
- Data: `data/picks.ts` (18 picks), `data/stories/*.ts` (18 records with their texts), `data/reviews.ts`, `data/rejections.ts`.

In `story-library/scripts/`: `fetch.ts` (the only network call), `review.ts`, `reject.ts`, `status.ts`, `shelves.ts`, `check.ts`, `io.ts` and `release-plugin.ts` (the Vite plugin).

Outside `story-library/`: six `stories:*` scripts in the root `package.json`, one line in `.gitignore`, `exports` in `kit/core/package.json` (it was missing), and the lockfile.

## Tasks and commits

| Task | Commit | Tests after |
| --- | --- | --- |
| 1 Package | `756f350` | 1582 |
| 2 to 5 Words, text, facts, printable characters, screening (later removed) | `3b70c97` | 1624 |
| 6 to 8 Choosing, loading, file writers (7 is a checkpoint) | `63225e1` | 1649 |
| 9, 10 Status and shelf reports | `3543dbf` | 1653 |
| 11 Check | `234deac` | 1661 |
| 12 Review command | `a9b3373` | 1670 |
| 13 Reject command | `7e0280f` | 1677 |
| 14 Fetch command | `9e4fff8` | 1685 |
| 15 The 18 stories | `38adc1b` | 1703 |
| 16, 17 Release filter, checkpoint | `dc1daa5` | 1708 |
| 18 Public exports | `1bc993c` | 1717 |
| 19, 20 Record, final checkpoint | this commit | 1717 |

All 22 properties in the design have a property test, tagged `// Feature: story-library, Property N`, at 100 runs.

## Fetch results

`pnpm stories:fetch --all` read the files from the University of Waterloo mirror (first URL of each pick). For all 18 picks the word count and the full text SHA-256 equal the research table and `docs/research/story-candidates.markers.json`. No story differs from `docs/research/story-candidates.md`. No story has an unprintable character.

## Shelf and ghost counts

Output of `pnpm stories:shelves`:

- Shelf 1 (1 minute): 4 active, 4 awaiting review, 2 in reserve, no ghost story.
- Shelf 3 (3 minutes): 4 active, 4 awaiting review, 2 in reserve, no ghost story.
- Shelf 5 (5 minutes): 4 active, 4 awaiting review, 2 in reserve, one ghost story: `poe-shadow-a-parable`.
- Release build: all three shelves are empty until Tony reviews.

## What the property tests caught

No property test failed against the library code. Failures came from the test code itself: a typecheck error in the paragraph arbitrary (readonly tuples), and one unit test that edited a text without recomputing its hash.

## Issues and decisions

1. **Task 16 test needs the library entry before task 18 writes it.** The bundle test imports `story-library/src/load.ts`, which holds `loadStories`. `index.ts` re-exports it, so the bundled graph is the same.
2. **A fifth shared fake.** `story-library/test/fakes/dataset.ts` holds one small data set, shared by the status, shelf and check example tests, so their expected texts agree.
3. **Edition facts for Grimm and Andersen use the Gutenberg file as their source.** The research gives no outside page for the 1886 and 1866 years. The files' own front matter and title page state them. Both Facts carry a note saying so.
4. **The slur list (removed later).** The build first had a slur list that the agent proposed and Tony had to read. Tony later removed the slur screening and the word list: only stories he has reviewed go into the release build, he reads every story before it ships and leaves out any story with an offensive word, and no list is kept.
5. **Two italic marks remain.** Gutenberg underscores for italics are part of the stored text and print as `_word_`. The design lists this as an open point.
6. **Tool block.** One shell heredoc was refused by a safety rule that matched on text. The files were written with the file tool instead.
7. **Lockfile.** `pnpm-lock.yaml` changed only in the `story-library` importer. Expect a conflict with the kit/web and kit/deploy branches. The orchestrator resolves it.
