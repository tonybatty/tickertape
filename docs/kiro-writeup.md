# How Kiro was used to build Tickertape

This is the write-up for the Kiroween 2026 hackathon. Each claim links to the file in this repository that shows it. The facts come from [the facts file](write-up-facts.md), the [records](../records) and the repository. Where the repository does not say, this write-up says "not recorded" or leaves the part out. Parts that Tony writes himself are empty and marked.

## What Tickertape does

- Tickertape is a kit that prints from a web page to thermal receipt printers. A page describes a receipt as a document, the kit lays it out for the paper, draws it in dots and sends the dots to the printer over USB. It is in [`kit/`](../kit) and described in [the README](../README.md).
- The Story dispenser prints a short public domain story as a receipt, sized to read in one, three or five minutes. It is in [`apps/stories`](../apps/stories), and the stories are in [`story-library`](../story-library).
- The Morning Paper prints a small paper for the day: weather, news, to-dos, a sudoku and a short story. It has a Halloween look called the Daily Haunt. It is in [`apps/brief`](../apps/brief).
- Both apps work with no printer, on a screen printer drawn in the page. The site in [`site/`](../site) prints a hello receipt and links to both apps.
- Nothing has run on a real printer yet. The first real print is Tony's, and it is not done. See [the first print record](../records/2026-12-02-first-print-prep.md) and [the night record](../records/2026-12-02-night-build.md).

## The unattended night

Kiro Crew ran the unattended nights. Kiro Crew starts the agents and records each run in a usage ledger. The runs below are from its usage ledger and saved run states, not from memory. [The run audit](../records/2026-12-03-run-audit.md) lists every run.

- The night of 1 to 2 December had 112 runs in the ledger, which made 118 finishes because 6 runs were continued. The night record says 103 runs. The ledger is right: it is written by the gateway when each run ends, and the 103 came from the workers' own completion reports. See [the audit](../records/2026-12-03-run-audit.md), [the night record](../records/2026-12-02-night-build.md) and [the facts file](write-up-facts.md).
- Credits: the ledger says 1070.68 and the night record says 1090.27. The ledger figure is the one to use. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `kirocrew`, Kiro Crew's default agent, on backend `kas` (provider `acp`), model `auto`: 43 runs. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `reviewer` on backend `kas` (provider `acp`), model `auto`: 37 runs. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `kirocrew-worker` on backend `kas` (provider `acp`), model `auto`: 30 runs. See [the audit](../records/2026-12-03-run-audit.md).
- Agent `reviewer` on backend `kas` (provider `acp`), model `claude-opus-5.5`: 2 runs. These are the only runs that asked for a model other than `auto`. See [the audit](../records/2026-12-03-run-audit.md).
- The ledger does not record which model `auto` resolved to, so that is not recorded. It also keeps who started a run only in the saved run state, and for 107 of the 112 runs that state is gone, so who started them is not recorded. See [the audit](../records/2026-12-03-run-audit.md).
- The night of 2 to 3 December had no finished run in the ledger when it was read. Three runs were going, all agent `kirocrew-worker` on `kas`, model asked `auto`, started by the orchestrator chat. Counts for that night are not in this write-up. See [the audit](../records/2026-12-03-run-audit.md).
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

Each property in a design is tagged `// Feature: <spec>, Property <n>` in its test, and the tags are counted in [the facts file](write-up-facts.md). These are findings the records name. Where a record does not say which test found a bug, this write-up does not say either.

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
- Receipt document: the record does not say which property found what, so nothing is claimed. See [the receipt document record](../records/2026-12-01-receipt-document.md).

## Kiro IDE, CLI, Web and Crew

- Kiro Crew ran the build, as the run records show. See [the run audit](../records/2026-12-03-run-audit.md).
- No record in the repository says the Kiro IDE, CLI or Web was used, so none is claimed. Hooks, the Power and the mcp-server were never loaded in a live Kiro session, which is what the IDE would give. See [the hooks record](../records/2026-12-02-kiro-skills-hooks.md) and [the Power record](../records/2026-12-02-power.md).
- No comparison of the products is recorded in [the facts file](write-up-facts.md), so none is made here.

## Custom agents

