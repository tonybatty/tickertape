# Run record: Kiro skills and agent hooks

Date: 2 December 2026, overnight
Branch: `feature/kiro-skills-hooks`, from `master` at `2519f69`. Not merged into `master`.
Spec: `.kiro/specs/kiro-skills-hooks/`

## Result

Both skills, both hooks and the preview command are done. Command run: `pnpm test` (typecheck, then vitest) at the repo root. Result: 408 test files and 2678 tests, all passing. No test was skipped, weakened or removed. `pnpm test` was not run on `master` for comparison. The hooks have not run in a live Kiro session.

## What was built

- `.kiro/skills/compose-receipt/SKILL.md` and `references/example-receipt.json`: the ten pieces with every option and limit, the standard parts, the steps, one worked receipt.
- `.kiro/skills/start-third-app/SKILL.md`: what to read, the folder rules of `structure.md`, the spec's four files, the spec rules of `specs.md`, where to stop.
- `kit/core/scripts/render-document.ts` and the root script `pnpm receipt:preview <file> [outDir]`: a JSON document in, two PNGs out (58 mm and 80 mm), or one message and a non-zero exit.
- `.kiro/hooks/review-finished-spec.json`: `PostTaskExec`, agent action. When every task in the spec's `tasks.md` is ticked, it asks for the `reviewer` agent on the checked-out branch.
- `.kiro/hooks/test-kit-on-save.json` and `.kiro/hooks/test-kit-package.mjs`: `PostFileSave` on a `.ts` file in `kit/core`, `kit/web` or `kit/deploy` runs `pnpm exec vitest run kit/<package>/`.
- Tests in `kit/core/test/kiro/`: `skills.test.ts`, `hooks.test.ts`, `preview.test.ts`, `helpers.ts`. They check the skill's pieces and options against `COMPONENTS` line by line, every path, script and export a skill names, that the example validates and lays out at both widths in both skins, that the hooks parse and name real files, and the hook script's behaviour with a fake `pnpm`.

## Kiro documentation used

- Skills: https://kiro.dev/docs/skills/
- Hooks: https://kiro.dev/docs/hooks/
- Hook triggers: https://kiro.dev/docs/hooks/types/
- Hook actions: https://kiro.dev/docs/hooks/actions/
- Hooks in IDE 1.0 (trigger names, `{{filePath}}`): https://kiro.dev/docs/ide/whats-new-v1/hooks/

## Not proved

- The hooks have not fired in Kiro. The agent hook only asks the running agent to start the reviewer. The test checks the file, not the behaviour.
- `{{filePath}}` is documented for the IDE. For the CLI, the script falls back to a `file_path` or `path` field on stdin. The script now also reads `tool_input.file_path` and `tool_input.path`. Those field names are guesses. The CLI payload shape is unproved until a live session shows one.
- The tick boxes in the example picture showed as hollow boxes in the image viewer used. They come from the kit's everyday skin and were not changed.

## Imported skills and saved rules

No imported skill was used. Saved rules used: run `git status --short` before each commit; no AI attribution in commits. The saved reviewer-model rule was not applied.

## Review fixes

- `test-kit-package.mjs` reads the path from `file_path`, `filePath`, `path`, `tool_input.file_path` and `tool_input.path`. A stdin test covers the `tool_input` shapes.
- The review hook prompt counts `- [ ]` lines after any leading spaces, so indented sub-tasks count. A test covers it.
- The skill gives the `image` option shape and the options of `group`, `list`, `listItem` and `table`. Tests check each standard part's option names against the kit, and each piece option's kind, limits and required flag against `COMPONENTS`.
- A test checks that no hook prompt or command holds a push, workflow, API, publish or deploy word.
