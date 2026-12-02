---
name: start-third-app
description: Start a third Tickertape app by writing its spec the way this repo writes specs, in the right folders. Use when asked to plan, spec or begin a new app on the kit, next to the Story dispenser and the Morning Paper.
---

# Start a third app

The first two apps are the Story dispenser (`apps/stories/`) and the Morning Paper (`apps/brief/`). A third app starts the same way: with a written spec, before any code. This skill ends at the written spec.

## Read first

Read these in full, in this order:

1. `.kiro/steering/specs.md`: how specs are written here.
2. `.kiro/steering/structure.md`: where things live.
3. `.kiro/steering/tech.md`: the stack and what the apps must not do.
4. `.kiro/steering/roadmap.md`: what Tony has decided. Do not contradict it.
5. `.kiro/steering/writing-style.md`: the voice for all text.

Then read `.kiro/specs/story-dispenser/` start to finish, and look at `.kiro/specs/component-library/` for the pieces the app can use. Use the `compose-receipt` skill to learn the pieces.

## Folder rules

These come from `.kiro/steering/structure.md`.

- The app lives in `apps/<name>/`, as the workspace package `@tickertape/app-<name>`. `apps/stories/package.json` is the shape to copy.
- It imports the kit by package name (`@tickertape/core`, `@tickertape/web`, `@tickertape/deploy`), as an outside developer would. It never reaches into a kit folder by path.
- Its receipt-building code lives in `apps/<name>/src/receipt/`. See `apps/stories/src/receipt/` for the shape.
- It keeps its saved settings under its own name, because the apps share one web address. The deploy package gives the key and cache names.
- It never fetches text or assets when it runs. Everything is bundled.
- Do not touch `kit/`, `story-library/` or `site/` from the app's spec. If the app needs a kit change, say so in the spec and name which spec makes it.

## The spec's files

Write a new folder, `.kiro/specs/<name>/`, with four files:

- `requirements.md`: an introduction, a glossary, then numbered requirements. Each has a user story and numbered acceptance criteria in EARS form ("WHEN ..., THE SYSTEM SHALL ..."). End with a table of the roadmap's answers for this app, each matched to a requirement number.
- `design.md`: an overview, research from reading the real code, the architecture, the components and interfaces, and numbered correctness properties. Each property names the requirement it checks.
- `tasks.md`: an overview, the task list, notes, and a JSON task dependency graph. Test sub-tasks come before the code they test. Each task names its requirements. Checkpoints run the full test command. The last task writes a record in `records/`.
- `.config.kiro`: JSON with a fresh `specId` (a new UUID), `workflowType` `requirements-first` and `specType` `feature`.

Copy the shape of `.kiro/specs/story-dispenser/requirements.md`, `.kiro/specs/story-dispenser/design.md` and `.kiro/specs/story-dispenser/tasks.md`. A short app can have shorter files, but never fewer parts.

## Spec rules

These are the rules of `.kiro/steering/specs.md`.

- Tests come before the code they test.
- Every property in a design names the requirement it checks. Its test is named after the property.
- Parts that don't depend on each other get one task each.
- A task is done only when the full test command passes. That command is `pnpm test`.

Also: use only names that exist. Read `kit/core/src/index.ts` and `kit/core/src/components/index.ts` for the kit's functions and pieces. If the spec needs one that does not exist, say which spec adds it.

## Where to stop

- Stop when the four files are written. Run `pnpm test` and say what it printed.
- Do not build the app, deploy it, or add it to the site in this step.
- Do not edit `.kiro/steering/roadmap.md`. If the roadmap needs a line for the new app, tell Tony and leave the file alone.
- If the idea is not clear enough to write numbered requirements, stop and list what you need to know.
