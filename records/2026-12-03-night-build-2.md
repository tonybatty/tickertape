# Night build 2, 3 December 2026

Master at the end: `892b2f9` (plus this record). Last full run: `pnpm test` gave 448 files and 3139 tests passed, 1 skipped, on the merged master before this record. Everything was merged to master by the orchestrator after a full passing run and pushed normally. Nothing was force pushed, no history was rewritten, no branch was deleted, no test was deleted, and no GitHub setting or workflow was touched.

At the start, Tony's reviews and rejections were committed exactly as they were and pushed (`f657121`). Nothing recorded a review or rejection after that.

## What was done

| Job | State | Where |
|---|---|---|
| 1 Fixes (ten) | Done and merged. | `.kiro/specs/` and `records/` notes per fix, branch `night2/job1-fixes` |
| 2 Stories left out, ready to go public | Done and merged. | `records/2026-12-03-public-prep.md` |
| 3 Write-up, README, facts | Done and merged. Tony fills the live link, the video link and the outside-help answer. | `docs/kiro-writeup.md`, `records/2026-12-03-writeup.md`, `records/2026-12-03-judge-pack-links.md`, `records/2026-12-03-run-audit.md` |
| 4 Receipt look | Done and merged: typefaces and engravings, broadsheet and Haunt, supplement story receipt. | `records/2026-12-03-type-and-engraving.md`, `records/2026-12-03-paper-broadsheet.md`, `records/2026-12-03-story-supplement.md` |
| 5 Story pictures | Done and merged. All 19 pass the rule. | `records/2026-12-03-story-pictures.md`, `story-library/pictures/LICENCE.md` |
| 6 Press on screen | Done and merged. | `records/2026-12-03-press-on-screen.md` |
| 7 Pages | Done and merged. | `records/2026-12-03-newspaper-pages.md` |
| 8 Two columns | Done and merged. On by default at 80 mm. | `records/2026-12-03-two-columns.md` |

Each job has its own spec under `.kiro/specs/`, 42 folders in all. Job 1 fixes were small bugfix specs. Every job except Job 2 (audit and cleanup, no spec) went through the spec first, then tests first, then code.

One review pass ran for each group of jobs (jobs 1, 2 and 3a; jobs 4, 5 and 6; job 7). Their lists were fixed by three fixer runs, then merged. No job was reviewed twice.

## What was cut, and why

- **Haunt paper at 58 mm drops "On this day" and "The moon".** Without that cut the paper goes over 35 cm. It is cut in Tony's budget order. At 80 mm, and for the everyday paper at both widths, nothing is cut.
- **Lengths at 35 cm (sample paper, London, 1 December).** Everyday 80 mm 29.0 cm, everyday 58 mm 30.4 cm, Haunt 80 mm 33.3 cm, Haunt 58 mm 35.0 cm. Source: `records/2026-12-03-two-columns.md`.
- **Two columns apply to story text only.** News lines, the note and the to-dos were already short blocks. 58 mm and 72 mm stay one column.
- **Engravings.** Snow is drawn as cloud, because there is no snow engraving. The rooster, raven and bat are plain silhouettes.
- **Epitaph.** The paper has no quote, so the epitaph dress is on the note.
- **Kerning** is not applied in the new typefaces.
- **Missing glyphs.** The serif cannot draw some characters, so `Ō`, `ū` and any other missing glyph print as `o`, `u` or `?`, and a paragraph with such a character stays in the plain kit text so no word changes. See `records/2026-12-03-story-supplement.md`.
- **Playground and gallery** were not touched. They keep the old dark style and are only in the site footer.
- **Not done:** real prints on paper, Safari and Firefox, real phones.

## Credits

- The Kiro Crew usage ledger shows **398.43 credits** for 3 December (local day, all on model `auto`): 339.20 on `kirocrew-worker` (18 runs), 43.87 on the orchestrator `kirocrew` (20 turns), 12.62 on `reviewer` (4 runs), 1.89 on `kirocrew-lite` and 0.84 unattributed. This is under the 600 limit.
- The ledger writes a row when a run ends, so these totals can differ from the sum of the per-run figures: those added to 361.59 for the 20 runs that reported their own credits.
- No model was pinned. Every run used `auto`, with no effort set. The orchestrator is the chat that ran the night.
- Workers used Kiro's own agents only: `kirocrew-worker` and `reviewer`.
- Backend 5xx errors cut off three runs (Job 4b once, Job 4c twice). Each was resumed from its worktree and nothing was lost.

