# Requirements Document

## Introduction

This spec adds two Kiro skills and two agent hooks to the repo. It is the first half of stage 11 in `.kiro/steering/roadmap.md`. The `mcp-server` and the Power come later, in other specs.

- **Skill one, `compose-receipt`.** It teaches an agent to build a receipt document from the kit's pieces and parts, check it with the kit, and look at it as a picture.
- **Skill two, `start-third-app`.** It teaches an agent to start a third app by writing its spec the way this repo writes specs.
- **Hook one.** When the last task of a spec is ticked, the reviewer agent reviews the spec's branch.
- **Hook two.** When a file under `kit/core`, `kit/web` or `kit/deploy` is saved, that package's tests run.

Kiro's own documentation sets the file formats. Skills: https://kiro.dev/docs/skills/. Hooks: https://kiro.dev/docs/hooks/, https://kiro.dev/docs/hooks/types/ and https://kiro.dev/docs/ide/whats-new-v1/hooks/. A skill is a folder under `.kiro/skills/` that holds a `SKILL.md` with `name` and `description` in its frontmatter. A hook is a JSON file under `.kiro/hooks/` with `version` `v1` and a `hooks` list.

Conventions used in this document:

- A piece is a component of `kit/core/src/components/`. A part is a standard Part of `kit/core/src/parts/`.
- Every claim a skill makes about the repo is checked by a test. A skill never names a piece, option, command or path that does not exist.
- Tests need no network, no browser and no model.

## Glossary

- **Skill**: A folder `.kiro/skills/<name>/` with a `SKILL.md`.
- **Frontmatter**: The block between the two `---` lines at the top of `SKILL.md`.
- **Hook_File**: A JSON file in `.kiro/hooks/`.
- **Worked_Example**: The JSON receipt document in `.kiro/skills/compose-receipt/references/example-receipt.json`.
- **Preview_Script**: `kit/core/scripts/render-document.ts`, run with `pnpm receipt:preview`.
- **Hook_Script**: `.kiro/hooks/test-kit-package.mjs`.

## Requirements

### Requirement 1: Skills in the format Kiro reads

**User Story:** As a developer who opens this repo in Kiro, I want the skills to load, so that an agent can use them without setup.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide the skills `compose-receipt` and `start-third-app`, each as `.kiro/skills/<name>/SKILL.md`.
2. THE Frontmatter of each skill SHALL hold `name` and `description`. `name` SHALL equal the folder name, use only lower case letters, digits and hyphens, and be at most 64 characters. `description` SHALL be at most 1024 characters and say when to use the skill.
3. THE SYSTEM SHALL keep each `SKILL.md` under 400 lines and put long material in the skill's `references/` folder.
4. THE text of each skill SHALL follow `.kiro/steering/writing-style.md`: short sentences, no em dashes, no exclamation marks.

### Requirement 2: The skill that composes a receipt

**User Story:** As an agent asked for a receipt, I want the real piece and part names with their options, so that I write a document that validates the first time.

#### Acceptance Criteria

1. THE `compose-receipt` skill SHALL list every piece in `COMPONENTS` (`kit/core/src/components/index.ts`) under its own heading, and no other piece. Under each heading it SHALL list exactly the options of that piece, with kind and limits.
2. THE skill SHALL list the standard parts it tells an agent to use, and each SHALL be a part of `standardRegistry`.
3. THE skill SHALL give the steps in order: write the document, expand it with `componentParts` and `contextFor`, check the result with `validate`, lay it out with `layout`, and look at it with `pnpm receipt:preview`. Each function it names SHALL be exported by `kit/core/src/index.ts`.
4. THE skill SHALL name the skins (`everydaySkin`, `halloweenSkin`) and the two paper widths (58 mm and 80 mm) and say that a piece never changes a column count.
5. THE Worked_Example SHALL be a JSON receipt document that uses at least five pieces and at least two standard parts. WHEN it is expanded, validated and laid out at 58 mm and 80 mm, in both skins, every step SHALL succeed.
6. THE skill SHALL tell the agent to stop and report when `validate` or `layout` fails, and to quote the message. It SHALL tell the agent never to edit `kit/` to make a document pass.

### Requirement 3: The preview command

