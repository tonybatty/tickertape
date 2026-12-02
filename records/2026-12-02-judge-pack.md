# Run record: judge pack

Date: 2 December 2026, overnight
Branch: `feature/judge-pack`, from `master` at `6aa8458`, with `master` merged in again after `prove/apps` merged. Not merged into `master`.
Spec: `.kiro/specs/judge-pack/`

## Result

All tasks are ticked. The tests are in `kit/core/test/judge-pack/judge-pack.test.ts`, 23 tests for 8 properties. `pnpm test` passed with 417 test files and 2804 tests (master with prove-apps merged had 416 and 2781; this adds one file and 23 tests).

## What each file holds

- `README.md`: what Tickertape is, the Skeleton Crew category, five receipt pictures, the commands to run the site and both apps with no printer, `pnpm receipt:preview`, `pnpm test`, `pnpm prove`, and a "Not built yet" list with one line each.
- `docs/images/`: `hello.json` and `story.json` (two documents), `hello-58mm.png` and `story-58mm.png` (made with `pnpm receipt:preview`), and three byte copies of committed golden images. `story.json` is the receipt document the Story dispenser builds for the stored story `aesop-the-old-man-and-death` (80 words, dark tale), made with `receiptParts` from `apps/stories`. The first version of the story picture was the dispenser's test fixture, a made-up story, and was replaced after review.
- `docs/research/web-receipt-libraries.md`: the paths from Tony's machine and the two mentions of "the brief" are gone. No fact changed.
- `docs/write-up-facts.md`: facts only, each with its source, in six parts, ending with the credits table from the night plan.
- `.kiro/specs/judge-pack/`: requirements, design, tasks and `.config.kiro`.

## What the tests check

Every number in the README is a claim compared with the repository: stories in the local build, stories stored, shelves, shelf lengths, kit pieces, apps, the Node version, paper widths and agent hooks. A digit that no claim covers fails. Each picture is byte-equal to its golden, or to what `previewDocument` gives now. Each `pnpm` command in the README is a real script. The README has no live link and no video link. The research folder has no `/Users/` and no "the brief". Every fact has a source that exists, and the credits rows add up.

## Review fixes

- Story picture replaced by a real stored story, with a test that `story.json` equals what `receiptParts` builds and that the picture equals the preview.
- Property 1 also fails on a number word from one to ten that no claim covers. The README was reworded where it used one.
- Property 7 checks the opening paragraph against git (total commits and commits for each day at `6aa8458`, first commit), the property tag counts at that commit, and the counts of specs, steering files, hooks and skills. Every fact that cites only the night plan now ends with `[unchecked: from the orchestrator's night plan]`, and a test requires that mark on exactly those facts.
- `kit/core/test/judge-pack/repo.ts` added, with the repository helpers the tests use.
- `docs/research/morning-paper-feeds.md` no longer says "from Tony's computer".

## Build and preview, run by hand

For each of `@tickertape/app-stories`, `@tickertape/app-brief` and `@tickertape/site`: `pnpm --filter <name> build` exited 0. Then the preview command from the README was started on 127.0.0.1 port 4173, fetched once, and stopped. Results: `/tickertape/stories/` 200 with a title, `/tickertape/paper/` 200 with a title, `/tickertape/` 200 with a title. No preview server was left running. The README's preview command now names the host.

## Not checked

- The commands were run once by hand: `pnpm receipt:preview docs/images/hello.json`, the three `dev` servers (status 200 on each address), and the build and preview pair (above). A browser was not opened on any of them here.
- The facts about the night plan come from `NIGHT-PLAN.md`, which is not in the repository. The test checks only the facts that name a file or commit.
- The review and fixer counts in the facts are counted from the plan's table by the first word of each row.
- The plan's credits table says 52 finished runs in its heading and 93 in its total, and its text says 419.97. All are copied as written.

## Imported skills and saved rules

No imported skill was used. Saved rules used: run `git status --short` before each commit, no AI attribution in commits, name the exact test command.
