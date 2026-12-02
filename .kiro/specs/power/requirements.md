# Requirements Document

## Introduction

The Tickertape Power packs what the kit already has for an agent: two skills and the MCP server. It adds no new skill, tool or code. It is a folder, `kit/power/`, in the Agent Plugins format that Kiro documents at https://kiro.dev/docs/powers/create/. Tony installs it with Powers panel, Add Custom Power, Import power from a folder.

The folder holds `plugin.json` (the manifest), `mcp.json` (the server), `skills/compose-receipt/` and `skills/start-third-app/` (copies of the skills in `.kiro/skills/`), and `dev.kiro/INSTRUCTIONS.md` (the overview).

No Kiro session is available in the build, so the tests prove the folder's shape and that everything it names exists. They do not prove that Kiro installs it.

## Glossary

- **Power**: The folder `kit/power/` in the Agent Plugins format.
- **Manifest**: `kit/power/plugin.json`.
- **Server_Config**: `kit/power/mcp.json`.
- **Bundled_Skill**: A folder under `kit/power/skills/` with a `SKILL.md`.
- **Source_Skill**: The same skill under `.kiro/skills/`.

## Requirements

### Requirement 1: The manifest

**User Story:** As a developer who installs the Power, I want Kiro to read a valid manifest, so that the Power shows in the Powers panel and wakes on the right words.

#### Acceptance Criteria

1. THE Manifest SHALL be JSON with `$schema` set to `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`, a kebab-case `name`, a semantic `version`, a `description`, an `author` object with a `name`, and a non-empty `keywords` array of strings.
2. THE Manifest SHALL have `name` `tickertape`.
3. THE Manifest keywords SHALL include `receipt`, `thermal printer`, `tickertape` and `escpos`.
4. THE Manifest SHALL name the repository in `repository` and `license` `MIT`.

### Requirement 2: The skills

**User Story:** As a developer, I want both kit skills inside the Power, so that Kiro offers them without the repository's `.kiro/` folder.

#### Acceptance Criteria

1. THE Power SHALL hold `skills/compose-receipt/SKILL.md` and `skills/start-third-app/SKILL.md`.
2. EACH Bundled_Skill SHALL begin with front matter holding `name` equal to its folder name and a non-empty `description`.
3. EACH file of a Source_Skill, including `references/`, SHALL have a byte-identical copy at the same relative path in its Bundled_Skill, and the Bundled_Skill SHALL hold no other file.

### Requirement 3: The server

**User Story:** As a developer, I want the preview and check tools to come with the Power, so that an agent can see a receipt.

#### Acceptance Criteria

1. THE Server_Config SHALL be JSON with `$schema` set to `https://agent-plugins.org/schemas/1.0.0/mcp.schema.json` and one server, `tickertape`.
2. THE `tickertape` server SHALL have `type` `stdio`, `command` `node`, the same `args` as the entry in `kit/mcp-server/README.md`, and `autoApprove` of `check_document` and `preview_document`.
3. EVERY path in `args` SHALL name a file that exists in the repository.
4. THE two `autoApprove` names SHALL be tools that `kit/mcp-server/src/` registers.
5. THE Power SHALL NOT change `.kiro/settings/mcp.json`.

### Requirement 4: The overview

**User Story:** As the agent, I want a short overview when the Power wakes, so that I know what it is for.

#### Acceptance Criteria

1. THE Power SHALL hold `dev.kiro/INSTRUCTIONS.md`, no longer than 40 lines, that names both skills and both tools.
2. EVERY skill and tool the overview names SHALL exist in the Power or in the server's source.

### Requirement 5: Nothing else

**User Story:** As the maintainer, I want the Power to add nothing new.

#### Acceptance Criteria

1. THE Power folder SHALL hold only: `plugin.json`, `mcp.json`, `dev.kiro/INSTRUCTIONS.md`, `skills/`, `package.json`, `tsconfig.json`, `src/`, `test/`.
2. THE stage record `records/2026-12-02-power.md` SHALL say what the docs state, what is bundled, how to install, and what was not proved.

## Roadmap traceability

| Roadmap answer (Stage 11) | Requirement |
| --- | --- |
| The Power comes last, after the two skills and the `mcp-server` | 2.1, 3.1 |
| It bundles the existing parts and adds nothing | 2.3, 5.1 |
