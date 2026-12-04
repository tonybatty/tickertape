# Facts for the write-up

Facts only. Each fact ends with its source in square brackets: a record in `records/`, a path in the repository, a commit, or `night plan` (the orchestrator's file `NIGHT-PLAN.md` in the `.worktrees/` folder, which git ignores, so it is not in the repository). A test checks that every named record, path and commit exists. The words are Tony's.

The build ran from 30 November 2026 to 4 December 2026. The repository had 469 commits on master at its last commit when the counts were taken: 2 on 30 November, 228 on 1 December, 100 on 2 December, 133 on 3 December and 6 on 4 December. [source: f73f980, b4eaeeb]

## What each stage's property tests caught

Each property in a design is tagged `// Feature: <spec>, Property <n>` in its test. The code holds 353 such tags across 36 specs. [source: kit/core/test, kit/web/test, apps/stories/test, apps/brief/test, story-library/test, site/test, kit/deploy/test]

- Receipt document (15 properties): not recorded. The record was written afterwards from the commit history and does not say which property found what. [source: records/2026-12-01-receipt-document.md]
- Receipt layout (39 properties): the record does not name a property that failed. It records that length budget reduction threw on documents with Variants, because a Variant's children had the same path as the full Part's children. That was fixed with a `contentPath` helper and a regression test. [source: records/2026-12-01-receipt-layout.md, e5a51de]
- Raster encoding (21 properties): not recorded as findings. The record notes that Property 1 skips pages with no length, that a QR code at one dot per module cannot be read by jsQR, and that `fast-png` decodes a PNG that lost only its closing chunk, so Property 17 for PNG says "never throw, and a success must be the original picture". [source: records/2026-12-01-raster-encoding.md]
- Component library: a bar chart at 512 dots left 164 dots for the bars, over the 160 dot limit, because 512 is not a whole number of 12 dot cells. The generated "no black slab" check failed there. [source: records/2026-12-01-component-library.md]
- Component library: a build function that edits its options was missed at first, because `toCustomPart` passed a copy. The harness self-test found it. [source: records/2026-12-01-component-library.md]
- Stub additions, Property 1: a size 2 line on paper narrower than one size 2 cell placed an item outside the content width. Such a line now keeps size 1. [source: records/2026-12-02-stub-additions.md]
- Stub additions: the older receipt-layout and raster-encoding properties failed once `size` and `style` were generated at random, because they describe documents without them. The shared generator now keeps the defaults for those two options. [source: records/2026-12-02-stub-additions.md]
- Browser printing: not recorded. The record says nothing is claimed. It does record Property 31, the feed time of a 1,250 word story: 2.15 to 2.31 seconds on the 80 mm profile and 3.15 to 3.37 on the 58 mm profile, under the limit of 4 seconds, from the screen printer's clock. [source: records/2026-12-02-browser-printing.md]
- Story library and Dark tales: no property test failed against library code. The failures were in test code, and two fixtures needed widening from four stories to ten. [source: records/2026-12-01-story-library.md, records/2026-12-01-dark-tales.md]
- Deploy workflow: the "two faults at once" property found that a missing manifest hides a bad manifest, and a missing `build.json` hides a wrong version, so the property skips those pairs. [source: records/2026-12-01-deploy-workflow.md]
- Story dispenser, Properties 14 and 17: failed on long random stories, because a `textLine` takes at most 2,000 characters. The receipt now splits a paragraph over 1,800 characters into several lines. [source: records/2026-12-02-story-dispenser.md]
- Morning Paper, Property 6: the design's short series for sun times was 4 minutes out at Reykjavik in March, past the 3 minutes allowed. The code now uses the NOAA formulas. [source: records/2026-12-02-morning-paper.md]
- Morning Paper, Property 19: caught a Section with no marker when the sudoku was added. [source: records/2026-12-02-morning-paper.md]
- Morning Paper, Property 20: the Halloween skin sets titles in capitals, so the checks compare without case. [source: records/2026-12-02-morning-paper.md]
- Morning Paper browser test: found a canvas that showed only its first 56 rows, a canvas that spilled out of its column, and a space left where a tag was in the news. [source: records/2026-12-02-morning-paper.md]
- Site: a claims check refused the page's own step because `pnpm install` contains the letters `npm install`. The check now uses word boundaries. [source: records/2026-12-02-site.md]
- Properties found bugs after the merges, by running with more cases. The big-stub property generated a title of spaces only, found with 20,000 runs on seed -505782721. The ScreenPrinter property generated a line that spelled `null` and failed its own no-null check, on seed 723918592. The dispenser's Property 8 reached the no-dark rule 14 of 400 times. [source: 7cebcb5, 82157f2, 72544a9]
- Raising a count: a review found two raster property tests at 50 runs, and they were raised to 100. [source: c18be9e]
- Design pass tests: new browser tests failed on the old styles. The Morning Paper's paper was 608 wide in a 555 box, and the phone page was 420 wide in 390. The Story dispenser's page scrolled sideways by 24 px. [source: records/2026-12-02-design-pass-paper.md, records/2026-12-02-design-pass-stories.md]
- Prove apps: tests written first failed on the old code for three bugs, listed under "What surprised us". [source: records/2026-12-02-prove-apps.md]

## What surprised us

- The first taskrunner plan ran in an empty folder. Every task was blocked, and nothing was invented. Later reviewers also looked in the plan folder and not the repository, and reported blockers that were not there. [source: records/2026-12-01-receipt-document.md]
- The first unattended run of receipt layout ended with task 10 ticked and task 9 not built. Tasks 9, 11, 12 and 13 were missing, and the run was marked incomplete. [source: records/2026-12-01-receipt-layout.md, 999b649]
- Master was pushed once with one failing test, because the push was chained after a search and not after a test result. A fix followed. [source: night plan, defb0e0]
- The root test run picked up the tests inside `.worktrees/`, and 108 files from other branches failed. The config now excludes that folder. [source: night plan, 9172abe]
- A safety rule on the host blocked long shell commands with heredocs, matching on text and not on intent. Builders wrote the same files with the file tool. It was recorded in the raster, deploy, story library, dark tales and mcp-server runs. [source: records/2026-12-01-raster-encoding.md, records/2026-12-01-deploy-workflow.md, records/2026-12-01-story-library.md, records/2026-12-01-dark-tales.md]
- The same kind of block stopped an agent from writing `.kiro/settings/mcp.json`, so the mcp-server is built and not registered. [source: records/2026-12-02-mcp-server.md]
- Vite 5 bundles `vite.config.ts` and cannot load a workspace package of TypeScript source, so the config files import the kit by relative path. The root `vitest.config.ts` alias is a prefix match, so `@tickertape/deploy/browser` cannot be imported. [source: records/2026-12-02-story-dispenser.md]
- `vite preview` sends `Vary: Origin`, so the worker's cached files did not match the page's module requests and the offline test got 504. The test server turns `preview.cors` off. [source: records/2026-12-02-story-dispenser.md]
- Vitest sets `NODE_ENV` to `test`, so a build made by the tests did not register the worker. [source: records/2026-12-02-story-dispenser.md, records/2026-12-02-prove-apps.md]
- The drop cap table had a one cell column gap, so the cap and the text showed as `"T he lantern`. A `gap` option was added to the `table` part, and the drop cap uses 0. After the fix the cap is the same size as the body text, and the story reads as a hanging indent. [source: records/2026-12-01-component-library.md, 443f608, night plan]
- Upper case from a role also changes a mark inside it: the Halloween ornament `}x{` prints as `}X{`. In the Halloween skin a done tick prints as an `X`. [source: records/2026-12-01-component-library.md, records/2026-12-02-site.md]
- The kit left 41 blank rows under the last ink of the hello receipt, with or without a `cut` part, so the site's property says the last inked row is within 50 rows of the end. [source: records/2026-12-02-site.md]
- The kit's canvas sized a Tile the first time it painted it and never resized it, so a paper sent in chunks showed only 56 rows. It was found by the Morning Paper's browser test and fixed in the kit with a test that fails on the old code. [source: records/2026-12-02-morning-paper.md, 1a4679f]
- The kit puts a 40 dot blank margin left of each canvas, so a 384 dot receipt ran 24 px past a 390 px phone. [source: records/2026-12-02-design-pass-stories.md]
- In the first research only one ghost story fitted any shelf (Poe, 1,008 words). After the Dark tales stage there are 8 ghost stories among the 30 first choices, but nothing by Bierce, Hearn or Saki fits 250 words, so the one-minute shelf has no ghost story and, with the Daily Haunt on, the Morning Paper leaves its story out. [source: records/2026-12-01-dark-tales.md, records/2026-12-02-prove-apps.md, night plan]
- The design's estimate for the Morning Paper's length was 60 to 80 cm. Measured on the screen printer it was 28.0 to 34.9 cm. [source: records/2026-12-02-morning-paper.md]
- The long-dark times in a task were nautical twilight, and the design's 18 degrees is astronomical twilight, so the test uses 17:57 to 05:59. [source: records/2026-12-02-morning-paper.md]
- Prove apps found three bugs in code that had passed all earlier tests. The Morning Paper failed `pnpm deploy:check` because its manifest and icon addresses were relative and the page held no link to the site, so a publish would have stopped. Its service worker never installed, because `sw.js` listed one file twice and `Cache.addAll` refuses a repeat, so it did not work offline. The Story dispenser on 80 mm paper scrolled sideways by 186 px on a phone. [source: records/2026-12-02-prove-apps.md, 8ae9c53, 3c3a0e2]
- The printer's USB maker ID, product ID, class and endpoints are not published anywhere that was found. The check page reads them. [source: records/2026-12-02-first-print-prep.md]
- Hooks and the Power were built without a live Kiro session, so none of them has been seen to run. [source: records/2026-12-02-kiro-skills-hooks.md, records/2026-12-02-power.md]

## What was built unattended and what in chat

- Tony states that the Kiro IDE was used for the early planning and the specs. No record names the editor. The earliest steering files are in commit 2f7341b (30 November) and the first spec, receipt-document, in commit b366077 (1 December). [source: 2f7341b, b366077, .kiro/steering/product.md, .kiro/specs/receipt-document/requirements.md]
- Kiro Crew ran the unattended nights and the rounds of 3 December: night 2, round 3, the polish round and the finish-up round. [source: records/2026-12-02-night-build.md, records/2026-12-03-night-build-2.md, records/2026-12-03-round-3.md, records/2026-12-03-polish.md, records/2026-12-03-finish-up.md]
- In chat, with Tony: the roadmap of stages, the cut order, the rules for pushing and merging, the Kiro rules of the hackathon, the first reviewer agent, and the models and rate-limit rules. The roadmap file was added on 1 December at 15:13. [source: .kiro/steering/roadmap.md, deb6285, 59307b5, 385a870]
- In chat: the push rule was relaxed so a build may push its feature branch, and may merge into master and push it once every task is ticked and tests pass. [source: .kiro/steering/unattended.md, c2a4f29]
- In chat: the receipt-document spec was brought in line with the parts as built, with six fixes. [source: records/2026-12-01-receipt-document.md, 2bd436f]
- Unattended, by taskrunner plans on 1 December: receipt document (24 tasks), receipt layout (13 tasks, finished over later runs) and raster encoding (19 tasks). [source: records/2026-12-01-receipt-document.md, records/2026-12-01-receipt-layout.md, records/2026-12-01-raster-encoding.md]
- Unattended, the night build of 1 to 2 December: component library (18 tasks), deploy workflow (23 tasks), story library (20 tasks), dark tales, browser printing (19 tasks), stub additions (13 tasks), the Story dispenser (16 tasks), the Morning Paper (31 tasks), the site, and the finish-early list. [source: records/2026-12-01-component-library.md, records/2026-12-01-deploy-workflow.md, records/2026-12-01-story-library.md, records/2026-12-01-dark-tales.md, records/2026-12-02-browser-printing.md, records/2026-12-02-stub-additions.md, records/2026-12-02-story-dispenser.md, records/2026-12-02-morning-paper.md, records/2026-12-02-site.md]
- Unattended, the finish-early list: the design pass (three screens, three or four rounds each), first print preparation, kit skills and hooks, the mcp-server, the Power, prove apps, and this judge pack. [source: records/2026-12-02-design-pass-paper.md, records/2026-12-02-design-pass-site.md, records/2026-12-02-design-pass-stories.md, records/2026-12-02-first-print-prep.md, records/2026-12-02-kiro-skills-hooks.md, records/2026-12-02-mcp-server.md, records/2026-12-02-power.md, records/2026-12-02-prove-apps.md]
- The Story dispenser and the Daily Haunt printed on a real MUNBYN 80 mm printer from Chrome on macOS on 3 December 2026. This is Tony's statement. No record file proves it, and the round 7b record says nothing was printed by a worker and that Tony reports what the MUNBYN printed. [source: records/2026-12-03-round-7b.md]
- The MUNBYN USB IDs are still a TODO in `kit/web/src/known-printers.ts`. No public source gave them, so the printer is recognised by the name it reports, and a printer that reports none goes through the paper question. [source: kit/web/src/known-printers.ts, records/2026-12-03-round-7b.md]
- Not tried: other printers, 58 mm paper on real paper, the look on a real phone, a live Kiro session for the hooks, the Power and the mcp-server, and the publish workflow, which was never run. [source: records/2026-12-02-story-dispenser.md, records/2026-12-02-kiro-skills-hooks.md, records/2026-12-01-deploy-workflow.md]

## The reviewer agent and the parallel workers

- The reviewer is a custom agent, written in chat as `.kiro/agents/reviewer.md` and committed on master as 59307b5, then rewritten as 385a870. Kiro Crew could not load the first version, so a generic worker ran the first review of raster encoding. [source: .kiro/agents/reviewer.md, 59307b5, 385a870]
- The first review found two property tests at 50 runs, raised to 100. The same worker claimed `.config.kiro` was deleted. That claim was wrong, because it read a diff and not the checked-out tree. [source: c18be9e, night plan]
- Reviews for specs found fix lists of 7 to 10 items per round. Browser printing additions: round 1 gave 8 items, round 2 gave 7. Site spec: round 1 gave 10 items, round 2 gave 7 small items. Story library spec needed three review rounds. [source: night plan, 6e08f54, 9ba6162, 379a92c, 2098558, 1cc1b27]
- Reviews of builds found these: the Story dispenser (9 items, including a drop cap gap and `kit/deploy` changed against master); the Morning Paper (7 items, including n tear lines, 24 almanac rows and whole-dot canvas); Dark tales (7 items); the site (6 items, including a loosened CI test and a before-tap check that passed trivially); kit skills and hooks (5 items, including the CLI stdin shape); first print (checklist gaps for Zadig, udev, `pnpm install` and a busy port); the Power (4 items). [source: night plan, 36d6a23, 150aedd, 1e9709f, 3c54355, 12986f1, 8c108ea]
- A reviewer found that a fixer's "invalid gap" test passed for an unrelated reason, because its test table lacked `bold`. The orchestrator fixed the test and added cases. [source: 95185bf, night plan]
- A reviewer on the design pass found the laptop view of the Story dispenser still looked like a phone column on an empty page, and a fixer added round 4. A reviewer found the Daily Haunt look had never been photographed. [source: records/2026-12-02-design-pass-stories.md, records/2026-12-02-design-pass-paper.md]

## Specs, steering, hooks, skills, the mcp-server and the Power

- Tests: a full `pnpm test` at b4eaeeb passed 499 test files and 3517 tests, and skipped 3 test files and 12 tests. [source: records/2026-12-04-overnight.md, b4eaeeb]
- Specs: 88 folders in `.kiro/specs/`, each with requirements, design, tasks and `.config.kiro`. The requirements use EARS wording, each design property names the requirement it checks, and test tasks come before code. [source: .kiro/specs, .kiro/steering/specs.md]
- The write-up is `docs/kiro-writeup.md`. It uses this file, the records and the repository, and a test checks that each claim links a file that exists and that the run counts equal the run audit. The outside-help answer, the bonus category and any part about other tools are empty for Tony. [source: docs/kiro-writeup.md, .kiro/specs/writeup-readme]
- Spec order: the receipt-document, receipt-layout and raster-encoding specs came first, then the component library, browser printing, stub additions, story library, dark tales, deploy workflow, story dispenser, Morning Paper and site specs, then the finish-early specs. [source: .kiro/specs, records/2026-12-01-component-library.md]
- Specs for the unattended runs ended with a stage record task, a checkpoint that runs `pnpm test`, and a JSON task dependency graph. Requirements and designs were not edited by builders, and each record says so. [source: .kiro/specs/power/tasks.md, records/2026-12-02-power.md]
- Steering: 11 files in `.kiro/steering/`. Five are always included, two apply to matching files and one is manual (`release-check.md`). They hold the hackathon rules, product, structure, tech, safety, specs, receipt design, writing style, unattended rules and the roadmap. [source: .kiro/steering]
- Steering for unattended builds: follow the task list in order, property test tasks are required, tests pass before every commit, never edit approved requirements or design, never weaken a test, never publish. [source: .kiro/steering/unattended.md]
- Hooks: 3 files in `.kiro/hooks/`. One runs `pnpm test` after a spec task, one runs the tests of a kit package when a `.ts` file there is saved, and one asks the reviewer agent to review the branch when every task in a spec is ticked. None has fired in a live Kiro session. [source: .kiro/hooks, records/2026-12-02-kiro-skills-hooks.md]
- Skills: 2 in `.kiro/skills/`. `compose-receipt` lists the ten pieces with every option and limit, and `start-third-app` lists what to read and write to start a third app. Tests check the skill text against the kit's `COMPONENTS` line by line. [source: .kiro/skills, records/2026-12-02-kiro-skills-hooks.md]
- The mcp-server: `kit/mcp-server` is a stdio server with two tools, `check_document` and `preview_document`, built on `@modelcontextprotocol/sdk` 1.32.2. A test starts it with the SDK's client. It is not registered in `.kiro/settings/mcp.json`, and no live Kiro session loaded it. [source: kit/mcp-server, records/2026-12-02-mcp-server.md, 84478fe]
- The Power: `kit/power` holds `plugin.json`, `mcp.json`, `dev.kiro/INSTRUCTIONS.md` and byte copies of the two skills. It adds no new code, and 17 tests check its files. It has not been installed in Kiro, and the server paths are relative to the repository root. [source: kit/power, records/2026-12-02-power.md, cd850cd]
- Preview command: `pnpm receipt:preview <file>` turns a JSON document into two PNGs, and the mcp-server and the skills use it. [source: kit/core/scripts/render-document.ts, records/2026-12-02-kiro-skills-hooks.md]
- Prove apps: `pnpm prove` builds the site and both apps as the publish workflow does, serves them under `/tickertape/`, and drives each from first load to a printed receipt in headless Chromium at 1366x768 and 390x844, online and offline. It took about 4 minutes. [source: records/2026-12-02-prove-apps.md, tools/prove]
- Prove apps ended with 416 test files and 2781 tests on its merged branch, from the night plan. Master at the start of this branch had 414 files and 2749 tests. [source: night plan, records/2026-12-02-power.md]
- Test counts at merge points: 87 files and 625 tests before raster encoding, 124 and 834 after it, 152 and 999 after the component library, 188 and 1710 after the deploy workflow. [source: records/2026-12-01-raster-encoding.md, records/2026-12-01-component-library.md, records/2026-12-01-deploy-workflow.md]
- Story library: 44 stories stored, 30 first choice (10 on each shelf), 14 in reserve. None is reviewed, so a release build holds none. [source: records/2026-12-01-dark-tales.md, records/2026-12-02-story-dispenser.md]
- Kiro documentation read for the build: skills, hooks, hook triggers and actions, MCP configuration, and the Powers pages (overview, create, installation). [source: records/2026-12-02-kiro-skills-hooks.md, records/2026-12-02-power.md, records/2026-12-02-mcp-server.md]
- The screen printer is drawn as a desktop thermal printer: a body with a lid, a plate, a lamp, a Feed key and a slot. It never moves, and the paper comes down out of the slot, so the receipt feeds downward. [source: records/2026-12-03-round-7.md, .kiro/specs/desk-printer, .kiro/specs/downward-feed]
- The look has light and dark variants, and the pages set them before the first paint so nothing flashes between pages. A one-frame brightening in the light look was found and fixed on 4 December. [source: records/2026-12-03-round-7.md, records/2026-12-04-overnight.md, .kiro/specs/no-flash, .kiro/specs/no-flash-flake]
- `?print=now` prints a page when it opens, on the connected printer or on the screen, and the address is cleaned afterwards. Kiro Crew runs a schedule that opens `paper/?print=now` each morning and `stories/?print=now&shelf=5` at bedtime. [source: .kiro/specs/print-now, README.md]
- The Morning Paper has a Sections part with one switch for each of weather, news, on this day, sun times and dark hours, moon, card of the day, riddle, saying, sudoku, to-dos and the QR code. All are on by default. It prints no story, and its news is chosen to be gentle. [source: records/2026-12-03-round-7b.md, apps/brief/src/receipt/sections.ts]
- The riddle is one of 30 plain riddles, 25 traditional and 5 new, with its answer upside down at the foot and yesterday's answer on the paper. The Daily Haunt has the moon and a card of the day. Without it the paper has a saying of the day. [source: records/2026-12-03-round-7b.md, docs/riddles.md, docs/sayings.md]
- The print buttons: Connect a printer only connects, the keys choose a length, and Print story or Print paper prints. [source: records/2026-12-03-round-7b.md, .kiro/specs/print-controls]
- Printer recognition: a known printer is recognised by its USB IDs or the name it reports, and for any other printer the page asks which paper it holds. [source: kit/web/src/known-printers.ts, .kiro/specs/printer-check, .kiro/specs/printer-settings]
- Real paper: each receipt starts with a 5 mm head and ends with a 20 mm tail fed before the cut, so the cut lands 5 mm below the last row. [source: records/2026-12-03-round-7b.md, kit/web/src/profile.ts, .kiro/specs/real-paper]
- On 4 December the pictures in the README were retaken at 1920 by 1080 from the finished build: the site, the Story dispenser, the Morning Paper and the Daily Haunt, each part way through a print. [source: site/scripts/readme-shots.ts, records/2026-12-04-overnight.md]

## Run audit from Kiro Crew's saved run records

Read from the usage ledger in Crew's data home, not from memory. The full per-run list is in `records/2026-12-03-run-audit.md`. Times are UTC. The ledger holds agent, backend (`kas`, provider `acp`), model and credits for each finished run. It does not hold which model `auto` resolved to, so that is not recorded.

Night of 1 to 2 December (18:00 UTC on 1 December to 08:00 UTC on 2 December), runs counted by distinct run id:

| Agent | Backend | Model | Runs | Credits |
| --- | --- | --- | --- | --- |
| kirocrew (the default agent) | kas | auto | 43 | 771.24 |
| reviewer | kas | auto | 37 | 97.54 |
| kirocrew-worker | kas | auto | 30 | 170.12 |
| reviewer | kas | claude-opus-5.5 | 2 | 31.78 |
| Total | | | 112 | 1070.68 |

- The ledger shows 112 runs in the night of 1 to 2 December, which finished 118 times because 6 runs were continued. First finish 21:09 UTC on 1 December, last 02:38 UTC on 2 December. [source: records/2026-12-03-run-audit.md]
- Every run on that night used backend `kas` and provider `acp`. Two runs, both reviewers, asked for `claude-opus-5.5`. The other 110 asked for `auto`. [source: records/2026-12-03-run-audit.md]
- The orchestrator chat that started the night ran on `claude-opus-5.5` for all 123 of its turns in that window. The night record says every other run used `auto`, which is true of the 110 subagent runs and leaves out the chat. [source: records/2026-12-03-run-audit.md, records/2026-12-02-night-build.md]
- The night record says 103 runs and 1090.27 credits. The ledger says 112 runs (118 finishes) and 1070.68 credits. The ledger is right for what ran, because it is written by the gateway when each run ends, and no way of slicing it gives 103: 112 less the 21 runs the record says workers started is 91, which is the figure in the night plan's table, and 118 less 21 is 97. The 103 and the 1090.27 came from workers' own completion reports. [source: records/2026-12-03-run-audit.md, records/2026-12-02-night-build.md]
- Who started each run is kept only in the saved run state, and 23 of those survive, so for 107 of the 112 runs it is not recorded. The ledger cannot confirm the 21 worker-started runs. [source: records/2026-12-03-run-audit.md]
- Night of 2 to 3 December: no run had finished when this was read (about 01:00 UTC on 3 December), so the ledger holds no run for it yet. Three runs were going, all agent `kirocrew-worker`, backend `kas`, model asked `auto`, resolved model not recorded, all started by the orchestrator chat at 00:56 UTC. Counts for that night must be read again after it ends. [source: records/2026-12-03-run-audit.md]

## Credits by stage

Final figures from the "Credits" table of the night plan, written by the orchestrator at the end of the night (about 03:30 UTC on 2 December). Credits are as each worker's completion report gave them. The pinned runs and the runs and credits that are not counted here are under "Facts whose only source is the ignored night plan".

| Work | Runs | Credits |
| --- | --- | --- |
| Roadmap 2: component library (build, reviews, fix, drop cap fix and review) | 7 | 58.18 |
| Roadmap 3: browser printing (spec additions, reviews, build, fix, 2 dashboard retries, canvas fix and review) | 10 | 23.91 |
| Roadmap 3b: stub additions (spec, reviews, fixes, build) | 9 | 77.48 |
| Roadmap 4: story library (research and spec, reviews, fixes, build in 3 runs) | 9 | 131.49 |
| Roadmap 4b: Dark tales (spec, research, build, review, fix) | 3 | 100.54 |
| Roadmap 5: story dispenser spec (spec, reviews, fix) | 5 | 39.43 |
| Roadmap 5: story dispenser build (build, Opus review, fix) | 4 | 85.44 |
| Roadmap 6: deploy (spec, reviews, fixes, build in 3 runs) | 9 | 66.97 |
| Roadmap 8: Morning Paper (spec, reviews incl. throttled and duplicate, fixes, build, Opus review) | 12 | 195.66 |
| Roadmap 9: site (spec, reviews, fixes, build, review) | 7 | 66.69 |
| Finish-early 0: design pass (3 screens, 3 reviews, 2 round-4 fixes) | 8 | 55.58 |
| Finish-early 1: prove the apps (build, review) | 2 | 38.11 |
| Finish-early 2: first print prep (build, review, fix) | 3 | 30.40 |
| Finish-early 3: Kiro features (skills, hooks, mcp-server, Power, reviews, fixes) | 7 | 46.20 |
| Finish-early 4: judge pack (build, review, fix) | 3 | 36.21 |
| Finish-early 4b: playground (build, review) | 2 | 15.86 |
| Finish-early 5: polish (build, review, fix) | 3 | 22.12 |
| Total counted | 103 | 1090.27 |

## Facts whose only source is the ignored night plan

The night plan is the orchestrator's file `NIGHT-PLAN.md` in the `.worktrees/` folder. Git ignores that folder, so the plan is not in git and no file of the repository can check these facts. Each is marked unchecked.

- Orchestrated in one chat session: the night plan lists 91 runs started by the orchestrator in its table of workers. By name they are 17 builds, 5 spec writers, 22 fixers, 34 reviews and 2 bug fixes, with the rest as continuations and retries. [source: night plan] [unchecked: from the orchestrator's night plan]
- Rule for the night: run the reviewer on every spec and every built branch before merging, fix only its "Fix before merging" list, and review each branch at most twice. [source: night plan] [unchecked: from the orchestrator's night plan]
- Count from the night plan's table of runs: 34 review runs, 22 fixer runs, 5 spec writer runs, 17 build runs and 2 bug fix runs. The table lists 91 runs, and the rest are continuations and retries. [source: night plan] [unchecked: from the orchestrator's night plan]
- Two build reviews, of the Story dispenser and the Morning Paper, were pinned to Opus 5.5: 17.8 credits (4m 10s, 9 items) and 14.0 credits (3m 29s, 7 items). All other runs used the default model with no effort set. [source: night plan] [unchecked: from the orchestrator's night plan]
- Kiro throttled requests at about 23:00 UTC and again at about 23:15 UTC, and the deploy build and a Morning Paper review were cut off. Tony set the cap at three workers at once, counting builders, reviewers and fixers, with two if throttled again. A cut-off worker waits at least 2 minutes, then 4, then 8 before resuming. [source: night plan] [unchecked: from the orchestrator's night plan]
- Tony pressed Retry on one failed worker from the dashboard at about 22:58. Two retries followed, and one duplicate review of the Morning Paper spec was stopped at 23:05. No duplicate writer was found on any branch. [source: night plan] [unchecked: from the orchestrator's night plan]
- Workers were told not to start sub-agents, because those count against the cap and their credits cannot be counted. [source: night plan] [unchecked: from the orchestrator's night plan]
- Imported skills and saved rules: the night plan lists no imported skill used. It names saved rules applied (run `git status --short` before each commit, no AI attribution in commits, name the exact test command) and one not applied (reviewers on Opus). [source: night plan] [unchecked: from the orchestrator's night plan]
- Pinned runs (Opus 5.5, the only pinned model): the Morning Paper build review, 14.0 credits, 7 fix items; the Story dispenser build review, 17.8 credits, 9 fix items. Every other run used `auto`. [source: night plan] [unchecked: from the orchestrator's night plan]
- Not counted, because the tools cannot read them: 21 runs started by workers rather than by the orchestrator (the stage 3 builder started 8 sub-builders; six reviewers started 13 read-only helpers), and the orchestrator's own turns. The true total is higher than 1090.27. The dashboard's usage view has the full figure. [source: night plan] [unchecked: from the orchestrator's night plan]
