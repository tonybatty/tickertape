# Design Document

## Overview

The Power is plain files. There is no code. The only code is a test file, `kit/power/test/power.test.ts`, which reads the folder and the repository.

Source of the format: https://kiro.dev/docs/powers/create/ and https://kiro.dev/docs/powers/installation/. A Power is a folder with a required `plugin.json`, and optional `skills/`, `mcp.json` and `dev.kiro/` (with `INSTRUCTIONS.md` and `steering/`).

## Layout

```
kit/power/
  plugin.json
  mcp.json
  dev.kiro/INSTRUCTIONS.md
  skills/compose-receipt/   (copy of .kiro/skills/compose-receipt/)
  skills/start-third-app/   (copy of .kiro/skills/start-third-app/)
```

The skills are copies, because a Power installed from a folder carries only its own files. A test fails if a copy drifts from its source.

## Known limit

The server `args` are relative to the repository root, as in the server README. Kiro runs a Power's server from where the Power is installed, which this build cannot check. The record says so.

## Correctness Properties

### Property 1: Copies match sources

For every file under a Source_Skill, the Bundled_Skill holds the same bytes at the same relative path, and holds no other file.

**Validates: Requirements 2.3, 5.1**

### Property 2: Every name resolves

Every path in `mcp.json` `args`, every `autoApprove` tool, and every skill and tool named in `INSTRUCTIONS.md` exists in the repository.

**Validates: Requirements 3.3, 3.4, 4.2**

## Testing

Plain example tests, since the input is a fixed folder. Requirement 1 checks the manifest fields. Requirement 2.2 reads front matter. Requirement 3.2 compares `args` with the JSON block in `kit/mcp-server/README.md`. Requirement 3.5 is checked in two ways: at review, a diff of the branch against master shows `.kiro/settings/` unchanged; in the merged tree, a test checks that no file of the Power names `.kiro/settings`, so the Power cannot write it. (A diff against master proves nothing after the merge, and Tony adds a `tickertape` entry to that file himself for the mcp-server.)