- One custom agent was written, the reviewer. See [the agent file](../.kiro/agents/reviewer.md) and [the reviewer part above](#the-reviewer-agent).
- The agent was added in commit `59307b5` and rewritten in commit `385a870`. See [the agent file](../.kiro/agents/reviewer.md).
- The `kirocrew-worker` agent ran the builders. The run counts are in [the run audit](../records/2026-12-03-run-audit.md).

## Agent hooks

- Three hooks are in [`.kiro/hooks`](../.kiro/hooks). One runs `pnpm test` after a spec task, in [`test-after-task.json`](../.kiro/hooks/test-after-task.json). One runs the tests of a kit package when a `.ts` file there is saved, in [`test-kit-on-save.json`](../.kiro/hooks/test-kit-on-save.json). One asks the reviewer to review the branch when every task of a spec is ticked, in [`review-finished-spec.json`](../.kiro/hooks/review-finished-spec.json).
- None has fired in a live Kiro session, and the hook command's payload field names are guesses. The tests check the files, not the behaviour. How much the hooks helped is therefore not recorded. See [the hooks record](../records/2026-12-02-kiro-skills-hooks.md) and [the night record](../records/2026-12-02-night-build.md).

## Spec-driven development

- [`.kiro/specs`](../.kiro/specs) holds one folder for each piece of work, each with requirements, design, tasks and `.config.kiro`. The facts file gives the count. See [the facts file](write-up-facts.md).
- Requirements use EARS wording. Each design property names the requirement it checks. Test tasks come before code, and a task is done only when the full test command passes. See [`.kiro/steering/specs.md`](../.kiro/steering/specs.md) and [an example spec](../.kiro/specs/judge-pack-links/requirements.md).
- Specs for the unattended runs end with a stage record task, a checkpoint that runs `pnpm test` and a JSON task dependency graph. See [an example task list](../.kiro/specs/power/tasks.md).
- The night record says every spec was reviewed by the reviewer before it was built on, at most twice. See [the night record](../records/2026-12-02-night-build.md).
- No comparison with building without specs is recorded in [the facts file](write-up-facts.md), so none is claimed here.

## Steering docs

- [`.kiro/steering`](../.kiro/steering) holds the hackathon rules, the product, structure and tech notes, the rules for specs, receipt design, writing style, safety, the unattended rules, the release check and the roadmap. See [the facts file](write-up-facts.md).
- Some files are always included, such as [`unattended.md`](../.kiro/steering/unattended.md) and [`writing-style.md`](../.kiro/steering/writing-style.md). [`receipt-design.md`](../.kiro/steering/receipt-design.md) and [`safety.md`](../.kiro/steering/safety.md) apply to matching files. [`release-check.md`](../.kiro/steering/release-check.md) is manual.
- Which steering strategy mattered most is not recorded in [the facts file](write-up-facts.md).

## MCP

- [`kit/mcp-server`](../kit/mcp-server) is a stdio server with two tools, `check_document` and `preview_document`. A test starts it with the SDK's client. See [the mcp-server record](../records/2026-12-02-mcp-server.md).
- It is not registered in `.kiro/settings/mcp.json`, because a host policy blocked an agent from writing that file, and no live Kiro session has loaded it. What it enabled is therefore not recorded. See [the mcp-server record](../records/2026-12-02-mcp-server.md) and [the night record](../records/2026-12-02-night-build.md).

## Property-based testing

- The tests use fast-check. The code holds 264 `// Feature: <spec>, Property <n>` tags across 15 specs, counted at the commit the facts file names. See [the facts file](write-up-facts.md).
- The bugs they caught are in [the part above](#the-real-bugs-the-property-tests-caught). The reviewer agent requires at least 100 cases for each property test, in [its rules](../.kiro/agents/reviewer.md).
- Which requirements had a property test: every design property names its requirement, so the requirement lists are in each spec's `design.md`. See [the receipt layout design](../.kiro/specs/receipt-layout/design.md) for an example.
- Which issues a unit test would have missed is not recorded for any single bug in [the facts file](write-up-facts.md), so no such claim is made.

## Kiro powers

- [`kit/power`](../kit/power) is a Kiro Power. It holds `plugin.json`, `mcp.json`, `INSTRUCTIONS.md` and copies of the two skills. It adds no new code, and 17 tests check its files. See [the Power record](../records/2026-12-02-power.md).
- It has not been installed in a live Kiro session. See [the Power record](../records/2026-12-02-power.md).
- Two skills, `compose-receipt` and `start-third-app`, are in [`.kiro/skills`](../.kiro/skills). Tests check the skill text against the kit's list of pieces. See [the skills record](../records/2026-12-02-kiro-skills-hooks.md).

## Category

- The entry is in the Skeleton Crew category: the repository holds the kit and two apps in separate folders, `apps/stories` and `apps/brief`. See [the README](../README.md) and [the hackathon rules](../.kiro/steering/hackathon-rules.md).

## Bonus category

(Tony writes this)

## Outside help

(Tony writes this)

## Other tools

(Tony writes this)