## Choices made without asking

- The 11 rejected ids in the request come to 10 in `rejections.ts` plus `grimm-the-death-of-the-hen`, which Tony has not recorded. Nothing was recorded for him.
- Three tests failed on master after Tony's reviews and rejections were committed, because they expected no reviews. Two were rewritten to check the real data (`story-library/test/stories.unit.test.ts`, `tools/prove/test/prove.browser.test.ts`) and are at least as strict. The third, the judge pack `story.json`, was regenerated with Job 2.
- `grimm-the-wolf-and-the-seven-little-goats` records first published 1882, the book's first printing, not the 1914 reprint in Tony's list. Both pass the rule, and the caption says 1882.
- "Honore Daumier" is written without the accent, as in Tony's list. The caption font may lack the accent.
- Ink limit for pictures and engravings: at most 35 percent ink and no near-solid band of 20 mm or more. The roadmap gave only the band rule.
- The README example shows "Awaiting review", because "The Dog and the Shadow" has no review yet. Local-build pictures show the same line. A published build does not.
- `.kiro/steering/roadmap.md` line 112 said the Haunt story is a ghost story. That one sentence was edited to match Tony's decision, because the request said to change the steering.
- The "Build local" stamp is shown only when a real commit id is known, so a local build shows no stamp and a deployed build shows `Build <id>, <date>`.
- The Morning Paper's issue number is the day of the year and its price is "One penny". Both are made-up details.
- Headlines come from the news sentences, cut before the first connecting word or comma, at most nine words. Some read oddly, for example "THE PEOPLE'S PARTY". A real fix needs a different feed.
- Wikimedia's featured feed retirement: the start in July 2026 is confirmed on mediawiki.org. Nothing found confirms June 2027, so that end date is Tony's wording.
- The run audit says the ledger shows 112 runs for the night of 1 to 2 December, and the night record's 103 is wrong. The ledger is right.

## Things Tony should look at

- **Pixel font left in places.** In the Morning Paper the story title lines, the sudoku date and the to-dos still use the kit pixel font. The story body, headlines, labels and name plate use the new faces.
- **First letter beside two columns.** The first three lines beside the large first letter are about 21 characters wide. Tony's eye is needed.
- **Reviews are thin on a few tests.** The review found the hello receipt letters test checks only that rendering is smoothed, not legibility.
- **A flaky test.** `apps/brief/test/receipt/budget-build.property.test.ts` (Property 18) failed once under load, and passed alone twice and in the next full run. The cause was not found. Several browser tests also time out when three workers share the machine, and passed on a rerun.
- **Left behind.** Branches `night2/*` on GitHub and as local worktrees under `.worktrees/` (job1-fixes, job2-public, job3a, job3b, job4a, job4b, job4c, job5-pictures, job6-press, job7, job8, fix-stale, fix-review, fix7, merge1 to merge13) and the empty local branch `night2/job3a-base-check`. They are all merged into master. Tony deletes them.
- **Picture caches.** Originals of the pictures sit in the git-ignored `story-library/.cache/`.
- **Open paths still in records.** `git grep '/Users/tony'` found 0 hits at the review. Run it again before going public.

## Before and after
## Receipts at 80 mm and 58 mm, before and after

Before is master `3d49f53`, after is master `892b2f9`. The 58 mm Daily Haunt is the paper with On this day and The moon cut (see Cuts).