**User Story:** As an agent or a developer, I want one command that turns a document file into a picture, so that I can look at a receipt without a printer or a browser.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm receipt:preview <file> [outDir]`, which runs the Preview_Script. The script reads a JSON document from `<file>`.
2. THE Preview_Script SHALL expand the document with `componentParts(everydaySkin)` and the context of the paper, validate it, lay it out and render it. It SHALL write `receipt-58mm.png` and `receipt-80mm.png` to `outDir`, which defaults to `kit/core/out/preview/`, and print the path and size of each.
3. WHEN the file is missing, is not JSON, or does not validate, THE Preview_Script SHALL write no picture, print one message that says what happened and what to do, and exit with a non-zero code.
4. THE Preview_Script SHALL use no network and no clock, so the same file gives the same bytes.

### Requirement 4: The skill that starts a third app

**User Story:** As an agent asked to start a third app, I want the repo's own way of writing a spec, so that the new app starts the way the first two did.

#### Acceptance Criteria

1. THE `start-third-app` skill SHALL tell the agent to read `.kiro/steering/specs.md`, `.kiro/steering/structure.md`, `.kiro/steering/tech.md` and `.kiro/steering/roadmap.md` first.
2. THE skill SHALL name the folder rules of `.kiro/steering/structure.md`: the app lives in `apps/<name>/`, imports the kit by package name, keeps receipt-building code in `src/receipt/`, and keeps saved settings under its own name.
3. THE skill SHALL describe the spec's four files (`requirements.md`, `design.md`, `tasks.md`, `.config.kiro`) and point to `.kiro/specs/story-dispenser/` as the shape to copy.
4. THE skill SHALL state the spec rules of `.kiro/steering/specs.md`: tests come before the code, each property names its requirement, independent parts get one task each, and a task is done when the full test command passes.
5. THE skill SHALL stop at the written spec. It SHALL NOT tell the agent to build the app, deploy it or edit the roadmap.
6. EVERY path, command and package name the skill gives SHALL exist in the repo. A path that the new app will create SHALL be written with `<name>` in it, and is not checked.

### Requirement 5: Agent hooks

**User Story:** As Tony, I want the repo to check its own work when a spec is finished or a kit file is saved, so that a break shows up at once.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide the Hook_File `.kiro/hooks/review-finished-spec.json`. It SHALL have `version` `v1`, one hook with the trigger `PostTaskExec` and an `agent` action. The prompt SHALL tell the agent: read `tasks.md` of the spec just worked on; if any task is still unticked, do nothing; if every task is ticked, run the `reviewer` agent defined in `.kiro/agents/reviewer.md` on the branch that is checked out, with that spec's folder, and report its list.
2. THE SYSTEM SHALL provide the Hook_File `.kiro/hooks/test-kit-on-save.json`. It SHALL have `version` `v1`, one hook with the trigger `PostFileSave`, a `matcher` that matches a `.ts` file under `kit/core/`, `kit/web/` or `kit/deploy/` and nothing else, and a `command` action that runs the Hook_Script with the saved file's path (`{{filePath}}`).
3. THE Hook_Script SHALL work out the package from the path, run `pnpm exec vitest run kit/<package>/` from the repo root, and exit with the code of that run. WHEN the path is not under one of the three packages, it SHALL run nothing and exit with 0. WHEN the run fails, it SHALL write the output to stderr, so that Kiro hands it to the agent.
4. THE Hook_Script SHALL have a dry run (`--print`) that prints the command it would run and runs nothing.
5. EVERY command, script file and agent file that a Hook_File names SHALL exist in the repo. The existing hook `.kiro/hooks/test-after-task.json` SHALL stay as it is.

### Requirement 6: Tests

**User Story:** As Tony, I want the skills and hooks tested like code, so that a rename in the kit breaks a test and not a skill.

#### Acceptance Criteria

1. THE SYSTEM SHALL test Requirements 1 to 5 as set out in the design. No test SHALL be weakened, skipped or removed.
2. THE SYSTEM SHALL record the Kiro documentation pages used in the stage record, `records/2026-12-02-kiro-skills-hooks.md`.

## Roadmap answers and where they are met

| Roadmap answer | Requirement |
| --- | --- |
| Stage 11: a skill that composes a receipt from the kit's parts | 1, 2, 3 |
| Stage 11: a skill that starts a third app by writing its spec | 1, 4 |
| Finish-early list item 3: one or two agent hooks that do real work (run the reviewer when a spec's last task is ticked; run a package's tests on save) | 5 |
| Finish-early list item 3: the `mcp-server` and the Power come later | Not in this spec |
