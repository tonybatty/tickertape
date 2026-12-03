# Getting ready to go public (night 2, job 2)

Branch `night2/job2-public`, from master `f657121`. No rejection or review was recorded, no story was changed or deleted, nothing was pushed except this branch, and nothing on GitHub was changed. The two GitHub audits used `git` and `gh` read-only.

## What changed

- **README example.** The receipt picture is now "The Dog and the Shadow" by Aesop. `docs/images/story.json` and `docs/images/story-58mm.png` were regenerated with the Story dispenser's own builder and `pnpm receipt:preview`. `kit/core/test/judge-pack/judge-pack.test.ts` looks up the new story id. The README caption is changed to match.
- **Left-out stories on visitor pages.** Searched the README, `docs/images`, the site, both apps, the kit sources and the committed screenshots under `records/design-pass/` for the eleven stories. They are the ten ids in `story-library/src/data/rejections.ts` plus `grimm-the-death-of-the-hen`. The only visitor-facing hit was the README example. The Story dispenser screenshots show "Shadow, a Parable", which is not left out. The Morning Paper screenshots stop above the story, so the story there was not checked. The test fixtures and golden pictures use an invented story.
- **Builder's notes.** Removed "These lengths are estimates, chosen before the first real print." from the Morning Paper settings (`apps/brief/src/ui/text.ts`, `apps/brief/src/ui/Form.ts`). Changed the note "No QR code until the site address is set." to "This paper has no QR code." (`apps/brief/src/receipt/words.ts`). It can no longer show once the address is set.
- **Site address.** `kit/deploy/site.config.json` origin is `https://tonybatty.github.io`. The Morning Paper stub QR code now holds `https://tonybatty.github.io/tickertape/stories/`. `kit/deploy/test/paths.unit.test.ts` now expects the address, and still checks that an empty origin gives no address.
- **Home folder path.** Replaced it with "the repository root" in `records/2026-12-01-receipt-document.md`, `records/2026-12-02-night-build.md` and `records/2026-12-02-prove-apps.md`. a `git grep` for the home folder name gives 0 hits in tracked files. The text `/Users/` still appears in the judge-pack rule and its spec, which forbid it.

## Side branches on GitHub

GitHub has 41 branches (master and 40 side branches) and 0 tags. The repository is private. The remote has no other refs (no pull refs). Checked with `git merge-base --is-ancestor`, `git rev-list --count origin/master..origin/<branch>` and `git cherry origin/master origin/<branch>`, against `origin/master` = `f657121`.

38 side branches are fully on master (ancestor of master, 0 commits ahead, 0 commits `git cherry` marks `+`):

design/paper, design/site, design/stories, docs/hackathon-research, feature/browser-printing, feature/component-library, feature/dark-tales, feature/deploy-workflow, feature/judge-pack, feature/kiro-skills-hooks, feature/layout-sample, feature/list-marker-gap, feature/mcp-server, feature/morning-paper, feature/playground, feature/polish, feature/power, feature/raster-encoding, feature/receipt-document, feature/receipt-layout, feature/site, feature/story-dispenser, feature/story-library, feature/stub-additions, fix/canvas-height, fix/drop-cap, fix/no-slur-list, prep/first-print, prove/apps, spec/browser-printing-additions, spec/deploy-workflow, spec/morning-paper, spec/raster-encoding, spec/receipt-layout-sync, spec/site, spec/story-dispenser, spec/story-library, spec/stub-additions.

2 side branches hold work that is not on master, one commit each:

| Branch | Tip | Not on master |
| --- | --- | --- |
| `explore/page-design` | `5aeb1ca`, 2 Dec 2026 | Two versions each of the Morning Paper, site and gallery pages, with pictures (97 files, all under `explore/page-design/`). |
| `explore/receipt-design` | `594bcbb`, 2 Dec 2026 | Receipt design mockups: three Morning Paper versions and a ghost story, with type and picture findings (51 files, all under `explore/receipt-design/`). |

Both are exploration folders that master does not carry. Keep them if the mockups are wanted. Nothing was deleted.