| Picture | Before | After |
|---|---|---|
| Morning Paper 80 mm | ![](images/night2/job4b/before-paper-80mm.png) | ![](images/night2/job8/after-paper-80mm.png) |
| Morning Paper 58 mm | ![](images/night2/job4b/before-paper-58mm.png) | ![](images/night2/job8/after-paper-58mm.png) |
| Daily Haunt 80 mm | ![](images/night2/job4b/before-haunt-80mm.png) | ![](images/night2/job8/after-haunt-80mm.png) |
| Daily Haunt 58 mm | ![](images/night2/job4b/before-haunt-58mm.png) | ![](images/night2/job8/after-haunt-58mm.png) |
| Story with picture 80 mm | ![](images/night2/job4c/story-with-picture-80mm-before.png) | ![](images/night2/job8/story-with-picture-80mm-after.png) |
| Story with picture 58 mm | ![](images/night2/job4c/story-with-picture-58mm-before.png) | ![](images/night2/job8/story-with-picture-58mm-after.png) |
| Story without picture 80 mm | ![](images/night2/job4c/story-without-picture-80mm-before.png) | ![](images/night2/job8/story-without-picture-80mm-after.png) |
| Story without picture 58 mm | ![](images/night2/job4c/story-without-picture-58mm-before.png) | ![](images/night2/job8/story-without-picture-58mm-after.png) |
| Dark tale 80 mm | ![](images/night2/job4c/story-dark-tale-80mm-before.png) | ![](images/night2/job8/story-dark-tale-80mm-after.png) |
| Dark tale 58 mm | ![](images/night2/job4c/story-dark-tale-58mm-before.png) | ![](images/night2/job8/story-dark-tale-58mm-after.png) |

## Pages at laptop and phone width, before and after

Before is master `3d49f53` (the Haunt-on pictures are from `1f351f3`), after is master with the page fixes. The Daily Haunt page pictures are made by switching the Haunt on, because local builds open with it off.

| Picture | Before | After |
|---|---|---|
| Site, laptop, first | ![](images/night2/job7/site-laptop-first-before.png) | ![](images/night2/fix7/site-laptop-first-after.png) |
| Site, laptop, printed | ![](images/night2/job7/site-laptop-printed-before.png) | ![](images/night2/fix7/site-laptop-printed-after.png) |
| Site, phone, first | ![](images/night2/job7/site-phone-first-before.png) | ![](images/night2/fix7/site-phone-first-after.png) |
| Site, phone, printed | ![](images/night2/job7/site-phone-printed-before.png) | ![](images/night2/fix7/site-phone-printed-after.png) |
| Story dispenser, laptop, first | ![](images/night2/job7/stories-laptop-first-before.png) | ![](images/night2/fix7/stories-laptop-first-after.png) |
| Story dispenser, laptop, printed | ![](images/night2/job7/stories-laptop-printed-before.png) | ![](images/night2/fix7/stories-laptop-printed-after.png) |
| Story dispenser, phone, first | ![](images/night2/job7/stories-phone-first-before.png) | ![](images/night2/fix7/stories-phone-first-after.png) |
| Story dispenser, phone, printed | ![](images/night2/job7/stories-phone-printed-before.png) | ![](images/night2/fix7/stories-phone-printed-after.png) |
| Morning Paper, laptop, first | ![](images/night2/job7/brief-laptop-first-before.png) | ![](images/night2/fix7/brief-laptop-first-after.png) |
| Morning Paper, laptop, printed | ![](images/night2/job7/brief-laptop-printed-before.png) | ![](images/night2/fix7/brief-laptop-printed-after.png) |
| Morning Paper, phone, first | ![](images/night2/job7/brief-phone-first-before.png) | ![](images/night2/fix7/brief-phone-first-after.png) |
| Morning Paper, phone, printed | ![](images/night2/job7/brief-phone-printed-before.png) | ![](images/night2/fix7/brief-phone-printed-after.png) |
| Morning Paper, Daily Haunt on, laptop, first | ![](images/night2/fix7/brief-haunt-laptop-first-before.png) | ![](images/night2/fix7/brief-haunt-laptop-first-after.png) |
| Morning Paper, Daily Haunt on, laptop, printed | ![](images/night2/fix7/brief-haunt-laptop-printed-before.png) | ![](images/night2/fix7/brief-haunt-laptop-printed-after.png) |
| Morning Paper, Daily Haunt on, phone, first | ![](images/night2/fix7/brief-haunt-phone-first-before.png) | ![](images/night2/fix7/brief-haunt-phone-first-after.png) |
| Morning Paper, Daily Haunt on, phone, printed | ![](images/night2/fix7/brief-haunt-phone-printed-before.png) | ![](images/night2/fix7/brief-haunt-phone-printed-after.png) |
