# Night build, 1 to 2 December 2026

The morning record of the unattended night build. Facts only. The orchestrator's working notes were in `.worktrees/NIGHT-PLAN.md`, which is not in the repository.

## Result

- Every roadmap build stage is merged into `master`: 2, 3, 3b, 4, 4b (Dark tales), 5, 6, 8 and 9. Nothing is stuck. Stage 7, the first real print, is Tony's on Wednesday evening.
- Every item on Tony's finish-early list is merged: 0 design pass, 1 prove the apps, 2 first print prep, 3 Kiro features (two skills, two hooks, the `mcp-server`, the Power), 4 judge pack, 4b playground, 5 polish.
- `master` is at `72c161c` and pushed. Final checks on `master`: `pnpm test` passed with 426 test files and 2862 tests; `pnpm prove` passed 20 tests; `pnpm --filter @tickertape/site build`, `pnpm --filter @tickertape/app-stories build` and `pnpm --filter @tickertape/app-brief build` all built.
- 29 merges and 220 commits since `9c19992`. Nothing was published or deployed. No workflow was run. The repository is still private.

## How to run each app on this machine

From `/Users/tony/dev/apps/tickertape`, after `pnpm install --frozen-lockfile`. Every server binds 127.0.0.1.

Dev server (Vite takes the next free port if 5173 is in use and prints the address):

- Site: `pnpm --filter @tickertape/site dev`, then open http://127.0.0.1:5173/tickertape/ (the playground is at `/tickertape/playground/`, the gallery at `/tickertape/gallery/`)
- Story dispenser: `pnpm --filter @tickertape/app-stories dev`, then open http://127.0.0.1:5173/tickertape/stories/
- Morning Paper: `pnpm --filter @tickertape/app-brief dev`, then open http://127.0.0.1:5173/tickertape/paper/

