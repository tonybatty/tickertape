# How Kiro was used to build Tickertape

This is the write-up for the Kiroween 2026 hackathon. Each claim links to the file in this repository that shows it. The facts come from [the facts file](write-up-facts.md), the [records](../records) and the repository. The three sections at the end are Tony's.

Video: [Tickertape on YouTube](https://youtu.be/-6_UsmNL_dw).

## Summary for judges

Tickertape is a kit that prints web pages on thermal receipt printers, and two apps built on it, a Story dispenser and a Morning Paper. It was built from 30 November to 4 December 2026 with 469 commits, 99 spec folders and 353 properties, each piece going spec first, then tests, then code. Tony states that the Kiro IDE was used for the early planning and the first specs. Kiro Crew then ran the unattended nights and the rounds of 3 December and 4 December, with a reviewer agent that checked each piece before it merged. See [the facts file](write-up-facts.md) for the counts and [the records](../records) for every run.

Every Kiro feature, what it did, the file that shows it, and whether it ran, as [the facts file](write-up-facts.md) records it:

| Feature | What it did | File | Ran |
| --- | --- | --- | --- |
| Specs | One folder for each piece of work, with EARS requirements, a design with correctness properties and a task list. Builders followed each task list in order. | [receipt-document requirements](../.kiro/specs/receipt-document/requirements.md), [night record](../records/2026-12-02-night-build.md) | ran live |
| Steering | Eleven rules files that every builder read first: the hackathon rules, the specs rules, the unattended rules and the style. | [unattended rules](../.kiro/steering/unattended.md), [night record](../records/2026-12-02-night-build.md) | ran live |
| Hooks | Three hooks: run the tests after a task, run a kit package's tests on save, ask for a review when a spec is finished. | [test-after-task](../.kiro/hooks/test-after-task.json), [hooks record](../records/2026-12-02-kiro-skills-hooks.md) | built, not yet run |
| Reviewer agent | A custom agent that reviewed each spec and each built branch before it merged, with no write tool. | [agent file](../.kiro/agents/reviewer.md), [run audit](../records/2026-12-03-run-audit.md) | ran live |
| Skills | Two skills, `compose-receipt` and `start-third-app`, that tell an agent how to write a receipt and start a third app. | [compose-receipt](../.kiro/skills/compose-receipt/SKILL.md), [skills record](../records/2026-12-02-kiro-skills-hooks.md) | built, not yet run |
| MCP server | A stdio server with two tools, `check_document` and `preview_document`. A test starts it with the SDK's client. | [mcp-server](../kit/mcp-server), [mcp-server record](../records/2026-12-02-mcp-server.md) | built, not yet run |
| Power | A Kiro Power that packs the MCP server and the two skills. | [power](../kit/power), [Power record](../records/2026-12-02-power.md) | built, not yet run |
| Kiro Crew | Started the agents for the unattended nights and the rounds of 3 December, and wrote the usage ledger. | [run audit](../records/2026-12-03-run-audit.md), [night 2 record](../records/2026-12-03-night-build-2.md) | ran live |

"Ran live" means a record or the run audit shows it running. "Built, not yet run" means the files and their tests exist and no record shows a live Kiro session loading them. See [the run audit](../records/2026-12-03-run-audit.md) for the runs.

## What Tickertape does

- Tickertape is a kit that prints from a web page to thermal receipt printers. A page describes a receipt as a document, the kit lays it out for the paper, draws it in dots and sends the dots to the printer over USB. It is in [`kit/`](../kit) and described in [the README](../README.md).
- The Story dispenser prints a short public domain story as a receipt, sized to read in one, three or five minutes. It is in [`apps/stories`](../apps/stories), and the stories are in [`story-library`](../story-library).
- The Morning Paper prints a small paper for the day: weather, news chosen to be gentle, what happened on this day, the sun times and dark hours, a riddle (one of 30 plain riddles) with its answer upside down at the foot, a sudoku and to-dos, with a switch for each part in a Sections list and a QR code that opens the Story dispenser. It has a Halloween look called the Daily Haunt, which adds the moon and a card of the day, and without it the paper has a saying of the day. The paper has no story in it. It is in [`apps/brief`](../apps/brief).
- The screen printer is drawn as a desktop thermal printer, and the paper comes down out of its slot. The look has a light and a dark variant. Connect a printer only connects, the keys choose a length and Print story or Print paper prints. A known printer is recognised, and for any other the page asks which paper it holds. On real paper each receipt has a 5 mm head and a 20 mm tail. A page opened with `?print=now` prints by itself, and Kiro Crew has a schedule that opens the Morning Paper each morning and a story at bedtime. See [the facts file](write-up-facts.md).
- Both apps work with no printer, on a screen printer drawn in the page. The site in [`site/`](../site) prints a hello receipt and links to both apps.
- The Story dispenser and the Daily Haunt printed on a real MUNBYN 80 mm printer from Chrome on macOS on 3 December 2026. This is Tony's statement, and no record file proves it. See [the round 7b record](../records/2026-12-03-round-7b.md), which says Tony reports what the MUNBYN printed. The MUNBYN USB IDs are still a TODO in [`kit/web/src/known-printers.ts`](../kit/web/src/known-printers.ts), so that printer is recognised by the name it reports. The first print preparation is in [its record](../records/2026-12-02-first-print-prep.md).

## The unattended night

Kiro Crew ran the unattended nights. Kiro Crew starts the agents and records each run in a usage ledger. The runs below are from its usage ledger and saved run states, not from memory. [The run audit](../records/2026-12-03-run-audit.md) lists every run.

- The night of 1 to 2 December had 112 runs in the ledger, which made 118 finishes because 6 runs were continued. The night record says 103 runs. The ledger is right: it is written by the gateway when each run ends, and the 103 came from the workers' own completion reports. See [the audit](../records/2026-12-03-run-audit.md), [the night record](../records/2026-12-02-night-build.md) and [the facts file](write-up-facts.md).
- Credits: the ledger says 1070.68 and the night record says 1090.27. The ledger figure is the one to use. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `kirocrew`, Kiro Crew's default agent, on backend `kas` (provider `acp`), model `auto`: 43 runs. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `reviewer` on backend `kas` (provider `acp`), model `auto`: 37 runs. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `kirocrew-worker` on backend `kas` (provider `acp`), model `auto`: 30 runs. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `reviewer` on backend `kas` (provider `acp`), model `claude-opus-5.5`: 2 runs. These are the only runs that asked for a model other than `auto`. See [the audit](../records/2026-12-03-run-audit.md).
- The ledger does not record which model `auto` resolved to, so that is not recorded. It also keeps who started a run only in the saved run state, and for 107 of the 112 runs that state is gone, so who started them is not recorded. See [the audit](../records/2026-12-03-run-audit.md).
- The audit was read at about 01:00 UTC on 3 December, before any run of the second night had finished, so it lists none for that night. The night 2 record gives the ledger's credits for the whole of 3 December. See [the audit](../records/2026-12-03-run-audit.md) and [the night 2 record](../records/2026-12-03-night-build-2.md).
- What was done in chat with Tony and what unattended: the roadmap, the cut order, the rules for pushing and merging and the hackathon rules were set in chat. The component library, deploy workflow, story library, Dark tales, browser printing, stub additions, Story dispenser, Morning Paper and site were built unattended on the night of 1 to 2 December, each from its spec. See [the facts file](write-up-facts.md) and [the night record](../records/2026-12-02-night-build.md).
- The rules the unattended builders followed are in [`.kiro/steering/unattended.md`](../.kiro/steering/unattended.md): follow the task list in order, tests pass before every commit, never edit approved requirements or design, never weaken a test, never publish.
- Nothing was published or deployed, and no workflow was run. See [the night record](../records/2026-12-02-night-build.md).

## The reviewer agent

- The reviewer is a custom agent in [`.kiro/agents/reviewer.md`](../.kiro/agents/reviewer.md). It has the read and shell tools, no write tool, and a short list of shell commands it may run. Its rules say it changes no files and trusts no builder's report.
- It reviews either a spec or a built branch. For a branch it checks each task has code, each design property has a test, each property test runs at least 100 cases, no test was skipped or weakened and no dependency is missing from the spec. It ends with two lists, "Fix before merging" and "Can wait". See [the agent file](../.kiro/agents/reviewer.md).
- The ledger counts 39 reviewer runs in the night of 1 to 2 December, 37 on `auto` and 2 on `claude-opus-5.5`. See [the audit](../records/2026-12-03-run-audit.md).
- The night record says every spec and every built branch was reviewed before merging, at most twice. It also says the reviewer had no shell in this host, so the orchestrator ran `pnpm test`, the builds and the diffs for every review. See [the night record](../records/2026-12-02-night-build.md).
- The first review of raster encoding found two property tests at 50 runs, and they were raised to 100 in commit `c18be9e`. See [the facts file](write-up-facts.md).
- A reviewer of the design pass found that the laptop view of the Story dispenser still looked like a phone column on an empty page, and a fix round followed. A reviewer found the Daily Haunt look had never been photographed. See [the Story dispenser design record](../records/2026-12-02-design-pass-stories.md) and [the Morning Paper design record](../records/2026-12-02-design-pass-paper.md).
- A hook asks for the reviewer when every task of a spec is ticked, in [`.kiro/hooks/review-finished-spec.json`](../.kiro/hooks/review-finished-spec.json). It has not fired in a live Kiro session. See [the hooks record](../records/2026-12-02-kiro-skills-hooks.md).

## What surprised us

- The first taskrunner plan ran in an empty folder. Every task was blocked and nothing was invented. Later reviewers also looked in the plan folder and not the repository, and reported blockers that were not there. See [the receipt document record](../records/2026-12-01-receipt-document.md).
- The first unattended run of receipt layout ended with task 10 ticked and task 9 not built, and the run was marked incomplete. See [the receipt layout record](../records/2026-12-01-receipt-layout.md).
- A host safety rule blocked long shell commands with heredocs. It matched on text and not on intent, so builders wrote the same files with the file tool. See [the raster encoding record](../records/2026-12-01-raster-encoding.md) and [the story library record](../records/2026-12-01-story-library.md).
- The same kind of block stopped an agent from writing `.kiro/settings/mcp.json`, so the mcp-server is built and not registered. See [the mcp-server record](../records/2026-12-02-mcp-server.md).
- The design's estimate for the Morning Paper's length was 60 to 80 cm. Measured on the screen printer it was 28.0 to 34.9 cm. See [the Morning Paper record](../records/2026-12-02-morning-paper.md).
- The one minute shelf has no ghost story, so a Daily Haunt that picked only a ghost story would have left its story out every day. See [the Dark tales record](../records/2026-12-01-dark-tales.md) and [the night record](../records/2026-12-02-night-build.md).
- The kit puts a 40 dot blank margin left of each canvas, so a 384 dot receipt ran 24 px past a 390 px phone. See [the Story dispenser design record](../records/2026-12-02-design-pass-stories.md).
- Upper case from a role also changes a mark inside it: in the Halloween look a done tick prints as an `X`, which can read as "failed". See [the component library record](../records/2026-12-01-component-library.md) and [the night record](../records/2026-12-02-night-build.md).
- Vite 5 cannot load a workspace package of TypeScript source in its config file, and `vite preview` sends `Vary: Origin`, which made the offline test get a 504. See [the Story dispenser record](../records/2026-12-02-story-dispenser.md).
- Three bugs sat in code that had passed every earlier test, and the browser run found them. See [the prove apps record](../records/2026-12-02-prove-apps.md).

## The real bugs the property tests caught

Each property in a design is tagged `// Feature: <spec>, Property <n>` in its test, and the tags are counted in [the facts file](write-up-facts.md). These are findings the records name.

- Receipt layout: length budget reduction threw on documents with Variants, because a Variant's children had the same path as the full Part's children. It was fixed with a `contentPath` helper and a regression test. See [the receipt layout record](../records/2026-12-01-receipt-layout.md).
- Component library: a bar chart at 512 dots left 164 dots for the bars, over the 160 dot limit, because 512 is not a whole number of 12 dot cells. The generated "no black slab" check failed there. See [the component library record](../records/2026-12-01-component-library.md).
- Stub additions, Property 1: a size 2 line on paper narrower than one size 2 cell placed an item outside the content width. Such a line now keeps size 1. See [the stub additions record](../records/2026-12-02-stub-additions.md).
- Story dispenser, Properties 14 and 17: failed on long random stories, because a `textLine` takes at most 2,000 characters. A paragraph over 1,800 characters now splits into several lines. See [the Story dispenser record](../records/2026-12-02-story-dispenser.md).
- Morning Paper, Property 6: the design's short series for sun times was 4 minutes out at Reykjavik in March, past the 3 minutes allowed. The code now uses the NOAA formulas. See [the Morning Paper record](../records/2026-12-02-morning-paper.md).
- Morning Paper, Property 19: caught a Section with no marker when the sudoku was added. See [the Morning Paper record](../records/2026-12-02-morning-paper.md).
- Deploy workflow: the "two faults at once" property found that a missing manifest hides a bad manifest, and a missing `build.json` hides a wrong version. See [the deploy workflow record](../records/2026-12-01-deploy-workflow.md).
- Runs with more cases found more after the merges: a big-stub title of spaces only, found with 20,000 runs, and a ScreenPrinter line that spelled `null` and failed its own no-null check. See [the facts file](write-up-facts.md).
- Story supplement, Property 6: the check of every size set against the 12 dot rule caught the running head at 20 dots, where small capitals gave 11, so the running head is 23. See [the story supplement record](../records/2026-12-03-story-supplement.md).
- Not every finding came from a property test. The browser tests found a canvas that showed only its first 56 rows, and `pnpm prove` found three bugs in code that had passed all earlier tests: a Morning Paper that would have failed `pnpm deploy:check`, a service worker that never installed, and a Story dispenser that scrolled sideways by 186 px on a phone. See [the Morning Paper record](../records/2026-12-02-morning-paper.md) and [the prove apps record](../records/2026-12-02-prove-apps.md).
- Receipt document: the record does not say which property found what. See [the receipt document record](../records/2026-12-01-receipt-document.md).

## Night 2 and the rounds of 3 December

The same method ran again on 3 December: a spec first, tests before code, a review, then a merge after a full `pnpm test`, as [the spec rules](../.kiro/steering/specs.md) set out.

- Night 2, 2 to 3 December: eight jobs, all merged. They were ten small fixes, stories left out and ready to go public, this write-up and the README, the receipt look (typefaces, engravings, the broadsheet and Haunt papers), story pictures, printing on screen, new pages and two columns. Each job except the audit had its own spec. The Kiro Crew ledger shows 398.43 credits for 3 December at that point, all on model `auto`. See [the night 2 record](../records/2026-12-03-night-build-2.md).
- Round 3, 3 December: Property 18 failed about once in 43 runs because two checks in the test were wrong, and only the test changed. Five receipt fixes and two leftovers were merged. Riddles, tarot cards and sayings were built on a branch for Tony to read first. The round cost about 219 credits against a limit of 200. See [the round 3 record](../records/2026-12-03-round-3.md).
- Polish round: the Daily Haunt prints its tarot card on a normal day, printing on screen was reworked, and the details and layout groups were done. The ledger rose from 624.62 to 728.35 credits, about 104 against a limit of 230. See [the polish record](../records/2026-12-03-polish.md) and [the card priority spec](../.kiro/specs/haunt-card-priority/requirements.md).
- Finish-up round, 3 December: the test rules that would block publishing, calmer paper spacing, the page details, the README for judges, a tidy of the notice file, and this write-up. A full `pnpm test` gave 472 files and 3295 tests passed before Group 5 began. See [the finish-up record](../records/2026-12-03-finish-up.md) and [the paper calm spec](../.kiro/specs/paper-calm/requirements.md).
- Round 7 and round 7b, 3 and 4 December: the desktop printer and its downward feed, no flash between the pages, the print buttons, printer recognition and the paper question, real paper margins, the Sections switches, gentle news, no story in the Morning Paper and 30 plain riddles. The facts file lists them with their sources, and the README pictures were retaken from the finished build. See [the round 7 record](../records/2026-12-03-round-7.md), [the round 7b record](../records/2026-12-03-round-7b.md), [the overnight record](../records/2026-12-04-overnight.md) and [the facts file](write-up-facts.md).

## Kiro IDE, CLI, Web and Crew

- Tony states that the Kiro IDE was used for the early planning and the specs. The earliest files that show that work are the steering files in commit `2f7341b` on 30 November, such as [the product notes](../.kiro/steering/product.md) and [the rules for specs](../.kiro/steering/specs.md), and the first spec in commit `b366077` on 1 December, [receipt-document](../.kiro/specs/receipt-document/requirements.md). No record names the editor, so this rests on Tony's statement.
- Kiro Crew ran the unattended nights and the rounds of 3 December. The records are [the first night](../records/2026-12-02-night-build.md), [night 2](../records/2026-12-03-night-build-2.md), [round 3](../records/2026-12-03-round-3.md), [the polish round](../records/2026-12-03-polish.md) and [the finish-up round](../records/2026-12-03-finish-up.md), and [the run audit](../records/2026-12-03-run-audit.md) lists the runs.
- The hooks, the Power and the MCP server were never loaded in a live Kiro session, which is what the IDE would give. See [the hooks record](../records/2026-12-02-kiro-skills-hooks.md) and [the Power record](../records/2026-12-02-power.md).

## Custom agents

- One custom agent was written, the reviewer. See [the agent file](../.kiro/agents/reviewer.md) and [the reviewer part above](#the-reviewer-agent).
- The agent was added in commit `59307b5` and rewritten in commit `385a870`. See [the agent file](../.kiro/agents/reviewer.md).
- The `kirocrew-worker` agent ran the builders. The run counts are in [the run audit](../records/2026-12-03-run-audit.md).

## Agent hooks

- Three hooks are in [`.kiro/hooks`](../.kiro/hooks). One runs `pnpm test` after a spec task, in [`test-after-task.json`](../.kiro/hooks/test-after-task.json). One runs the tests of a kit package when a `.ts` file there is saved, in [`test-kit-on-save.json`](../.kiro/hooks/test-kit-on-save.json). One asks the reviewer to review the branch when every task of a spec is ticked, in [`review-finished-spec.json`](../.kiro/hooks/review-finished-spec.json).
- None has fired in a live Kiro session, and the hook command's payload field names are guesses. The tests check the files, not the behaviour. See [the hooks record](../records/2026-12-02-kiro-skills-hooks.md) and [the night record](../records/2026-12-02-night-build.md).

## Spec-driven development

- [`.kiro/specs`](../.kiro/specs) holds one folder for each piece of work, each with requirements, design, tasks and `.config.kiro`. The facts file gives the count. See [the facts file](write-up-facts.md).
- Requirements use EARS wording. Each design property names the requirement it checks. Test tasks come before code, and a task is done only when the full test command passes. See [`.kiro/steering/specs.md`](../.kiro/steering/specs.md) and [an example spec](../.kiro/specs/judge-pack-links/requirements.md).
- Specs for the unattended runs end with a stage record task, a checkpoint that runs `pnpm test` and a JSON task dependency graph. See [an example task list](../.kiro/specs/power/tasks.md).
- The night record says every spec was reviewed by the reviewer before it was built on, at most twice. See [the night record](../records/2026-12-02-night-build.md).

## Steering docs

- [`.kiro/steering`](../.kiro/steering) holds the hackathon rules, the product, structure and tech notes, the rules for specs, receipt design, writing style, safety, the unattended rules, the release check and the roadmap. See [the facts file](write-up-facts.md).
- Some files are always included, such as [`unattended.md`](../.kiro/steering/unattended.md) and [`writing-style.md`](../.kiro/steering/writing-style.md). [`receipt-design.md`](../.kiro/steering/receipt-design.md) and [`safety.md`](../.kiro/steering/safety.md) apply to matching files. [`release-check.md`](../.kiro/steering/release-check.md) is manual.

## MCP

- [`kit/mcp-server`](../kit/mcp-server) is a stdio server with two tools, `check_document` and `preview_document`. A test starts it with the SDK's client. See [the mcp-server record](../records/2026-12-02-mcp-server.md).
- It is not registered in `.kiro/settings/mcp.json`, because a host policy blocked an agent from writing that file, and no live Kiro session has loaded it. See [the mcp-server record](../records/2026-12-02-mcp-server.md) and [the night record](../records/2026-12-02-night-build.md).

## Property-based testing

- The tests use fast-check. The code holds 353 `// Feature: <spec>, Property <n>` tags across 36 specs, counted at commit `b4eaeeb`. See [the facts file](write-up-facts.md).
- The bugs they caught are in [the part above](#the-real-bugs-the-property-tests-caught). The reviewer agent requires at least 100 cases for each property test, in [its rules](../.kiro/agents/reviewer.md).
- Which requirements had a property test: every design property names its requirement, so the requirement lists are in each spec's `design.md`. See [the receipt layout design](../.kiro/specs/receipt-layout/design.md) for an example.

## Kiro powers

- [`kit/power`](../kit/power) is a Kiro Power. It holds `plugin.json`, `mcp.json`, `INSTRUCTIONS.md` and copies of the two skills. It adds no new code, and 17 tests check its files. See [the Power record](../records/2026-12-02-power.md).
- It has not been installed in a live Kiro session. See [the Power record](../records/2026-12-02-power.md).
- Two skills, `compose-receipt` and `start-third-app`, are in [`.kiro/skills`](../.kiro/skills). Tests check the skill text against the kit's list of pieces. See [the skills record](../records/2026-12-02-kiro-skills-hooks.md).

## Picture credits

- The picture at the top of the README, `docs/images/tickertape-readme-hero-1600x800.png`, was made by Codex outside Kiro, from Tony's own photo of his printer, with a generated backdrop. See [the NOTICE file](../NOTICE).

## Category

- The entry is in the Skeleton Crew category: the repository holds the kit and two apps in separate folders, `apps/stories` and `apps/brief`. See [the README](../README.md) and [the hackathon rules](../.kiro/steering/hackathon-rules.md).

## Bonus category

(Tony writes this)

## Outside help

(Tony writes this)

## Other tools

(Tony writes this)