Three local-only backup refs (`fix/shallow-copies`, `spec/browser-printing`, `spec/component-library`) have no branch on GitHub.

## Removed word list and commit dates

**Word list.** The list lived in `story-library/src/data/slurs.ts` (19 terms) and `story-library/src/screen.ts` (matching code, no words). The words are not repeated here.

- Searched every commit reachable from every branch on the remote (333 commits, no tags). Used `git grep -i -w -F` with the 19 terms, taken from the old file in the backup history. Searched all paths except the story texts, then the story texts and `docs/research/` separately.
- Result: no remote version holds `slurs.ts`, and none holds a copy of the terms. `git log --all -- story-library/src/data/slurs.ts` finds it only in two pre-rewrite commits, `585530f` and `adde56b`. Both are reachable only from the local `refs/backup/pre-rewrite/*` refs (24 and 2 of them), none of which is on GitHub. The one search hit in a remote version was two PNG files, `explore/page-design/shots/site-A-phone-*.png`. It is a binary match on image bytes, not text.
- Result: no remote version has the terms in a story text or in `docs/research/`. The rejection reasons in `story-library/src/data/rejections.ts` describe words but do not quote them.
- `story-library/src/screen.ts` (code only, no words) is still in the rewritten history from `3b70c97` to `d1ff532`, and so in master's history. It is not in the current tree.
- Risk: the local `refs/backup/pre-rewrite/*` refs still hold the words. They exist only on this computer. Do not push them. `git push --all` does not send them, but `git push --mirror` or `git push origin 'refs/*'` would.

**Dates.** For each of the 41 branches that exist on GitHub and have a backup, compared the old and new history in order, by subject, author date and committer date.

- 40 branches match exactly: same number of commits, and every subject, author date and committer date equal.
- `master` has 331 commits against 329 in the backup. The first 329 match exactly (`diff` is empty). The two extra are after the rewrite: `eae8eac` (2 Dec 2026 16:18 UTC, "Docs and records: point commit ids at the rewritten history") and `f657121` (3 Dec 2026 00:55 UTC, Tony's reviews and rejections).
- First commit 2026-11-30 23:07:54 UTC on both. Last backed-up commit 2026-12-02 16:15:50 UTC.
- Commit hashes did change, as expected. The records already say so: `docs/write-up-facts.git.json` and the commit ids in `docs/write-up-facts.md` and `records/` point at the rewritten history. No record keeps a separate list of commit dates to compare against.
- Not checked: author names and emails. A rewrite can change those without changing dates.

## Choices

- Counted the eleven left-out stories as the ten ids in `rejections.ts` plus `grimm-the-death-of-the-hen` (Tony's request names "The Death of the Hen", not yet in the file). The request says 11 rejected ids, but the file holds 10.
- Kept the "Awaiting review" line on the README example. "The Dog and the Shadow" has no review yet, and the picture shows what the app prints in a local build.
- Kept the build stamp ("Build local, ..." in a local build). The published build prints a commit and date, and the release checks and tests need the line. Only a local build says "local".
- Reworded the QR note rather than deleting it, so the "What fits" list still says why a paper has no QR code if the address is ever empty.
- Left `.kiro/steering/roadmap.md` and the research files that name the left-out stories alone. They are not pages a visitor sees, and the steering file is read-only for this job.

## Not checked

The story on the Morning Paper design-pass screenshots (below the fold). Author names and emails across the rewrite. GitHub's own unreachable objects, which cannot be read through `git` or `gh`.

## Tests

`pnpm test`: 421 of 423 test files pass, 2849 of 2852 tests pass, 1 skipped, 2 fail. Both failures come from master's own state (Tony's reviews and rejections in `f657121`), not from this job.

- `story-library/test/stories.unit.test.ts` expects `REVIEWS` and `REJECTIONS` to be empty.
- `tools/prove/test/prove.browser.test.ts` expects the release Story dispenser to say "This build has no stories yet.", which it cannot while stories are reviewed.

Both tests say "before any story is reviewed". They need Tony's decision. This job did not edit or weaken them.
