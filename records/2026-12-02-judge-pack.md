# Run record: judge pack

Date: 2 December 2026, overnight
Branch: `feature/judge-pack`, from `master` at `6aa8458`, with `master` merged in again after `prove/apps` merged. Not merged into `master`.
Spec: `.kiro/specs/judge-pack/`

## Result

All tasks are ticked. The tests are in `kit/core/test/judge-pack/judge-pack.test.ts`, 23 tests for 8 properties. `pnpm test` passed with 417 test files and 2804 tests (master with prove-apps merged had 416 and 2781; this adds one file and 23 tests).

## What each file holds

- `README.md`: what Tickertape is, the Skeleton Crew category, five receipt pictures, the commands to run the site and both apps with no printer, `pnpm receipt:preview`, `pnpm test`, `pnpm prove`, and a "Not built yet" list with one line each.
- `docs/images/`: `hello.json` (the site's hello document), `hello-58mm.png` (made with `pnpm receipt:preview`), and four byte copies of committed golden images.
- `docs/research/web-receipt-libraries.md`: the paths from Tony's machine and the two mentions of "the brief" are gone. No fact changed.
- `docs/write-up-facts.md`: facts only, each with its source, in six parts, ending with the credits table from the night plan.
- `.kiro/specs/judge-pack/`: requirements, design, tasks and `.config.kiro`.

## What the tests check

Every number in the README is a claim compared with the repository: stories in the local build, stories stored, shelves, shelf lengths, kit pieces, apps, the Node version, paper widths and agent hooks. A digit that no claim covers fails. Each picture is byte-equal to its golden, or to what `previewDocument` gives now. Each `pnpm` command in the README is a real script. The README has no live link and no video link. The research folder has no `/Users/` and no "the brief". Every fact has a source that exists, and the credits rows add up.

## Not checked

- The commands were run once by hand: `pnpm receipt:preview docs/images/hello.json` and the three `dev` servers (by the prove-apps record and by a probe that got status 200 on each address). The README's `build` and `preview` pair was not run here.
- The facts about the night plan come from `NIGHT-PLAN.md`, which is not in the repository. The test checks only the facts that name a file or commit.
- The review and fixer counts in the facts are counted from the plan's table by the first word of each row.
- The plan's credits table says 52 finished runs in its heading and 93 in its total, and its text says 419.97. All are copied as written.

## Imported skills and saved rules

No imported skill was used. Saved rules used: run `git status --short` before each commit, no AI attribution in commits, name the exact test command.
