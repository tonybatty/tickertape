# Design Document

## Overview

Two skills, two hooks, one script for the preview and one for the save hook. Nothing in `kit/core/src/` changes. The tests live in `kit/core/test/kiro/`, and read the files from the repo root.

```
.kiro/skills/compose-receipt/SKILL.md
.kiro/skills/compose-receipt/references/example-receipt.json
.kiro/skills/start-third-app/SKILL.md
.kiro/hooks/review-finished-spec.json
.kiro/hooks/test-kit-on-save.json
.kiro/hooks/test-kit-package.mjs
kit/core/scripts/render-document.ts      (pnpm receipt:preview)
kit/core/test/kiro/*.test.ts
```

## Research

Facts from Kiro's documentation, read on 2 December 2026.

1. **Skills** (https://kiro.dev/docs/skills/). A skill is a folder with a `SKILL.md`. The frontmatter needs `name` (must match the folder, lower case letters, digits and hyphens, at most 64 characters) and `description` (at most 1024 characters, says when to use it). Workspace skills live in `.kiro/skills/`. Optional `references/`, `scripts/` and `assets/` folders are loaded only when the instructions point to them.
2. **Hooks** (https://kiro.dev/docs/hooks/). A Hook_File is JSON in `.kiro/hooks/`. It has `version` `v1` and a `hooks` list. Each hook has `name`, `trigger`, an optional `matcher`, and `action` with `type` `command` (needs `command`) or `agent` (needs `prompt`). `timeout` is in seconds. A command exits 0 to succeed. Any other code sends stderr to the agent.
3. **Triggers** (https://kiro.dev/docs/hooks/types/ and https://kiro.dev/docs/ide/whats-new-v1/hooks/). The PascalCase names are `SessionStart`, `Stop`, `UserPromptSubmit`, `PreTaskExec`, `PostTaskExec`, `PreToolUse`, `PostToolUse`, `PostFileCreate`, `PostFileSave` and `PostFileDelete`. A file trigger's matcher is a regex on the file path. `{{filePath}}` is available to a command on a file trigger. An agent action injects a prompt and cannot block.
4. **The repo already has one hook**, `.kiro/hooks/test-after-task.json` (`PostTaskExec`, command). The new Hook_Files follow its shape.
5. **The kit's names.** `COMPONENTS` in `kit/core/src/components/index.ts` lists ten pieces. Each has `options` with `name`, `kind`, `required`, `min`, `max` and `values`. `kit/core/src/index.ts` exports `expand`, `validate`, `layout`, `render`, `componentParts`, `contextFor`, `everydaySkin`, `halloweenSkin`, `standardRegistry`, `CURRENT_VERSION`, `PROFILE_58MM` and `PROFILE_80MM`.
6. **Apps** build receipts with `expand(doc, componentParts(everydaySkin), standardRegistry, undefined, context)` where `context` comes from `contextFor(printer)` (`apps/stories/src/receipt/index.ts`). The expanded document is made of standard parts, so `validate(expanded, standardRegistry)` is the check.
7. **The sample script** `kit/core/scripts/render-sample.ts` shows the shape of a script that writes PNGs in Node with no browser. The Preview_Script copies that shape.
8. **Root `vitest.config.ts`** picks up every `*.test.ts` and excludes `.worktrees/`, so tests in `kit/core/test/kiro/` run in `pnpm test`.

## Components and Interfaces

### Skills (Requirements 1, 2, 4)

`SKILL.md` has this order. `compose-receipt`: when to use it, the five steps, the pieces (one `### \`name\`` heading each, then one bullet `- \`option\`: kind, limits, required or optional` for each option), the standard parts, the skins and widths, the rules. `start-third-app`: when to use it, what to read, the folder rules, the four spec files, the spec rules, where to stop.

The pieces section is the part a test checks line by line, so its form is fixed: a heading `### \`<piece>\`` and bullets that start with `- \`<option>\``.

### Preview script (Requirement 3)

`kit/core/scripts/render-document.ts` exports `previewDocument(text: string)`, which returns `{ ok: true, pictures: { file, bitmap }[] }` or `{ ok: false, message }`, and runs the file work only when called as a script. Steps: `JSON.parse`, `expand` with `componentParts(everydaySkin)` and `contextFor(device.printer)` for each of `PROFILE_58MM` and `PROFILE_80MM`, `validate` the expanded document with `standardRegistry`, `layout`, `render`, and encode with the PNG driver as `render-sample.ts` does. Root `package.json` gets `"receipt:preview": "node --import ./kit/core/scripts/register.mjs kit/core/scripts/render-document.ts"`.

### Hook files (Requirement 5)

`review-finished-spec.json`: trigger `PostTaskExec`, action `agent`. `test-kit-on-save.json`: trigger `PostFileSave`, matcher `(^|/)kit/(core|web|deploy)/.*\.ts$`, action `command`, `node .kiro/hooks/test-kit-package.mjs "{{filePath}}"`, `timeout` 300.

`test-kit-package.mjs` exports `packageOf(path)` and `commandFor(path)`. `packageOf` takes the path with backslashes turned to `/`, and returns `core`, `web` or `deploy` when the path holds `kit/<package>/` followed by a file, else `null`. `commandFor` returns `["pnpm", "exec", "vitest", "run", "kit/<package>/"]` or `null`. The script runs the command from the repo root with `spawnSync`, writes the output to stderr on failure, and exits with its code. With `--print` it prints the command and exits 0.

## Correctness Properties

*Each property names the requirement it checks. Tests use fast-check with at least 100 runs where a property has random input, and each test is named after its property.*

### Property 1: Skill files are in the format Kiro reads

For each skill folder in `.kiro/skills/`, the frontmatter parses, `name` equals the folder name and matches `^[a-z0-9-]{1,64}$`, `description` is 1 to 1024 characters, the file is under 400 lines, and the text holds no em dash, no en dash and no `!`.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4**

### Property 2: The pieces section matches the kit

The set of `### \`piece\`` headings of `compose-receipt` equals the set of names in `COMPONENTS`. For each piece, the bullet names under its heading equal the piece's option names, in order.

**Validates: Requirements 2.1**

### Property 3: Every name a skill gives exists

For each skill: every backticked token that starts with `.kiro/`, `kit/`, `apps/`, `story-library/`, `site/`, `records/` or `docs/` and holds no `<` or `*` is a file or folder in the repo. Every `pnpm <script>` is a script in the root `package.json`. Every function named in the steps of `compose-receipt` is exported by `kit/core/src/index.ts`. Every standard part it lists is in `standardRegistry`. Every package name (`@tickertape/...`) is a workspace package.

**Validates: Requirements 2.2, 2.3, 4.6**

### Property 4: The worked example is a valid document

For each skin (everyday, halloween) and each paper (58 mm, 80 mm), the Worked_Example expands, validates and lays out with no error and no `part-removed` note. It uses at least five distinct pieces and two standard parts, and its Reading_Text is not empty.

**Validates: Requirements 2.5**

### Property 5: A broken document gives a message and no picture

For any of: a missing file, text that is not JSON, a document with an unknown part name, a document with a piece option over its limit, `previewDocument` returns `ok: false` with a message that is not empty and holds neither `null` nor `undefined`. For the Worked_Example it returns two pictures, 384 and 576 dots wide, and the same bytes on a second run. The script run as a process exits 0 for the example and non-zero for a bad file, and writes no PNG for the bad file.

**Validates: Requirements 3.2, 3.3, 3.4**

### Property 6: The skill steps run

Running the five steps of `compose-receipt` in code, as the skill gives them, on the Worked_Example, gives a page. A step the skill names that fails here is a skill that teaches a broken order.

**Validates: Requirements 2.3**

### Property 7: The start-third-app skill carries the repo's rules

The skill text names the four steering files, the four spec files, `.kiro/specs/story-dispenser/`, `apps/<name>/`, `src/receipt/`, the phrase `own name` for settings, and the rule order of `specs.md`. It holds no instruction to build, deploy or edit the roadmap: it does not contain `pnpm deploy`, `gh workflow` or `git push`.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

### Property 8: Hook files parse and name real things

Each Hook_File parses as JSON, has `version` `v1`, and each hook has a `name`, a trigger from the documented list, a matcher that compiles as a regex, and an action that is `command` with a `command` or `agent` with a `prompt`. The command's script path, the agent file in a prompt (`.kiro/agents/reviewer.md`), and every `pnpm` script a command or prompt names, exist. `test-after-task.json` is byte for byte what it was on master.

**Validates: Requirements 5.1, 5.2, 5.5**

### Property 9: The save hook's matcher picks kit sources only

For any path built from a package in `core`, `web`, `deploy`, `station`, `mcp-server`, a folder, a name and the extension `.ts`, `.md` or `.json`, the matcher matches when the package is one of the first three, the extension is `.ts`, and `commandFor` gives a command whose last word is `kit/<package>/`. Otherwise the matcher fails and `commandFor` gives `null`. This holds for both `/` and `\` as separators in `commandFor`.

**Validates: Requirements 5.2, 5.3**

### Property 10: The hook script runs one package and passes on its code

`--print` on a kit path prints the command and exits 0, and on another path prints nothing and exits 0. A run with a fake `pnpm` first on `PATH` that exits 1 makes the script exit 1 and write to stderr. A fake that exits 0 makes it exit 0.

**Validates: Requirements 5.3, 5.4**

### Property 11: The review hook is conditional and names the reviewer

The prompt holds `tasks.md`, `.kiro/agents/reviewer.md`, the word `reviewer`, an instruction to do nothing when a task is unticked, and the word `branch`.

**Validates: Requirements 5.1**

## Error handling

- The Preview_Script catches every thrown error and returns a message. It never prints a stack trace.
- The Hook_Script exits 0 for a path it does not own, so a save of an unrelated file never shows an error.

## Assumptions and open points

- The `agent` action cannot start a sub-agent by itself. It asks the running agent to do so. Whether the reviewer starts depends on the agent honouring the prompt. The test checks the file, not the behaviour. This is not proved on a live Kiro session.
- `{{filePath}}` is documented for the IDE. The CLI passes the path on stdin instead. The Hook_Script reads the argument, and falls back to `file_path` or `path` in a JSON object on stdin when the argument is empty or still holds `{{filePath}}`. The fallback is a guess from the stdin sample in the docs, and the test for it uses a made-up payload.
- The `.ts` match leaves out `kit/station`, `kit/mcp-server` and `kit/power`, which hold no tests yet.