Built preview (the two apps' service workers run here, not in dev):

- Site: `pnpm --filter @tickertape/site build && pnpm --filter @tickertape/site preview --host 127.0.0.1`, then http://127.0.0.1:4173/tickertape/
- Story dispenser: `pnpm --filter @tickertape/app-stories build && pnpm --filter @tickertape/app-stories preview --host 127.0.0.1`, then http://127.0.0.1:4173/tickertape/stories/
- Morning Paper: `pnpm --filter @tickertape/app-brief build && pnpm --filter @tickertape/app-brief preview --host 127.0.0.1`, then http://127.0.0.1:4173/tickertape/paper/

Other commands:

- The whole published folder, as the workflow makes it: `pnpm --filter ./site build && pnpm --filter ./apps/stories build && pnpm --filter ./apps/brief build && pnpm deploy:assemble && pnpm deploy:check` (writes `out/pages`).
- Everything driven in a headless browser, online and offline: `pnpm prove` (about 4 minutes).
- The printer check page for Wednesday: `pnpm check:dev`, then open http://127.0.0.1:5199/ and follow `kit/web/docs/first-print-checklist.md`.
- Story review: `pnpm stories:status`, `pnpm stories:review <id>`, `pnpm stories:reject <id>`.
- A receipt preview from a document file: `pnpm receipt:preview <file>`.

Sources: `records/2026-12-02-prove-apps.md`, `records/2026-12-02-judge-pack.md`, `records/2026-12-02-first-print-prep.md`.

## What Tony must do

1. (Removed: the slur list. Tony later removed the slur screening and the word list: only stories he has reviewed go into the release build, he reads every story before it ships and leaves out any story with an offensive word, and no list is kept.)
2. Review stories with `pnpm stories:review <id>` in the order `pnpm stories:status` gives (dark tales first, shortest first). Until at least one story per shelf is reviewed, `pnpm stories:check --release` fails and a release build of the Story dispenser says "This build has no stories yet."
3. Add the `mcp-server` to Kiro: copy the entry from `kit/mcp-server/README.md` into `.kiro/settings/mcp.json`. A host policy blocks agents from writing that file.
4. To try the Power: the Powers panel, Add Custom Power, Import power from a folder, choose `kit/power`.
5. Wednesday evening: run the first real print with `pnpm check:dev` and the checklist.
6. Thursday: after `pnpm release:check`, make the repository public, turn Pages on, set `origin` in `kit/deploy/site.config.json`, then press "Run workflow" on GitHub.

## Decisions for Tony

- **Ghost stories.** With Bierce, Hearn and Saki added there are 44 stories and 30 first choice. First choice per shelf, ghost/dark/neither: 1 minute 0/6/4; 3 minutes 3/4/3; 5 minutes 5/1/4. The 1-minute shelf has no ghost story: nothing by Bierce, Hearn or Saki is under 250 words. The shortest ghost stories are Hearn's "Jiu-Roku-Zakura" (478 words), Bierce's "A Cold Greeting" (617) and "Present at a Hanging" (703), all on the 3-minute shelf. Source: `records/` for the story library and Dark tales.
- **The Daily Haunt's story.** The Daily Haunt picks a one-minute ghost story only, and there is none, so its story part is always left out, including in the judge build.
- **Drop cap.** The gap after the cap letter is fixed (`58089c2`), but the cap is the body font at body size with a hanging indent, so it does not read as a drop cap. The kit's double-size text could make a larger cap. Not changed.
- **Halloween tick mark.** In the Halloween look a done tick-list item prints as `X`, so the site's hello receipt shows "X A document in", which can read as "failed".
- **Morning Paper on a phone.** The first screen shows the form and Print, not the paper, because the roadmap puts the paper below the form. This misses "a first-time visitor sees a finished paper at once" on a phone.
- **Morning Paper fetches.** Weather and news are fetched when the page opens and when the place changes, as well as on Print, so a first visit shows a finished paper.
- **Default paper length.** 60 cm. A measured London paper with a note, a story and 2 to 8 to-dos was 28 to 35 cm.
- **The `_Shadow._` underscores.** Gutenberg's italic marks stay in the story text, because texts are never edited.
- **Site.** The hello receipt sits about 18 px left of centre in its box (the kit's canvas margin). Wrapped code lines on a phone lose their indent.

## Not proved

- Nothing has run on a real printer. The MUNBYN ITPP047's USB IDs, class and endpoints are not published anywhere found; the check page reads them off the printer. 576 dots is arithmetic from 72 mm at 203 DPI. The partial-cut command `GS V 66 0` is untested on it, so `partialCut` stays false.
- No browser test ran in GitHub's CI, because nothing was pushed to a workflow run. Only Chromium was tested, not Safari or Firefox.
- The hooks, the `mcp-server` and the Power were never loaded in a live Kiro session. The hook CLI payload field names are guesses.
- No real screen reader was used; the checks read Chromium's accessibility tree.

## Bugs the night's checks found and fixed

- The Morning Paper would have failed `pnpm deploy:check`, stopping a publish (relative manifest and icon paths, no site link in the page). Its service worker never installed (a file listed twice), so it did not work offline. Found by `pnpm prove`.
- The Story dispenser's 80 mm paper scrolled 186 px sideways on a phone. Found by `pnpm prove`.
- The screen printer's canvas never grew with the paper, so a long receipt showed only its first rows (`62af22b`).
- The drop cap printed a gap after the cap letter (`58089c2`).
- The device setting was saved as `tickertape:<app>:device`, breaking the rule that every key starts with the app name (`54a855e`).
- Enter did not flip the Daily Haunt switch (polish).
- A "Reading first" browser test had passed while the story's top was 2,464 px above the screen.
- Five flaky tests were fixed (random lines spelling `null`; a big-stub title of spaces only; a property that reached its rule too rarely; a test diffing against `master`; a 5 s timeout too tight for 100 paper builds).

## How the night was run

- One orchestrator chat, with a 15-minute patrol loop. Each worker had its own git worktree and branch; only the orchestrator merged into `master`, and only after `pnpm test` passed on the merge.
- Every spec and every built branch was reviewed by the `reviewer` agent (`.kiro/agents/reviewer.md`) before merging, at most twice. The reviewer had no shell in this host, so the orchestrator ran `pnpm test`, builds and diffs for every review.
- Kiro throttled requests from about 23:00 UTC. Tony then capped the night at three workers. Cut-off runs were resumed from where they stopped; none was counted as a failed try.
- Tony pressed Retry once from the dashboard; the two duplicate runs it started changed nothing, and a third duplicate review was stopped.

## Credits

Counted from each worker's completion report: 103 runs, 1090.27 credits. The full table by stage is in `docs/write-up-facts.md`, under "Credits by stage". The budget rule (stop past 1,200) was not reached.

- Pinned runs (Opus 5.5, the only pins, as Tony asked): the Morning Paper build review, 14.0 credits, 7 fix items; the Story dispenser build review, 17.8 credits, 9 fix items. Every other run used `auto` with no effort set.
- Not counted, because the tools cannot read them: 21 runs that workers started themselves (8 sub-builders under the stage 3 builder, 13 read-only helpers under six reviewers) and the orchestrator's own turns. The true total is higher; the dashboard's usage view has it. After this was found, workers were told not to start sub-agents.

## Saved rules and imported skills used tonight

- Imported skills: none was loaded or run, by the orchestrator or, by their reports, any worker.
- Kiro Crew's own skill `babysit` was read once, before arming the patrol loop.
- Saved rules applied: `git status --short` before every commit; worktrees in `.worktrees/`; no AI attribution in commits; run a check before saying it passes and name the exact command. All agree with the repo's steering.
- Saved rule not applied, because it conflicts with Tony's word tonight: "code-review subagents on Opus, Fable for big diffs". Only the two build reviews Tony named were pinned.

## Orchestrator mistakes, for the record

- `master` was pushed once with a failing test (`efc545a`), because the push was chained after a text filter rather than after a passing run. Fixed in `defb0e0` within minutes; every later push came after a read test result.
- Feed times for the screen printer were first reported as 1.6 s and 2.4 s without checking; the record says 2.15 to 2.31 s (80 mm) and 3.15 to 3.37 s (58 mm). Corrected the same turn.
- Two commit hashes were written into the night plan before the merge had run, and were then corrected.
- The night plan's credit notes went stale for a while, and the judge pack copied them; the facts file was corrected at the end.
